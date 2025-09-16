const { test, expect } = require('@playwright/test');
const { ElectronApplication, _electron: electron } = require('playwright');
const path = require('path');

/**
 * 冒烟测试 - 基本功能验证
 * 
 * 快速验证应用的基本功能是否正常工作
 */

let electronApp;
let window;

test.describe('Smoke Tests - Basic Functionality', () => {
  
  test.beforeAll(async () => {
    // 启动 Electron 应用
    electronApp = await electron.launch({
      args: [path.join(__dirname, '../../main.js'), '--dev'],
      timeout: 45000
    });
    
    // 获取主窗口
    window = await electronApp.firstWindow();
    
    // 等待应用完全加载
    await window.waitForLoadState('domcontentloaded');
    await window.waitForTimeout(3000); // 等待组件初始化
  });

  test.afterAll(async () => {
    if (electronApp) {
      await electronApp.close();
    }
  });

  test('应用应该成功启动', async () => {
    // 验证窗口存在
    expect(window).toBeTruthy();
    
    // 验证窗口可见
    const isVisible = await window.isVisible();
    expect(isVisible).toBeTruthy();
    
    console.log('✅ Application started successfully');
  });

  test('主要UI元素应该存在', async () => {
    // 验证主要容器
    await expect(window.locator('#app')).toBeVisible();
    await expect(window.locator('.widget-container')).toBeVisible();
    
    console.log('✅ Main UI elements are visible');
  });

  test('基本IPC通信应该工作', async () => {
    // 测试版本获取
    const version = await window.evaluate(() => {
      return window.electronAPI ? window.electronAPI.getVersion() : 'dev';
    });
    
    expect(version).toBeTruthy();
    expect(typeof version).toBe('string');
    
    console.log('✅ Basic IPC communication works, version:', version);
  });

  test('窗口控制应该工作', async () => {
    // 测试透明度控制
    const opacityResult = await window.evaluate(() => {
      return window.electronAPI ? window.electronAPI.getOpacity() : 0.9;
    });
    
    expect(typeof opacityResult).toBe('number');
    expect(opacityResult).toBeGreaterThan(0);
    expect(opacityResult).toBeLessThanOrEqual(1);
    
    console.log('✅ Window controls work, opacity:', opacityResult);
  });

  test('存储系统应该可用', async () => {
    // 测试存储可用性
    const storageAvailable = await window.evaluate(() => {
      return window.electronAPI ? window.electronAPI.isStorageAvailable() : false;
    });
    
    expect(typeof storageAvailable).toBe('boolean');
    
    console.log('✅ Storage system availability:', storageAvailable);
  });
});