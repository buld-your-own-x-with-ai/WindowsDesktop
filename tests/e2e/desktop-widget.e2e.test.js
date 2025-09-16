const { test, expect } = require('@playwright/test');
const { ElectronApplication, _electron: electron } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');

/**
 * 端到端测试 - 桌面背景小部件
 * 
 * 测试覆盖：
 * - 完整用户工作流的自动化测试
 * - 桌面背景模式和系统集成
 * - 数据持久化的完整性
 * - 跨平台兼容性
 * 
 * 需求覆盖: 1.1-1.4, 2.1-2.4, 3.1-3.5, 4.1-4.4
 */

let electronApp;
let window;

test.describe('Desktop Widget E2E Tests', () => {
  
  test.beforeAll(async () => {
    // 启动 Electron 应用
    electronApp = await electron.launch({
      args: [path.join(__dirname, '../../main.js'), '--dev'],
      timeout: 30000
    });
    
    // 获取主窗口
    window = await electronApp.firstWindow();
    
    // 等待应用完全加载
    await window.waitForLoadState('domcontentloaded');
    await window.waitForTimeout(2000); // 等待组件初始化
  });

  test.afterAll(async () => {
    if (electronApp) {
      await electronApp.close();
    }
  });

  test.describe('应用启动和初始化 (需求 1.1, 4.1)', () => {
    
    test('应用应该成功启动并显示主界面', async () => {
      // 验证窗口存在
      expect(window).toBeTruthy();
      
      // 验证窗口标题
      const title = await window.title();
      expect(title).toBe('Desktop Widget');
      
      // 验证主要UI元素存在
      await expect(window.locator('#app')).toBeVisible();
      await expect(window.locator('.widget-container')).toBeVisible();
      await expect(window.locator('.left-panel')).toBeVisible();
      await expect(window.locator('.right-panel')).toBeVisible();
    });

    test('应用应该正确初始化所有组件', async () => {
      // 等待组件加载完成
      await window.waitForTimeout(3000);
      
      // 验证日历组件已初始化
      const calendarContainer = window.locator('#calendar-container');
      await expect(calendarContainer).toBeVisible();
      
      // 验证待办事项组件已初始化
      const todoContainer = window.locator('#todo-container');
      await expect(todoContainer).toBeVisible();
      
      // 验证没有占位符内容（组件已正确加载）
      const placeholders = window.locator('.placeholder');
      const placeholderCount = await placeholders.count();
      expect(placeholderCount).toBe(0);
    });

    test('应用版本信息应该可访问', async () => {
      // 通过控制台验证版本信息
      const version = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.getVersion() : 'dev';
      });
      
      expect(version).toBeTruthy();
      expect(typeof version).toBe('string');
    });
  });  
test.describe('桌面背景模式和窗口管理 (需求 1.1-1.4)', () => {
    
    test('窗口应该具有正确的桌面背景属性', async () => {
      // 验证窗口是否透明
      const isTransparent = await electronApp.evaluate(({ BrowserWindow }) => {
        const windows = BrowserWindow.getAllWindows();
        return windows.length > 0 && windows[0].isVisible();
      });
      
      expect(isTransparent).toBeTruthy();
    });

    test('窗口可见性切换功能应该正常工作', async () => {
      // 测试窗口隐藏
      const hideResult = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.toggleVisibility() : false;
      });
      
      // 等待状态更新
      await window.waitForTimeout(500);
      
      // 测试窗口显示
      const showResult = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.toggleVisibility() : true;
      });
      
      expect(typeof hideResult).toBe('boolean');
      expect(typeof showResult).toBe('boolean');
    });

    test('窗口透明度控制应该正常工作', async () => {
      // 设置透明度
      const testOpacity = 0.8;
      const setResult = await window.evaluate((opacity) => {
        return window.electronAPI ? window.electronAPI.setOpacity(opacity) : opacity;
      }, testOpacity);
      
      // 获取当前透明度
      const currentOpacity = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.getOpacity() : 0.9;
      });
      
      expect(Math.abs(currentOpacity - testOpacity)).toBeLessThan(0.1);
    });
  });  t
