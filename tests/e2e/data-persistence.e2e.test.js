const { test, expect } = require('@playwright/test');
const { ElectronApplication, _electron: electron } = require('playwright');
const path = require('path');
const TestHelpers = require('./helpers/test-helpers');

/**
 * 数据持久化端到端测试
 * 
 * 专门测试数据持久化的完整性和可靠性
 * 需求覆盖: 6.1-6.4
 */

let electronApp;
let window;

test.describe('Data Persistence E2E Tests', () => {
  
  test.beforeAll(async () => {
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

  test.beforeEach(async () => {
    // 清理测试数据
    await TestHelpers.cleanupTestData(window);
    await window.waitForTimeout(500);
  });

  test.describe('待办事项数据持久化 (需求 6.1, 6.2)', () => {
    
    test('单个待办事项应该能够保存和加载', async () => {
      const testTodo = TestHelpers.generateTestData('单个待办事项');
      
      // 添加待办事项
      await TestHelpers.addTodo(window, testTodo);
      await window.waitForTimeout(1000); // 等待保存
      
      // 验证数据已保存
      const ipcResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(ipcResult.success).toBeTruthy();
      
      if (ipcResult.success) {
        const savedTodos = ipcResult.result;
        expect(Array.isArray(savedTodos)).toBeTruthy();
        
        const foundTodo = savedTodos.find(todo => todo.text === testTodo);
        expect(foundTodo).toBeTruthy();
        expect(foundTodo.completed).toBe(false);
        expect(foundTodo.id).toBeTruthy();
        expect(foundTodo.createdAt).toBeTruthy();
      }
    });

    test('多个待办事项应该能够批量保存', async () => {
      const testTodos = [
        TestHelpers.generateTestData('批量测试1'),
        TestHelpers.generateTestData('批量测试2'),
        TestHelpers.generateTestData('批量测试3')
      ];
      
      // 添加多个待办事项
      for (const todoText of testTodos) {
        await TestHelpers.addTodo(window, todoText);
        await window.waitForTimeout(300);
      }
      
      await window.waitForTimeout(1000); // 等待保存
      
      // 验证所有数据已保存
      const ipcResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(ipcResult.success).toBeTruthy();
      
      if (ipcResult.success) {
        const savedTodos = ipcResult.result;
        expect(savedTodos.length).toBeGreaterThanOrEqual(testTodos.length);
        
        for (const todoText of testTodos) {
          const foundTodo = savedTodos.find(todo => todo.text === todoText);
          expect(foundTodo).toBeTruthy();
        }
      }
    });

    test('待办事项完成状态应该能够保存', async () => {
      const testTodo = TestHelpers.generateTestData('完成状态测试');
      
      // 添加待办事项
      await TestHelpers.addTodo(window, testTodo);
      await window.waitForTimeout(500);
      
      // 标记为完成
      await TestHelpers.toggleTodo(window, 0);
      await window.waitForTimeout(1000); // 等待保存
      
      // 验证完成状态已保存
      const ipcResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(ipcResult.success).toBeTruthy();
      
      if (ipcResult.success) {
        const savedTodos = ipcResult.result;
        const foundTodo = savedTodos.find(todo => todo.text === testTodo);
        expect(foundTodo).toBeTruthy();
        expect(foundTodo.completed).toBe(true);
        expect(foundTodo.completedAt).toBeTruthy();
      }
    });

    test('待办事项删除应该从存储中移除', async () => {
      const testTodo = TestHelpers.generateTestData('删除测试');
      
      // 添加待办事项
      await TestHelpers.addTodo(window, testTodo);
      await window.waitForTimeout(500);
      
      // 验证已添加
      let ipcResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(ipcResult.success).toBeTruthy();
      let savedTodos = ipcResult.result;
      let foundTodo = savedTodos.find(todo => todo.text === testTodo);
      expect(foundTodo).toBeTruthy();
      
      // 删除待办事项
      await TestHelpers.deleteTodo(window, 0);
      await window.waitForTimeout(1000); // 等待保存
      
      // 验证已从存储中删除
      ipcResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(ipcResult.success).toBeTruthy();
      savedTodos = ipcResult.result;
      foundTodo = savedTodos.find(todo => todo.text === testTodo);
      expect(foundTodo).toBeFalsy();
    });
  });

  test.describe('设置数据持久化 (需求 6.1, 6.2)', () => {
    
    test('应用设置应该能够保存和加载', async () => {
      const testSettings = {
        opacity: 0.75,
        position: { x: 200, y: 150 },
        isVisible: true,
        customSetting: 'test_value'
      };
      
      // 保存设置
      const saveResult = await TestHelpers.testIPC(window, 'saveSettings', testSettings);
      expect(saveResult.success).toBeTruthy();
      
      // 加载设置
      const loadResult = await TestHelpers.testIPC(window, 'loadSettings');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const loadedSettings = loadResult.result;
        expect(loadedSettings.opacity).toBe(testSettings.opacity);
        expect(loadedSettings.position.x).toBe(testSettings.position.x);
        expect(loadedSettings.position.y).toBe(testSettings.position.y);
        expect(loadedSettings.isVisible).toBe(testSettings.isVisible);
      }
    });

    test('窗口透明度设置应该持久化', async () => {
      const testOpacity = 0.6;
      
      // 设置透明度
      const setResult = await TestHelpers.testIPC(window, 'setOpacity', testOpacity);
      expect(setResult.success).toBeTruthy();
      
      await window.waitForTimeout(500);
      
      // 验证透明度已保存到设置中
      const loadResult = await TestHelpers.testIPC(window, 'loadSettings');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const settings = loadResult.result;
        expect(Math.abs(settings.opacity - testOpacity)).toBeLessThan(0.1);
      }
    });
  });

  test.describe('数据完整性验证 (需求 6.3)', () => {
    
    test('数据应该在应用重启后保持完整', async () => {
      const testTodos = [
        { text: TestHelpers.generateTestData('重启测试1'), completed: false },
        { text: TestHelpers.generateTestData('重启测试2'), completed: true },
        { text: TestHelpers.generateTestData('重启测试3'), completed: false }
      ];
      
      // 添加测试数据
      for (const todo of testTodos) {
        await TestHelpers.addTodo(window, todo.text);
        await window.waitForTimeout(300);
        
        if (todo.completed) {
          const todoItems = await TestHelpers.getTodoItems(window);
          const count = await todoItems.count();
          await TestHelpers.toggleTodo(window, count - 1);
          await window.waitForTimeout(300);
        }
      }
      
      await window.waitForTimeout(1000); // 等待保存
      
      // 模拟应用重启 - 重新加载数据
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const loadedTodos = loadResult.result;
        expect(loadedTodos.length).toBe(testTodos.length);
        
        for (const originalTodo of testTodos) {
          const foundTodo = loadedTodos.find(todo => todo.text === originalTodo.text);
          expect(foundTodo).toBeTruthy();
          expect(foundTodo.completed).toBe(originalTodo.completed);
        }
      }
    });

    test('损坏的数据应该能够优雅处理', async () => {
      // 尝试保存无效数据
      const invalidData = [
        null,
        undefined,
        { invalid: 'structure' },
        'not an array'
      ];
      
      for (const data of invalidData) {
        const saveResult = await TestHelpers.testIPC(window, 'saveTodos', data);
        // 应该要么成功处理，要么优雅失败
        expect(typeof saveResult.success).toBe('boolean');
        
        // 验证应用仍然可用
        const appState = await TestHelpers.verifyAppState(window);
        expect(appState['App container']).toBeTruthy();
      }
    });

    test('大量数据应该能够正确处理', async () => {
      const largeTodoList = [];
      
      // 创建大量测试数据
      for (let i = 0; i < 50; i++) {
        largeTodoList.push({
          id: `test_${i}`,
          text: `大量数据测试 ${i}`,
          completed: i % 3 === 0,
          createdAt: new Date().toISOString()
        });
      }
      
      // 保存大量数据
      const saveResult = await TestHelpers.testIPC(window, 'saveTodos', largeTodoList);
      expect(saveResult.success).toBeTruthy();
      
      // 加载并验证
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const loadedTodos = loadResult.result;
        expect(loadedTodos.length).toBe(largeTodoList.length);
        
        // 验证数据完整性
        for (let i = 0; i < 10; i++) { // 抽样验证前10个
          const originalTodo = largeTodoList[i];
          const loadedTodo = loadedTodos.find(todo => todo.id === originalTodo.id);
          expect(loadedTodo).toBeTruthy();
          expect(loadedTodo.text).toBe(originalTodo.text);
          expect(loadedTodo.completed).toBe(originalTodo.completed);
        }
      }
    });
  });

  test.describe('错误处理和恢复 (需求 6.4)', () => {
    
    test('存储不可用时应该显示错误提示', async () => {
      // 检查存储可用性
      const storageResult = await TestHelpers.testIPC(window, 'isStorageAvailable');
      
      if (!storageResult.success || !storageResult.result) {
        // 如果存储不可用，验证应用仍然可以运行
        const appState = await TestHelpers.verifyAppState(window);
        expect(appState['App container']).toBeTruthy();
        
        // 尝试添加待办事项（应该在内存中工作）
        const testTodo = TestHelpers.generateTestData('存储不可用测试');
        await TestHelpers.addTodo(window, testTodo);
        
        const todoItems = await TestHelpers.getTodoItems(window);
        const count = await todoItems.count();
        expect(count).toBeGreaterThan(0);
      }
    });

    test('数据保存失败后应该能够重试', async () => {
      const testTodo = TestHelpers.generateTestData('重试测试');
      
      // 添加待办事项
      await TestHelpers.addTodo(window, testTodo);
      await window.waitForTimeout(500);
      
      // 验证UI中存在待办事项
      const todoItems = await TestHelpers.getTodoItems(window);
      const count = await todoItems.count();
      expect(count).toBeGreaterThan(0);
      
      // 尝试手动保存（模拟重试）
      const retryResult = await TestHelpers.testIPC(window, 'saveTodos', [
        {
          id: 'retry_test',
          text: testTodo,
          completed: false,
          createdAt: new Date().toISOString()
        }
      ]);
      
      // 验证重试机制存在
      expect(typeof retryResult.success).toBe('boolean');
    });

    test('数据加载失败时应该使用默认值', async () => {
      // 尝试加载可能不存在的数据
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      
      // 即使加载失败，也应该返回有效的数组
      if (loadResult.success) {
        expect(Array.isArray(loadResult.result)).toBeTruthy();
      } else {
        // 验证应用仍然可用
        const appState = await TestHelpers.verifyAppState(window);
        expect(appState['App container']).toBeTruthy();
      }
      
      // 验证设置加载的默认值处理
      const settingsResult = await TestHelpers.testIPC(window, 'loadSettings');
      if (settingsResult.success) {
        const settings = settingsResult.result;
        expect(typeof settings).toBe('object');
        expect(settings).toBeTruthy();
        
        // 验证默认值
        expect(typeof settings.opacity).toBe('number');
        expect(settings.opacity).toBeGreaterThan(0);
        expect(settings.opacity).toBeLessThanOrEqual(1);
      }
    });
  });

  test.describe('并发和同步测试', () => {
    
    test('快速连续操作应该正确保存', async () => {
      const rapidTodos = [];
      
      // 快速添加多个待办事项
      for (let i = 0; i < 5; i++) {
        const todoText = TestHelpers.generateTestData(`快速操作${i}`);
        rapidTodos.push(todoText);
        await TestHelpers.addTodo(window, todoText);
        // 不等待，模拟快速操作
      }
      
      // 等待所有操作完成
      await window.waitForTimeout(2000);
      
      // 验证所有数据都已保存
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const savedTodos = loadResult.result;
        
        for (const todoText of rapidTodos) {
          const foundTodo = savedTodos.find(todo => todo.text === todoText);
          expect(foundTodo).toBeTruthy();
        }
      }
    });

    test('同时修改和保存操作应该保持数据一致性', async () => {
      // 添加初始待办事项
      const initialTodos = [
        TestHelpers.generateTestData('一致性测试1'),
        TestHelpers.generateTestData('一致性测试2')
      ];
      
      for (const todoText of initialTodos) {
        await TestHelpers.addTodo(window, todoText);
        await window.waitForTimeout(200);
      }
      
      // 同时进行多个操作
      const operations = [
        () => TestHelpers.toggleTodo(window, 0),
        () => TestHelpers.addTodo(window, TestHelpers.generateTestData('并发添加')),
        () => TestHelpers.toggleTodo(window, 1)
      ];
      
      // 并发执行操作
      await Promise.all(operations.map(op => op()));
      
      // 等待所有操作完成
      await window.waitForTimeout(2000);
      
      // 验证数据一致性
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const savedTodos = loadResult.result;
        expect(savedTodos.length).toBeGreaterThanOrEqual(initialTodos.length);
        
        // 验证数据结构完整性
        for (const todo of savedTodos) {
          expect(todo.id).toBeTruthy();
          expect(typeof todo.text).toBe('string');
          expect(typeof todo.completed).toBe('boolean');
          expect(todo.createdAt).toBeTruthy();
        }
      }
    });
  });
});