/**
 * E2E 测试辅助工具
 * 提供通用的测试辅助函数和工具
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

class TestHelpers {
  /**
   * 等待元素出现并可见
   * @param {Page} page - Playwright页面对象
   * @param {string} selector - 元素选择器
   * @param {number} timeout - 超时时间（毫秒）
   */
  static async waitForElement(page, selector, timeout = 5000) {
    try {
      await page.waitForSelector(selector, { state: 'visible', timeout });
      return true;
    } catch (error) {
      console.warn(`Element ${selector} not found within ${timeout}ms`);
      return false;
    }
  }

  /**
   * 安全地点击元素
   * @param {Page} page - Playwright页面对象
   * @param {string} selector - 元素选择器
   */
  static async safeClick(page, selector) {
    try {
      const element = page.locator(selector);
      await element.waitFor({ state: 'visible', timeout: 3000 });
      await element.click();
      return true;
    } catch (error) {
      console.warn(`Failed to click element ${selector}:`, error.message);
      return false;
    }
  }

  /**
   * 安全地填写输入框
   * @param {Page} page - Playwright页面对象
   * @param {string} selector - 输入框选择器
   * @param {string} text - 要输入的文本
   */
  static async safeFill(page, selector, text) {
    try {
      const input = page.locator(selector);
      await input.waitFor({ state: 'visible', timeout: 3000 });
      await input.clear();
      await input.fill(text);
      return true;
    } catch (error) {
      console.warn(`Failed to fill element ${selector}:`, error.message);
      return false;
    }
  }

  /**
   * 添加待办事项的通用方法
   * @param {Page} page - Playwright页面对象
   * @param {string} todoText - 待办事项文本
   */
  static async addTodo(page, todoText) {
    const inputSelectors = [
      '.todo-input',
      'input[placeholder*="待办"]',
      'input[placeholder*="todo"]',
      '#todo-input',
      '.add-todo-input'
    ];

    for (const selector of inputSelectors) {
      const input = page.locator(selector);
      if (await input.count() > 0) {
        await input.fill(todoText);
        
        // 尝试找到添加按钮
        const addButtonSelectors = [
          '.add-todo-btn',
          '.todo-add-button',
          'button[type="submit"]',
          '.add-btn'
        ];
        
        let buttonClicked = false;
        for (const btnSelector of addButtonSelectors) {
          const button = page.locator(btnSelector);
          if (await button.count() > 0) {
            await button.click();
            buttonClicked = true;
            break;
          }
        }
        
        // 如果没有找到按钮，尝试按回车键
        if (!buttonClicked) {
          await input.press('Enter');
        }
        
        return true;
      }
    }
    
    throw new Error('Could not find todo input element');
  }

  /**
   * 获取待办事项列表
   * @param {Page} page - Playwright页面对象
   */
  static async getTodoItems(page) {
    const todoSelectors = [
      '.todo-item',
      '.todo-list-item',
      '.task-item'
    ];

    for (const selector of todoSelectors) {
      const items = page.locator(selector);
      if (await items.count() > 0) {
        return items;
      }
    }
    
    return page.locator('.todo-item'); // 返回默认选择器
  }

  /**
   * 切换待办事项完成状态
   * @param {Page} page - Playwright页面对象
   * @param {number} index - 待办事项索引
   */
  static async toggleTodo(page, index = 0) {
    const todoItems = await this.getTodoItems(page);
    const todoItem = todoItems.nth(index);
    
    const checkboxSelectors = [
      '.todo-complete',
      '.todo-checkbox',
      'input[type="checkbox"]',
      '.complete-btn'
    ];

    for (const selector of checkboxSelectors) {
      const checkbox = todoItem.locator(selector);
      if (await checkbox.count() > 0) {
        await checkbox.click();
        return true;
      }
    }
    
    throw new Error('Could not find todo completion control');
  }

  /**
   * 删除待办事项
   * @param {Page} page - Playwright页面对象
   * @param {number} index - 待办事项索引
   */
  static async deleteTodo(page, index = 0) {
    const todoItems = await this.getTodoItems(page);
    const todoItem = todoItems.nth(index);
    
    const deleteSelectors = [
      '.todo-delete',
      '.delete-btn',
      '.remove-btn',
      '.todo-remove'
    ];

    for (const selector of deleteSelectors) {
      const deleteBtn = todoItem.locator(selector);
      if (await deleteBtn.count() > 0) {
        await deleteBtn.click();
        return true;
      }
    }
    
    throw new Error('Could not find todo delete control');
  }

  /**
   * 验证应用基本状态
   * @param {Page} page - Playwright页面对象
   */
  static async verifyAppState(page) {
    const checks = [
      { selector: '#app', name: 'App container' },
      { selector: '.widget-container', name: 'Widget container' },
      { selector: '.left-panel', name: 'Left panel' },
      { selector: '.right-panel', name: 'Right panel' },
      { selector: '#calendar-container', name: 'Calendar container' },
      { selector: '#todo-container', name: 'Todo container' }
    ];

    const results = {};
    
    for (const check of checks) {
      try {
        await page.locator(check.selector).waitFor({ state: 'visible', timeout: 3000 });
        results[check.name] = true;
      } catch (error) {
        results[check.name] = false;
        console.warn(`${check.name} not visible:`, error.message);
      }
    }
    
    return results;
  }

  /**
   * 测试IPC功能
   * @param {Page} page - Playwright页面对象
   * @param {string} method - IPC方法名
   * @param {*} args - 方法参数
   */
  static async testIPC(page, method, ...args) {
    try {
      const result = await page.evaluate(([methodName, ...methodArgs]) => {
        if (window.electronAPI && window.electronAPI[methodName]) {
          return window.electronAPI[methodName](...methodArgs);
        }
        throw new Error(`IPC method ${methodName} not available`);
      }, [method, ...args]);
      
      return { success: true, result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 生成测试数据
   * @param {string} prefix - 前缀
   */
  static generateTestData(prefix = 'test') {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}_${timestamp}_${random}`;
  }

  /**
   * 等待并验证元素数量
   * @param {Page} page - Playwright页面对象
   * @param {string} selector - 元素选择器
   * @param {number} expectedCount - 期望的元素数量
   * @param {number} timeout - 超时时间
   */
  static async waitForElementCount(page, selector, expectedCount, timeout = 5000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const count = await page.locator(selector).count();
      if (count === expectedCount) {
        return true;
      }
      await page.waitForTimeout(100);
    }
    
    const actualCount = await page.locator(selector).count();
    throw new Error(`Expected ${expectedCount} elements with selector "${selector}", but found ${actualCount}`);
  }

  /**
   * 截图用于调试
   * @param {Page} page - Playwright页面对象
   * @param {string} name - 截图名称
   */
  static async takeDebugScreenshot(page, name) {
    try {
      const screenshotPath = path.join(__dirname, '../screenshots', `${name}_${Date.now()}.png`);
      
      // 确保截图目录存在
      const screenshotDir = path.dirname(screenshotPath);
      if (!fs.existsSync(screenshotDir)) {
        fs.mkdirSync(screenshotDir, { recursive: true });
      }
      
      await page.screenshot({ path: screenshotPath, fullPage: true });
      console.log(`Debug screenshot saved: ${screenshotPath}`);
      return screenshotPath;
    } catch (error) {
      console.warn('Failed to take debug screenshot:', error.message);
      return null;
    }
  }

  /**
   * 获取平台信息
   */
  static getPlatformInfo() {
    return {
      platform: os.platform(),
      arch: os.arch(),
      release: os.release(),
      isWindows: os.platform() === 'win32',
      isMac: os.platform() === 'darwin',
      isLinux: os.platform() === 'linux'
    };
  }

  /**
   * 清理测试数据
   * @param {Page} page - Playwright页面对象
   */
  static async cleanupTestData(page) {
    try {
      // 清除所有待办事项
      const todoItems = await this.getTodoItems(page);
      const count = await todoItems.count();
      
      for (let i = count - 1; i >= 0; i--) {
        try {
          await this.deleteTodo(page, i);
          await page.waitForTimeout(100);
        } catch (error) {
          console.warn(`Failed to delete todo item ${i}:`, error.message);
        }
      }
      
      // 清除本地存储数据
      await page.evaluate(() => {
        if (window.electronAPI && window.electronAPI.saveTodos) {
          return window.electronAPI.saveTodos([]);
        }
      });
      
      console.log('Test data cleanup completed');
    } catch (error) {
      console.warn('Test data cleanup failed:', error.message);
    }
  }
}

module.exports = TestHelpers;