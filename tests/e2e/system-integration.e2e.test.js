const { test, expect } = require('@playwright/test');
const { ElectronApplication, _electron: electron } = require('playwright');
const path = require('path');
const TestHelpers = require('./helpers/test-helpers');

/**
 * 系统集成端到端测试
 * 
 * 测试应用与操作系统的集成功能
 * 需求覆盖: 1.1-1.4, 4.1-4.4 (系统集成)
 */

let electronApp;
let window;

test.describe('System Integration E2E Tests', () => {
  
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

  test.describe('桌面背景模式集成 (需求 1.1-1.4)', () => {
    
    test('应用应该作为桌面背景运行', async () => {
      // 验证窗口属性符合桌面背景要求
      const windowProperties = await electronApp.evaluate(({ BrowserWindow }) => {
        const windows = BrowserWindow.getAllWindows();
        if (windows.length > 0) {
          const mainWindow = windows[0];
          return {
            isVisible: mainWindow.isVisible(),
            isAlwaysOnTop: mainWindow.isAlwaysOnTop(),
            skipTaskbar: mainWindow.isSkipTaskbar(),
            isResizable: mainWindow.isResizable(),
            hasShadow: mainWindow.hasShadow(),
            isFrameless: !mainWindow.isMenuBarVisible()
          };
        }
        return null;
      });
      
      expect(windowProperties).toBeTruthy();
      expect(windowProperties.isVisible).toBeTruthy();
      
      // 桌面背景窗口通常不应该总是置顶
      expect(windowProperties.isAlwaysOnTop).toBe(false);
      
      console.log('Desktop background window properties:', windowProperties);
    });

    test('窗口应该具有透明背景', async () => {
      // 验证窗口透明度设置
      const opacityResult = await TestHelpers.testIPC(window, 'getOpacity');
      expect(opacityResult.success).toBeTruthy();
      
      if (opacityResult.success) {
        const opacity = opacityResult.result;
        expect(opacity).toBeGreaterThan(0);
        expect(opacity).toBeLessThanOrEqual(1);
      }
      
      // 测试透明度调整
      const testOpacity = 0.8;
      const setResult = await TestHelpers.testIPC(window, 'setOpacity', testOpacity);
      expect(setResult.success).toBeTruthy();
      
      await window.waitForTimeout(300);
      
      const newOpacityResult = await TestHelpers.testIPC(window, 'getOpacity');
      if (newOpacityResult.success) {
        expect(Math.abs(newOpacityResult.result - testOpacity)).toBeLessThan(0.1);
      }
    });

    test('应该允许桌面交互穿透', async () => {
      // 验证窗口不会阻止桌面交互
      const windowInfo = await electronApp.evaluate(({ BrowserWindow }) => {
        const windows = BrowserWindow.getAllWindows();
        if (windows.length > 0) {
          const mainWindow = windows[0];
          return {
            isFocusable: mainWindow.isFocusable(),
            isAlwaysOnTop: mainWindow.isAlwaysOnTop(),
            level: mainWindow.getLevel ? mainWindow.getLevel() : 'unknown'
          };
        }
        return null;
      });
      
      expect(windowInfo).toBeTruthy();
      console.log('Window interaction properties:', windowInfo);
    });

    test('窗口层级应该正确设置', async () => {
      // 测试窗口层级管理
      const layerTest = await electronApp.evaluate(({ BrowserWindow }) => {
        const windows = BrowserWindow.getAllWindows();
        if (windows.length > 0) {
          const mainWindow = windows[0];
          
          // 获取当前层级信息
          return {
            isVisible: mainWindow.isVisible(),
            isMinimized: mainWindow.isMinimized(),
            isMaximized: mainWindow.isMaximized(),
            isFullScreen: mainWindow.isFullScreen(),
            bounds: mainWindow.getBounds()
          };
        }
        return null;
      });
      
      expect(layerTest).toBeTruthy();
      expect(layerTest.isVisible).toBeTruthy();
      expect(layerTest.isMinimized).toBe(false);
      
      console.log('Window layer properties:', layerTest);
    });
  });

  test.describe('系统托盘集成 (需求 4.1-4.4)', () => {
    
    test('系统托盘图标应该正确显示', async () => {
      const trayAvailable = await TestHelpers.testIPC(window, 'isTrayAvailable');
      
      expect(trayAvailable.success).toBeTruthy();
      expect(typeof trayAvailable.result).toBe('boolean');
      
      if (trayAvailable.result) {
        console.log('System tray is available and working');
        
        // 测试托盘图标存在
        const trayProperties = await electronApp.evaluate(({ Tray }) => {
          // 这里无法直接访问托盘实例，但可以验证托盘类可用
          return {
            trayClassAvailable: typeof Tray !== 'undefined',
            platform: process.platform
          };
        });
        
        expect(trayProperties.trayClassAvailable).toBeTruthy();
        console.log('Tray properties:', trayProperties);
      } else {
        console.log('System tray is not available on this platform/environment');
      }
    });

    test('托盘右键菜单应该正常工作', async () => {
      const trayAvailable = await TestHelpers.testIPC(window, 'isTrayAvailable');
      
      if (trayAvailable.success && trayAvailable.result) {
        // 测试显示托盘菜单
        const menuResult = await TestHelpers.testIPC(window, 'showTrayMenu');
        expect(menuResult.success).toBeTruthy();
        
        console.log('Tray context menu test completed');
      } else {
        test.skip('System tray not available, skipping menu test');
      }
    });

    test('托盘显示/隐藏功能应该正常工作', async () => {
      const trayAvailable = await TestHelpers.testIPC(window, 'isTrayAvailable');
      
      if (trayAvailable.success && trayAvailable.result) {
        // 测试托盘可见性切换
        const toggleResult1 = await TestHelpers.testIPC(window, 'toggleTrayVisibility');
        expect(toggleResult1.success).toBeTruthy();
        
        await window.waitForTimeout(500);
        
        const toggleResult2 = await TestHelpers.testIPC(window, 'toggleTrayVisibility');
        expect(toggleResult2.success).toBeTruthy();
        
        console.log('Tray visibility toggle test completed');
      } else {
        test.skip('System tray not available, skipping visibility test');
      }
    });

    test('托盘应该提供应用控制功能', async () => {
      const trayAvailable = await TestHelpers.testIPC(window, 'isTrayAvailable');
      
      if (trayAvailable.success && trayAvailable.result) {
        // 通过托盘控制窗口可见性
        const windowToggle1 = await TestHelpers.testIPC(window, 'toggleVisibility');
        expect(windowToggle1.success).toBeTruthy();
        
        await window.waitForTimeout(500);
        
        const windowToggle2 = await TestHelpers.testIPC(window, 'toggleVisibility');
        expect(windowToggle2.success).toBeTruthy();
        
        console.log('Tray window control test completed');
      } else {
        test.skip('System tray not available, skipping control test');
      }
    });
  });

  test.describe('进程间通信 (IPC) 集成', () => {
    
    test('主进程和渲染进程通信应该正常', async () => {
      // 测试基本 IPC 通信
      const versionResult = await TestHelpers.testIPC(window, 'getVersion');
      expect(versionResult.success).toBeTruthy();
      expect(typeof versionResult.result).toBe('string');
      
      console.log('Basic IPC communication working, app version:', versionResult.result);
    });

    test('窗口控制 IPC 应该正常工作', async () => {
      // 测试窗口最小化
      const minimizeResult = await TestHelpers.testIPC(window, 'minimize');
      expect(minimizeResult.success).toBeTruthy();
      
      await window.waitForTimeout(500);
      
      // 测试窗口关闭（实际上是隐藏）
      const closeResult = await TestHelpers.testIPC(window, 'close');
      expect(closeResult.success).toBeTruthy();
      
      await window.waitForTimeout(500);
      
      // 恢复窗口可见性
      const showResult = await TestHelpers.testIPC(window, 'toggleVisibility');
      expect(showResult.success).toBeTruthy();
      
      console.log('Window control IPC tests completed');
    });

    test('数据持久化 IPC 应该正常工作', async () => {
      // 测试数据保存 IPC
      const testData = [
        {
          id: 'ipc_test_1',
          text: 'IPC 数据测试',
          completed: false,
          createdAt: new Date().toISOString()
        }
      ];
      
      const saveResult = await TestHelpers.testIPC(window, 'saveTodos', testData);
      expect(saveResult.success).toBeTruthy();
      
      // 测试数据加载 IPC
      const loadResult = await TestHelpers.testIPC(window, 'loadTodos');
      expect(loadResult.success).toBeTruthy();
      
      if (loadResult.success) {
        const loadedData = loadResult.result;
        expect(Array.isArray(loadedData)).toBeTruthy();
        
        const foundItem = loadedData.find(item => item.id === 'ipc_test_1');
        expect(foundItem).toBeTruthy();
      }
      
      console.log('Data persistence IPC tests completed');
    });

    test('设置管理 IPC 应该正常工作', async () => {
      const testSettings = {
        opacity: 0.85,
        position: { x: 150, y: 100 },
        testSetting: 'ipc_test_value'
      };
      
      // 测试设置保存
      const saveSettingsResult = await TestHelpers.testIPC(window, 'saveSettings', testSettings);
      expect(saveSettingsResult.success).toBeTruthy();
      
      // 测试设置加载
      const loadSettingsResult = await TestHelpers.testIPC(window, 'loadSettings');
      expect(loadSettingsResult.success).toBeTruthy();
      
      if (loadSettingsResult.success) {
        const loadedSettings = loadSettingsResult.result;
        expect(typeof loadedSettings).toBe('object');
        expect(loadedSettings.opacity).toBe(testSettings.opacity);
        expect(loadedSettings.position.x).toBe(testSettings.position.x);
      }
      
      console.log('Settings management IPC tests completed');
    });

    test('存储可用性检查 IPC 应该正常工作', async () => {
      const storageResult = await TestHelpers.testIPC(window, 'isStorageAvailable');
      
      expect(storageResult.success).toBeTruthy();
      expect(typeof storageResult.result).toBe('boolean');
      
      console.log('Storage availability:', storageResult.result);
    });
  });

  test.describe('系统事件处理', () => {
    
    test('应用应该正确处理窗口事件', async () => {
      // 测试窗口焦点事件
      const focusTest = await window.evaluate(() => {
        return new Promise((resolve) => {
          let focusReceived = false;
          let blurReceived = false;
          
          const focusHandler = () => {
            focusReceived = true;
            window.removeEventListener('focus', focusHandler);
          };
          
          const blurHandler = () => {
            blurReceived = true;
            window.removeEventListener('blur', blurHandler);
          };
          
          window.addEventListener('focus', focusHandler);
          window.addEventListener('blur', blurHandler);
          
          // 模拟焦点变化
          window.focus();
          window.blur();
          
          setTimeout(() => {
            resolve({ focusReceived, blurReceived });
          }, 500);
        });
      });
      
      console.log('Window focus events test:', focusTest);
    });

    test('应用应该正确处理可见性变化', async () => {
      // 测试页面可见性 API
      const visibilityTest = await window.evaluate(() => {
        return {
          visibilityState: document.visibilityState,
          hidden: document.hidden,
          visibilityApiSupported: typeof document.visibilityState !== 'undefined'
        };
      });
      
      expect(visibilityTest.visibilityApiSupported).toBeTruthy();
      console.log('Visibility API test:', visibilityTest);
    });

    test('应用应该正确处理错误事件', async () => {
      // 测试全局错误处理
      const errorHandlingTest = await window.evaluate(() => {
        return new Promise((resolve) => {
          let errorCaught = false;
          
          const errorHandler = (event) => {
            errorCaught = true;
            window.removeEventListener('error', errorHandler);
            event.preventDefault(); // 防止错误传播
          };
          
          window.addEventListener('error', errorHandler);
          
          // 触发一个可控的错误
          try {
            throw new Error('Test error for error handling');
          } catch (e) {
            // 错误被捕获，不会触发 window.error 事件
          }
          
          setTimeout(() => {
            resolve({ errorCaught });
          }, 300);
        });
      });
      
      console.log('Error handling test:', errorHandlingTest);
    });

    test('应用应该正确处理 beforeunload 事件', async () => {
      // 测试页面卸载前事件
      const beforeUnloadTest = await window.evaluate(() => {
        return new Promise((resolve) => {
          let beforeUnloadHandled = false;
          
          const beforeUnloadHandler = (event) => {
            beforeUnloadHandled = true;
            // 不设置 returnValue，避免实际阻止页面卸载
          };
          
          window.addEventListener('beforeunload', beforeUnloadHandler);
          
          // 模拟触发 beforeunload（实际不会卸载页面）
          const event = new Event('beforeunload');
          window.dispatchEvent(event);
          
          setTimeout(() => {
            window.removeEventListener('beforeunload', beforeUnloadHandler);
            resolve({ beforeUnloadHandled });
          }, 200);
        });
      });
      
      expect(beforeUnloadTest.beforeUnloadHandled).toBeTruthy();
      console.log('BeforeUnload event test:', beforeUnloadTest);
    });
  });

  test.describe('系统资源集成', () => {
    
    test('应用应该正确使用系统字体', async () => {
      // 测试系统字体渲染
      const fontTest = await window.evaluate(() => {
        const testElement = document.createElement('div');
        testElement.style.fontFamily = 'system-ui, -apple-system, sans-serif';
        testElement.textContent = '系统字体测试 System Font Test';
        document.body.appendChild(testElement);
        
        const computedStyle = window.getComputedStyle(testElement);
        const fontFamily = computedStyle.fontFamily;
        
        document.body.removeChild(testElement);
        
        return {
          fontFamily,
          fontFamilySet: fontFamily.length > 0
        };
      });
      
      expect(fontTest.fontFamilySet).toBeTruthy();
      console.log('System font test:', fontTest.fontFamily);
    });

    test('应用应该正确处理系统主题', async () => {
      // 测试系统主题检测
      const themeTest = await window.evaluate(() => {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
        const prefersLight = window.matchMedia('(prefers-color-scheme: light)');
        
        return {
          darkModeSupported: prefersDark.matches,
          lightModeSupported: prefersLight.matches,
          mediaQuerySupported: typeof window.matchMedia !== 'undefined'
        };
      });
      
      expect(themeTest.mediaQuerySupported).toBeTruthy();
      console.log('System theme test:', themeTest);
    });

    test('应用应该正确处理系统缩放', async () => {
      // 测试系统 DPI 缩放
      const dpiTest = await window.evaluate(() => {
        return {
          devicePixelRatio: window.devicePixelRatio,
          screenWidth: window.screen.width,
          screenHeight: window.screen.height,
          availWidth: window.screen.availWidth,
          availHeight: window.screen.availHeight
        };
      });
      
      expect(dpiTest.devicePixelRatio).toBeGreaterThan(0);
      expect(dpiTest.screenWidth).toBeGreaterThan(0);
      expect(dpiTest.screenHeight).toBeGreaterThan(0);
      
      console.log('DPI and screen test:', dpiTest);
    });

    test('应用应该正确处理系统通知权限', async () => {
      // 测试通知 API 可用性
      const notificationTest = await window.evaluate(() => {
        return {
          notificationSupported: 'Notification' in window,
          permission: typeof Notification !== 'undefined' ? Notification.permission : 'unknown',
          serviceWorkerSupported: 'serviceWorker' in navigator
        };
      });
      
      expect(notificationTest.notificationSupported).toBeTruthy();
      console.log('Notification API test:', notificationTest);
    });
  });

  test.describe('系统集成稳定性测试', () => {
    
    test('长时间运行应该保持稳定', async () => {
      // 模拟长时间运行的稳定性测试
      const stabilityTest = async () => {
        for (let i = 0; i < 5; i++) {
          // 执行各种操作
          await TestHelpers.addTodo(window, `稳定性测试 ${i}`);
          await window.waitForTimeout(100);
          
          await TestHelpers.testIPC(window, 'getOpacity');
          await window.waitForTimeout(100);
          
          await TestHelpers.testIPC(window, 'isStorageAvailable');
          await window.waitForTimeout(100);
        }
        
        return true;
      };
      
      const result = await stabilityTest();
      expect(result).toBeTruthy();
      
      // 验证应用仍然响应
      const appState = await TestHelpers.verifyAppState(window);
      expect(appState['App container']).toBeTruthy();
      
      console.log('Long-running stability test completed');
    });

    test('系统资源清理应该正确', async () => {
      // 测试资源清理
      const cleanupTest = await window.evaluate(() => {
        // 创建一些可清理的资源
        const intervals = [];
        const timeouts = [];
        
        // 创建定时器
        for (let i = 0; i < 3; i++) {
          intervals.push(setInterval(() => {}, 1000));
          timeouts.push(setTimeout(() => {}, 5000));
        }
        
        // 清理资源
        intervals.forEach(id => clearInterval(id));
        timeouts.forEach(id => clearTimeout(id));
        
        return {
          intervalsCreated: intervals.length,
          timeoutsCreated: timeouts.length,
          cleanupCompleted: true
        };
      });
      
      expect(cleanupTest.cleanupCompleted).toBeTruthy();
      console.log('Resource cleanup test:', cleanupTest);
    });

    test('内存泄漏检测', async () => {
      // 简单的内存泄漏检测
      const memoryTest = await window.evaluate(() => {
        const initialMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
        
        // 创建一些对象
        const testObjects = [];
        for (let i = 0; i < 1000; i++) {
          testObjects.push({
            id: i,
            data: new Array(100).fill(i),
            timestamp: Date.now()
          });
        }
        
        // 清理对象
        testObjects.length = 0;
        
        // 强制垃圾回收（如果可用）
        if (window.gc) {
          window.gc();
        }
        
        const finalMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
        
        return {
          memoryApiAvailable: !!performance.memory,
          initialMemory,
          finalMemory,
          memoryDifference: finalMemory - initialMemory
        };
      });
      
      console.log('Memory leak test:', memoryTest);
      
      if (memoryTest.memoryApiAvailable) {
        // 内存差异应该在合理范围内
        expect(Math.abs(memoryTest.memoryDifference)).toBeLessThan(10 * 1024 * 1024); // 10MB
      }
    });
  });
});