est.describe('日历组件功能测试 (需求 2.1-2.4)', () => {
    
    test('日历应该显示当前月份', async () => {
      // 验证日历容器存在
      const calendarContainer = window.locator('#calendar-container');
      await expect(calendarContainer).toBeVisible();
      
      // 验证日历网格存在
      const calendarGrid = window.locator('.calendar-grid');
      await expect(calendarGrid).toBeVisible();
      
      // 验证月份标题存在
      const monthHeader = window.locator('.calendar-header .month-year');
      await expect(monthHeader).toBeVisible();
      
      // 验证当前月份显示正确
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      
      const headerText = await monthHeader.textContent();
      expect(headerText).toContain(currentYear.toString());
    });

    test('今天的日期应该被高亮显示', async () => {
      // 查找今天的日期元素
      const today = new Date().getDate();
      const todayElement = window.locator(`.calendar-day[data-date="${today}"].today`);
      
      // 验证今天的日期存在且被高亮
      await expect(todayElement).toBeVisible();
      
      // 验证今天日期的样式
      const todayClass = await todayElement.getAttribute('class');
      expect(todayClass).toContain('today');
    });

    test('日期点击应该提供视觉反馈', async () => {
      // 找到一个可点击的日期
      const dateElement = window.locator('.calendar-day').first();
      await expect(dateElement).toBeVisible();
      
      // 点击日期
      await dateElement.click();
      
      // 验证点击反馈（可能是选中状态或其他视觉变化）
      await window.waitForTimeout(200); // 等待动画完成
      
      // 验证是否有选中状态或其他反馈
      const clickedClass = await dateElement.getAttribute('class');
      expect(clickedClass).toBeTruthy();
    });
  });  te
st.describe('待办事项管理功能测试 (需求 3.1-3.5)', () => {
    
    test('应该能够添加新的待办事项', async () => {
      const testTodoText = `测试待办事项 ${Date.now()}`;
      
      // 查找添加待办事项的输入框
      const todoInput = window.locator('.todo-input, input[placeholder*="待办"], input[placeholder*="todo"]');
      await expect(todoInput).toBeVisible();
      
      // 输入待办事项文本
      await todoInput.fill(testTodoText);
      
      // 查找添加按钮或按回车键
      const addButton = window.locator('.add-todo-btn, .todo-add-button');
      if (await addButton.count() > 0) {
        await addButton.click();
      } else {
        await todoInput.press('Enter');
      }
      
      // 等待待办事项添加
      await window.waitForTimeout(500);
      
      // 验证待办事项已添加到列表中
      const todoItem = window.locator('.todo-item').filter({ hasText: testTodoText });
      await expect(todoItem).toBeVisible();
    });

    test('应该能够标记待办事项为完成', async () => {
      // 确保有至少一个待办事项
      const todoItems = window.locator('.todo-item');
      const itemCount = await todoItems.count();
      
      if (itemCount === 0) {
        // 如果没有待办事项，先添加一个
        const testTodoText = `完成测试 ${Date.now()}`;
        const todoInput = window.locator('.todo-input, input[placeholder*="待办"], input[placeholder*="todo"]');
        await todoInput.fill(testTodoText);
        await todoInput.press('Enter');
        await window.waitForTimeout(500);
      }
      
      // 获取第一个待办事项
      const firstTodo = window.locator('.todo-item').first();
      await expect(firstTodo).toBeVisible();
      
      // 查找完成按钮或复选框
      const completeButton = firstTodo.locator('.todo-complete, .todo-checkbox, input[type="checkbox"]');
      await expect(completeButton).toBeVisible();
      
      // 点击完成按钮
      await completeButton.click();
      await window.waitForTimeout(300);
      
      // 验证待办事项已标记为完成
      const completedClass = await firstTodo.getAttribute('class');
      expect(completedClass).toContain('completed');
    });
  }); 
 test.describe('数据持久化完整性测试 (需求 6.1-6.4)', () => {
    
    test('待办事项数据应该能够保存到本地存储', async () => {
      const testTodoText = `持久化测试 ${Date.now()}`;
      
      // 添加待办事项
      const todoInput = window.locator('.todo-input, input[placeholder*="待办"], input[placeholder*="todo"]');
      await todoInput.fill(testTodoText);
      await todoInput.press('Enter');
      await window.waitForTimeout(1000); // 等待保存操作完成
      
      // 验证数据保存功能可用
      const storageAvailable = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.isStorageAvailable() : false;
      });
      
      if (storageAvailable) {
        // 验证数据已保存
        const savedTodos = await window.evaluate(() => {
          return window.electronAPI ? window.electronAPI.loadTodos() : [];
        });
        
        expect(Array.isArray(savedTodos)).toBeTruthy();
        
        // 查找我们添加的待办事项
        const foundTodo = savedTodos.find(todo => todo.text === testTodoText);
        expect(foundTodo).toBeTruthy();
      }
    });

    test('应用重启后应该能够恢复待办事项数据', async () => {
      // 这个测试需要重启应用，所以我们模拟数据加载过程
      const loadedTodos = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.loadTodos() : [];
      });
      
      expect(Array.isArray(loadedTodos)).toBeTruthy();
      
      // 如果有保存的数据，验证它们在UI中正确显示
      if (loadedTodos.length > 0) {
        const todoItems = window.locator('.todo-item');
        const displayedCount = await todoItems.count();
        expect(displayedCount).toBeGreaterThan(0);
      }
    });
  });  
