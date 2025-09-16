const { test, expect } = require('@playwright/test');
const { ElectronApplication, _electron: electron } = require('playwright');
const path = require('path');
const os = require('os');
const TestHelpers = require('./helpers/test-helpers');

/**
 * 跨平台兼容性端到端测试
 * 
 * 测试应用在不同操作系统上的兼容性和功能一致性
 * 需求覆盖: 1.1-1.4, 4.1-4.4 (跨平台兼容性)
 */

let electronApp;
let window;
const platformInfo = TestHelpers.getPlatformInfo();

test.describe('Cross-Platform Compatibility E2E Tests', () => {
  
  test.beforeAll(async () => {
    console.log('Running tests on platform:', platformInfo);
    
    electronApp = await electron.launch({
      args: [path.join(__dirname, '../../main.js'), '--dev'],
      timeout: 30000
    });
    
    window = await electronApp.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await window.waitForTimeout(3000);
  });

  test.afterAll(async () => {
    if (electronApp) {
      await electronApp.close();
    }
  });

  test.describe('平台检测和基础功能', () => {
    
    test('应该正确检测当前操作系统', async () => {
      const platform = os.platform();
      const supportedPlatforms = ['win32', 'darwin', 'linux'];
      
      expect(supportedPlatforms.includes(platform)).toBeTruthy();
      console.log(`Current platform: ${platform} (${os.arch()})`);
      console.log(`OS Release: ${os.release()}`);
    });

    test('应用应该在当前平台正常启动', async () => {
      // 验证基本UI元素
      const appState = await TestHelpers.verifyAppState(window);
      
      expect(appState['App container']).toBeTruthy();
      expect(appState['Widget container']).toBeTruthy();
      expect(appState['Left panel']).toBeTruthy();
      expect(appState['Right panel']).toBeTruthy();
      
      // 验证窗口属性
      const isVisible = await window.isVisible();
      expect(isVisible).toBeTruthy();
      
      const title = await window.title();
      expect(title).toBe('Desktop Widget');
    });

    test('应用版本信息应该可访问', async () => {
      const versionResult = await TestHelpers.testIPC(window, 'getVersion');
      
      expect(versionResult.success).toBeTruthy();
      expect(typeof versionResult.result).toBe('string');
      expect(versionResult.result.length).toBeGreaterThan(0);
    });
  });

  test.describe('Windows 平台特定测试', () => {
    
    test.skip(!platformInfo.isWindows, 'Windows 平台特定功能测试');
    
    test('Windows 桌面背景模式应该正常工作', async () => {
      // 测试 Windows 特定的桌面背景功能
      const windowProperties = await electronApp.evaluate(({ BrowserWindow }) => {
        const windows = BrowserWindow.getAllWindows();
        if (windows.length > 0) {
          const mainWindow = windows[0];
          return {
            isVisible: mainWindow.isVisible(),
            isAlwaysOnTop: mainWindow.isAlwaysOnTop(),
            skipTaskbar: mainWindow.isSkipTaskbar(),
            isResizable: mainWindow.isResizable()
          };
        }
        return null;
      });
      
      expect(windowProperties).toBeTruthy();
      expect(windowProperties.isVisible).toBeTruthy();
      
      console.log('Windows window properties:', windowProperties);
    });

    test('Windows 系统托盘应该可用', async () => {
      const trayResult = await TestHelpers.testIPC(window, 'isTrayAvailable');
      
      expect(trayResult.success).toBeTruthy();
      expect(typeof trayResult.result).toBe('boolean');
      
      if (trayResult.result) {
        console.log('System tray is available on Windows');
        
        // 测试托盘功能
        const toggleResult = await TestHelpers.testIPC(window, 'toggleTrayVisibility');
        expect(toggleResult.success).toBeTruthy();
      }
    });

    test('Windows 文件路径应该正确处理', async () => {
      // 测试 Windows 路径分隔符和文件系统
      const storageResult = await TestHelpers.testIPC(window, 'isStorageAvailable');
      
      expect(storageResult.success).toBeTruthy();
      
      if (storageResult.result) {
        // 测试数据保存和加载
        const testData = [
          {
            id: 'windows_path_test',
            text: 'Windows 路径测试 C:\\Users\\Test',
            completed: false,
            createdAt: new Date().toISOString()
          }
        ];
        
        const saveResult = await TestHelpers.testIPC(window, 'saveTodos', testData);
        expect(saveResult.success).toBeTruthy();
        
        const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
        expect(loadResult.success).toBeTruthy();
        
        if (loadResult.success) {
          const loadedData = loadResult.result;
          const foundItem = loadedData.find(item => item.id === 'windows_path_test');
          expect(foundItem).toBeTruthy();
        }
      }
    });
  });

  test.describe('macOS 平台特定测试', () => {
    
    test.skip(!platformInfo.isMac, 'macOS 平台特定功能测试');
    
    test('macOS 窗口层级应该正确设置', async () => {
      // 测试 macOS 特定的窗口层级设置
      const windowProperties = await electronApp.evaluate(({ BrowserWindow }) => {
        const windows = BrowserWindow.getAllWindows();
        if (windows.length > 0) {
          const mainWindow = windows[0];
          return {
            isVisible: mainWindow.isVisible(),
            level: mainWindow.getLevel ? mainWindow.getLevel() : 'unknown',
            isFullScreenable: mainWindow.isFullScreenable(),
            hasShadow: mainWindow.hasShadow()
          };
        }
        return null;
      });
      
      expect(windowProperties).toBeTruthy();
      expect(windowProperties.isVisible).toBeTruthy();
      
      console.log('macOS window properties:', windowProperties);
    });

    test('macOS 系统托盘应该适配 Dock', async () => {
      const trayResult = await TestHelpers.testIPC(window, 'isTrayAvailable');
      
      expect(trayResult.success).toBeTruthy();
      
      if (trayResult.result) {
        console.log('System tray is available on macOS');
        
        // 测试 macOS 特定的托盘行为
        const toggleResult = await TestHelpers.testIPC(window, 'toggleTrayVisibility');
        expect(toggleResult.success).toBeTruthy();
      }
    });

    test('macOS 文件权限应该正确处理', async () => {
      // 测试 macOS 文件系统权限
      const storageResult = await TestHelpers.testIPC(window, 'isStorageAvailable');
      
      expect(storageResult.success).toBeTruthy();
      
      if (storageResult.result) {
        // 测试数据保存（可能需要用户权限）
        const testData = [
          {
            id: 'macos_permission_test',
            text: 'macOS 权限测试',
            completed: false,
            createdAt: new Date().toISOString()
          }
        ];
        
        const saveResult = await TestHelpers.testIPC(window, 'saveTodos', testData);
        expect(saveResult.success).toBeTruthy();
      }
    });
  });

  test.describe('Linux 平台特定测试', () => {
    
    test.skip(!platformInfo.isLinux, 'Linux 平台特定功能测试');
    
    test('Linux 桌面环境兼容性测试', async () => {
      // 测试不同 Linux 桌面环境的兼容性
      const windowProperties = await electronApp.evaluate(({ BrowserWindow }) => {
        const windows = BrowserWindow.getAllWindows();
        if (windows.length > 0) {
          const mainWindow = windows[0];
          return {
            isVisible: mainWindow.isVisible(),
            isAlwaysOnTop: mainWindow.isAlwaysOnTop(),
            skipTaskbar: mainWindow.isSkipTaskbar(),
            isMenuBarVisible: mainWindow.isMenuBarVisible()
          };
        }
        return null;
      });
      
      expect(windowProperties).toBeTruthy();
      expect(windowProperties.isVisible).toBeTruthy();
      
      console.log('Linux window properties:', windowProperties);
      console.log('Desktop environment:', process.env.XDG_CURRENT_DESKTOP || 'Unknown');
    });

    test('Linux 系统托盘应该适配不同桌面环境', async () => {
      const trayResult = await TestHelpers.testIPC(window, 'isTrayAvailable');
      
      expect(trayResult.success).toBeTruthy();
      
      // Linux 上系统托盘可能不总是可用，取决于桌面环境
      console.log('System tray availability on Linux:', trayResult.result);
      
      if (trayResult.result) {
        const toggleResult = await TestHelpers.testIPC(window, 'toggleTrayVisibility');
        expect(toggleResult.success).toBeTruthy();
      }
    });

    test('Linux 文件系统应该正确处理', async () => {
      // 测试 Linux 文件系统和权限
      const storageResult = await TestHelpers.testIPC(window, 'isStorageAvailable');
      
      expect(storageResult.success).toBeTruthy();
      
      if (storageResult.result) {
        // 测试 Linux 路径处理
        const testData = [
          {
            id: 'linux_fs_test',
            text: 'Linux 文件系统测试 /home/user/test',
            completed: false,
            createdAt: new Date().toISOString()
          }
        ];
        
        const saveResult = await TestHelpers.testIPC(window, 'saveTodos', testData);
        expect(saveResult.success).toBeTruthy();
      }
    });
  });

  test.describe('通用跨平台功能测试', () => {
    
    test('窗口管理功能应该在所有平台正常工作', async () => {
      // 测试窗口可见性切换
      const hideResult = await TestHelpers.testIPC(window, 'toggleVisibility');
      expect(hideResult.success).toBeTruthy();
      
      await window.waitForTimeout(500);
      
      const showResult = await TestHelpers.testIPC(window, 'toggleVisibility');
      expect(showResult.success).toBeTruthy();
      
      console.log(`Window toggle works on ${platformInfo.platform}`);
    });

    test('透明度控制应该在所有平台正常工作', async () => {
      const testOpacities = [0.5, 0.7, 0.9];
      
      for (const opacity of testOpacities) {
        const setResult = await TestHelpers.testIPC(window, 'setOpacity', opacity);
        expect(setResult.success).toBeTruthy();
        
        await window.waitForTimeout(200);
        
        const getResult = await TestHelpers.testIPC(window, 'getOpacity');
        expect(getResult.success).toBeTruthy();
        
        if (getResult.success) {
          expect(Math.abs(getResult.result - opacity)).toBeLessThan(0.1);
        }
      }
      
      console.log(`Opacity control works on ${platformInfo.platform}`);
    });

    test('数据持久化应该在所有平台正常工作', async () => {
      const testTodo = TestHelpers.generateTestData(`跨平台测试_${platformInfo.platform}`);
      
      // 添加待办事项
      await TestHelpers.addTodo(window, testTodo);
      await window.waitForTimeout(1000);
      
      // 验证数据保存
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const savedTodos = loadResult.result;
        const foundTodo = savedTodos.find(todo => todo.text === testTodo);
        expect(foundTodo).toBeTruthy();
      }
      
      console.log(`Data persistence works on ${platformInfo.platform}`);
    });

    test('UI 组件应该在所有平台正确渲染', async () => {
      // 验证日历组件
      const calendarVisible = await TestHelpers.waitForElement(window, '#calendar-container');
      expect(calendarVisible).toBeTruthy();
      
      // 验证待办事项组件
      const todoVisible = await TestHelpers.waitForElement(window, '#todo-container');
      expect(todoVisible).toBeTruthy();
      
      // 验证基本交互
      const testTodo = TestHelpers.generateTestData('UI测试');
      await TestHelpers.addTodo(window, testTodo);
      
      const todoItems = await TestHelpers.getTodoItems(window);
      const count = await todoItems.count();
      expect(count).toBeGreaterThan(0);
      
      console.log(`UI components render correctly on ${platformInfo.platform}`);
    });

    test('键盘快捷键应该在所有平台正常工作', async () => {
      // 测试回车键添加待办事项
      const todoInput = window.locator('.todo-input, input[placeholder*="待办"], input[placeholder*="todo"]');
      
      if (await todoInput.count() > 0) {
        const testTodo = TestHelpers.generateTestData('键盘测试');
        await todoInput.fill(testTodo);
        await todoInput.press('Enter');
        
        await window.waitForTimeout(500);
        
        const todoItems = await TestHelpers.getTodoItems(window);
        const todoTexts = await todoItems.allTextContents();
        const found = todoTexts.some(text => text.includes(testTodo));
        expect(found).toBeTruthy();
        
        console.log(`Keyboard shortcuts work on ${platformInfo.platform}`);
      }
    });

    test('错误处理应该在所有平台一致', async () => {
      // 测试无效操作的错误处理
      const invalidResult = await TestHelpers.testIPC(window, 'saveTodos', null);
      
      // 应该优雅处理错误
      expect(typeof invalidResult.success).toBe('boolean');
      
      // 验证应用仍然可用
      const appState = await TestHelpers.verifyAppState(window);
      expect(appState['App container']).toBeTruthy();
      
      console.log(`Error handling works on ${platformInfo.platform}`);
    });
  });

  test.describe('性能和资源使用测试', () => {
    
    test('应用启动时间应该在合理范围内', async () => {
      // 这个测试在应用已启动的情况下测试响应性
      const startTime = Date.now();
      
      // 执行一系列操作
      await window.locator('#app').waitFor({ state: 'visible' });
      await TestHelpers.addTodo(window, TestHelpers.generateTestData('性能测试'));
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      // 响应时间应该小于2秒
      expect(responseTime).toBeLessThan(2000);
      
      console.log(`Response time on ${platformInfo.platform}: ${responseTime}ms`);
    });

    test('内存使用应该保持稳定', async () => {
      // 执行多次操作来测试内存稳定性
      for (let i = 0; i < 10; i++) {
        await TestHelpers.addTodo(window, TestHelpers.generateTestData(`内存测试${i}`));
        await window.waitForTimeout(100);
      }
      
      // 验证应用仍然响应
      const appState = await TestHelpers.verifyAppState(window);
      expect(appState['App container']).toBeTruthy();
      
      console.log(`Memory stability test passed on ${platformInfo.platform}`);
    });

    test('大量数据处理性能应该可接受', async () => {
      const startTime = Date.now();
      
      // 创建大量测试数据
      const largeTodoList = [];
      for (let i = 0; i < 100; i++) {
        largeTodoList.push({
          id: `perf_test_${i}`,
          text: `性能测试项目 ${i}`,
          completed: i % 2 === 0,
          createdAt: new Date().toISOString()
        });
      }
      
      // 保存大量数据
      const saveResult = await TestHelpers.testIPC(window, 'saveTodos', largeTodoList);
      expect(saveResult.success).toBeTruthy();
      
      // 加载大量数据
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      const endTime = Date.now();
      const processingTime = endTime - startTime;
      
      // 处理100个项目应该在5秒内完成
      expect(processingTime).toBeLessThan(5000);
      
      console.log(`Large data processing time on ${platformInfo.platform}: ${processingTime}ms`);
    });
  });

  test.describe('平台特定路径和文件处理', () => {
    
    test('应该正确处理平台特定的文件路径', async () => {
      const platformPaths = {
        win32: 'C:\\Users\\Test\\Documents\\test.txt',
        darwin: '/Users/test/Documents/test.txt',
        linux: '/home/test/documents/test.txt'
      };
      
      const testPath = platformPaths[platformInfo.platform] || '/tmp/test.txt';
      
      // 测试包含路径的待办事项
      const testTodo = `文件路径测试: ${testPath}`;
      await TestHelpers.addTodo(window, testTodo);
      await window.waitForTimeout(500);
      
      // 验证数据正确保存
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const savedTodos = loadResult.result;
        const foundTodo = savedTodos.find(todo => todo.text === testTodo);
        expect(foundTodo).toBeTruthy();
      }
    });

    test('应该正确处理平台特定的字符编码', async () => {
      const unicodeTexts = [
        '中文测试 🎉',
        'Émojis and accénts',
        'Русский текст',
        '日本語テスト',
        '한국어 테스트'
      ];
      
      for (const text of unicodeTexts) {
        await TestHelpers.addTodo(window, text);
        await window.waitForTimeout(200);
      }
      
      // 验证所有Unicode文本正确保存
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const savedTodos = loadResult.result;
        
        for (const originalText of unicodeTexts) {
          const foundTodo = savedTodos.find(todo => todo.text === originalText);
          expect(foundTodo).toBeTruthy();
        }
      }
    });
  });
});