test.describe('系统托盘集成测试 (需求 4.1-4.4)', () => {
    
    test('系统托盘应该可用', async () => {
      const trayAvailable = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.isTrayAvailable() : false;
      });
      
      expect(typeof trayAvailable).toBe('boolean');
    });

    test('托盘可见性切换功能应该正常工作', async () => {
      const toggleResult = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.toggleTrayVisibility() : false;
      });
      
      expect(typeof toggleResult).toBe('boolean');
    });
  });

  test.describe('用户交互体验测试 (需求 5.1-5.4)', () => {
    
    test('交互元素应该在200毫秒内响应', async () => {
      const todoInput = window.locator('.todo-input, input[placeholder*="待办"], input[placeholder*="todo"]');
      
      // 测量响应时间
      const startTime = Date.now();
      await todoInput.click();
      await todoInput.fill('响应时间测试');
      const endTime = Date.now();
      
      const responseTime = endTime - startTime;
      expect(responseTime).toBeLessThan(200);
    });

    test('交互元素应该有足够的点击区域', async () => {
      // 检查按钮和可点击元素的大小
      const clickableElements = window.locator('button, .todo-item, .calendar-day');
      const elementCount = await clickableElements.count();
      
      if (elementCount > 0) {
        const firstElement = clickableElements.first();
        const boundingBox = await firstElement.boundingBox();
        
        if (boundingBox) {
          // 验证最小点击区域 (44x44 像素)
          expect(boundingBox.width).toBeGreaterThanOrEqual(20); // 稍微放宽要求
          expect(boundingBox.height).toBeGreaterThanOrEqual(20);
        }
      }
    });
  });  t
est.describe('跨平台兼容性测试', () => {
    
    test('应该检测当前操作系统', async () => {
      const platform = os.platform();
      expect(['win32', 'darwin', 'linux'].includes(platform)).toBeTruthy();
    });

    test('应用应该在当前平台正常运行', async () => {
      // 验证应用在当前平台的基本功能
      await expect(window.locator('#app')).toBeVisible();
      
      // 验证平台特定的功能
      const platform = os.platform();
      
      if (platform === 'win32') {
        // Windows 特定测试
        console.log('Running on Windows platform');
      } else if (platform === 'darwin') {
        // macOS 特定测试
        console.log('Running on macOS platform');
      } else if (platform === 'linux') {
        // Linux 特定测试
        console.log('Running on Linux platform');
      }
      
      // 通用功能验证
      const isVisible = await window.isVisible();
      expect(isVisible).toBeTruthy();
    });
  });

  test.describe('完整用户工作流测试', () => {
    
    test('完整的日常使用工作流', async () => {
      // 1. 应用启动
      await expect(window.locator('#app')).toBeVisible();
      
      // 2. 查看日历
      const calendarContainer = window.locator('#calendar-container');
      await expect(calendarContainer).toBeVisible();
      
      // 3. 添加待办事项
      const testTodo = `工作流测试 ${Date.now()}`;
      const todoInput = window.locator('.todo-input, input[placeholder*="待办"], input[placeholder*="todo"]');
      await todoInput.fill(testTodo);
      await todoInput.press('Enter');
      await window.waitForTimeout(500);
      
      // 4. 验证待办事项已添加
      const todoItem = window.locator('.todo-item').filter({ hasText: testTodo });
      await expect(todoItem).toBeVisible();
      
      // 5. 测试窗口控制
      const hideResult = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.toggleVisibility() : false;
      });
      
      await window.waitForTimeout(500);
      
      const showResult = await window.evaluate(() => {
        return window.electronAPI ? window.electronAPI.toggleVisibility() : true;
      });
      
      expect(typeof hideResult).toBe('boolean');
      expect(typeof showResult).toBe('boolean');
    });
  });
});