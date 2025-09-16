const { app, BrowserWindow, ipcMain } = require('electron');

// Lazy load modules to improve startup time
let WindowManager, TrayManager, DataManager, PerformanceMonitor;
let windowManager, trayManager, dataManager, performanceMonitor;

// Performance optimization: Disable hardware acceleration for better compatibility
app.disableHardwareAcceleration();

// Performance optimization: Set app user model ID for Windows
if (process.platform === 'win32') {
  app.setAppUserModelId('com.desktopwidget.app');
}

// Memory optimization: Limit the number of processes
app.commandLine.appendSwitch('--max_old_space_size', '512');
app.commandLine.appendSwitch('--js-flags', '--max-old-space-size=512');

// Performance optimization: Enable process reuse
app.allowRendererProcessReuse = true;

async function createWindow() {
  // Lazy load modules for better startup performance
  if (!WindowManager) {
    WindowManager = require('./src/WindowManager');
    TrayManager = require('./src/TrayManager');
    DataManager = require('./src/DataManager');
    PerformanceMonitor = require('./src/PerformanceMonitor');
  }

  // Initialize performance monitoring
  if (!performanceMonitor) {
    performanceMonitor = new PerformanceMonitor();
    performanceMonitor.start();
  }

  // Create data manager instance first
  dataManager = new DataManager();
  
  // Create window manager instance
  windowManager = new WindowManager();
  
  // Create the desktop background window
  const mainWindow = windowManager.createDesktopWindow();

  // Performance optimization: Preload critical data
  try {
    await dataManager.loadTodos();
    await dataManager.loadSettings();
  } catch (error) {
    console.warn('Failed to preload data:', error);
  }

  // Create tray manager instance and setup system tray
  trayManager = new TrayManager(windowManager);
  trayManager.createTray();

  // Open DevTools in development mode
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  // Performance optimization: Optimize renderer process
  mainWindow.webContents.on('dom-ready', () => {
    // Inject performance optimizations
    mainWindow.webContents.executeJavaScript(`
      // Optimize scroll performance
      document.addEventListener('wheel', (e) => {
        e.preventDefault();
      }, { passive: false });
      
      // Optimize resize performance
      let resizeTimeout;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
          window.dispatchEvent(new Event('optimized-resize'));
        }, 100);
      });
    `);
  });

  return mainWindow;
}

// This method will be called when Electron has finished initialization
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    // On macOS, re-create a window when the dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  // With system tray, we don't quit when windows are closed
  // The app continues running in the background
  // Users can quit through the tray menu
});

// Security: Prevent new window creation
app.on('web-contents-created', (_, contents) => {
  contents.on('new-window', (event) => {
    event.preventDefault();
  });
});

// Basic IPC handlers (will be expanded in later tasks)
ipcMain.handle('app-version', () => {
  return app.getVersion();
});

// IPC handlers for window management
ipcMain.handle('window-toggle-visibility', () => {
  if (windowManager) {
    const newVisibility = windowManager.toggleVisibility();
    // Update tray menu to reflect new visibility state
    if (trayManager) {
      trayManager.updateVisibilityState(newVisibility);
    }
    // Broadcast visibility change to renderer
    const mainWindow = windowManager.getWindow();
    if (mainWindow) {
      mainWindow.webContents.send('visibility-change', { isVisible: newVisibility });
    }
    return newVisibility;
  }
  return false;
});

ipcMain.handle('window-set-opacity', (_, opacity) => {
  if (windowManager) {
    windowManager.setTransparency(opacity);
    const newOpacity = windowManager.getOpacity();
    // Broadcast opacity change to renderer
    const mainWindow = windowManager.getWindow();
    if (mainWindow) {
      mainWindow.webContents.send('settings-change', { opacity: newOpacity });
    }
    return newOpacity;
  }
  return 0;
});

ipcMain.handle('window-get-opacity', () => {
  if (windowManager) {
    return windowManager.getOpacity();
  }
  return 0;
});

ipcMain.handle('window-minimize', () => {
  if (windowManager) {
    const mainWindow = windowManager.getWindow();
    if (mainWindow) {
      mainWindow.minimize();
      return true;
    }
  }
  return false;
});

ipcMain.handle('window-close', () => {
  if (windowManager) {
    const newVisibility = windowManager.toggleVisibility();
    // Update tray menu to reflect new visibility state
    if (trayManager) {
      trayManager.updateVisibilityState(newVisibility);
    }
    return true;
  }
  return false;
});

// IPC handlers for tray management
ipcMain.handle('tray-is-available', () => {
  if (trayManager) {
    return trayManager.isAvailable();
  }
  return false;
});

ipcMain.handle('tray-toggle-visibility', () => {
  if (trayManager) {
    return trayManager.toggleVisibility();
  }
  return false;
});

ipcMain.handle('show-tray-menu', () => {
  if (trayManager) {
    trayManager.showContextMenu();
    return true;
  }
  return false;
});

// IPC handlers for performance monitoring
ipcMain.handle('performance-get-summary', () => {
  if (performanceMonitor) {
    return performanceMonitor.getSummary();
  }
  return null;
});

ipcMain.handle('performance-export-metrics', () => {
  if (performanceMonitor) {
    return performanceMonitor.exportMetrics();
  }
  return null;
});

// IPC handlers for data persistence
ipcMain.handle('data-save-todos', async (_, todos) => {
  if (dataManager) {
    try {
      return await dataManager.saveTodos(todos);
    } catch (error) {
      console.error('Failed to save todos:', error);
      throw error;
    }
  }
  throw new Error('DataManager not initialized');
});

ipcMain.handle('data-load-todos', async () => {
  if (dataManager) {
    try {
      return await dataManager.loadTodos();
    } catch (error) {
      console.error('Failed to load todos:', error);
      return [];
    }
  }
  return [];
});

ipcMain.handle('data-update-todo', async (_, id, todoData) => {
  if (dataManager) {
    try {
      return await dataManager.updateTodo(id, todoData);
    } catch (error) {
      console.error('Failed to update todo:', error);
      throw error;
    }
  }
  throw new Error('DataManager not initialized');
});

ipcMain.handle('data-save-settings', async (_, settings) => {
  if (dataManager) {
    try {
      return await dataManager.saveSettings(settings);
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw error;
    }
  }
  throw new Error('DataManager not initialized');
});

ipcMain.handle('data-load-settings', async () => {
  if (dataManager) {
    try {
      return await dataManager.loadSettings();
    } catch (error) {
      console.error('Failed to load settings:', error);
      return {
        opacity: 0.9,
        position: { x: 100, y: 100 },
        isVisible: true
      };
    }
  }
  return {
    opacity: 0.9,
    position: { x: 100, y: 100 },
    isVisible: true
  };
});

ipcMain.handle('data-is-storage-available', async () => {
  if (dataManager) {
    try {
      return await dataManager.isStorageAvailable();
    } catch (error) {
      console.error('Failed to check storage availability:', error);
      return false;
    }
  }
  return false;
});

// Event listeners for renderer-to-main communication
ipcMain.on('todo-update-from-renderer', (event, todoData) => {
  if (performanceMonitor) {
    performanceMonitor.incrementIpcMessages();
  }
  console.log('Todo update received from renderer:', todoData);
  // Broadcast to other renderer processes if needed (for multi-window support)
  const mainWindow = windowManager ? windowManager.getWindow() : null;
  if (mainWindow && event.sender !== mainWindow.webContents) {
    mainWindow.webContents.send('todo-update', todoData);
  }
});

ipcMain.on('settings-update-from-renderer', (event, settings) => {
  console.log('Settings update received from renderer:', settings);
  // Apply settings to main process components
  if (settings.opacity !== undefined && windowManager) {
    windowManager.setTransparency(settings.opacity);
  }
  // Broadcast to other renderer processes if needed
  const mainWindow = windowManager ? windowManager.getWindow() : null;
  if (mainWindow && event.sender !== mainWindow.webContents) {
    mainWindow.webContents.send('settings-change', settings);
  }
});

ipcMain.on('window-state-change', (event, state) => {
  console.log('Window state change received from renderer:', state);
  // Handle window state changes from renderer
  if (state.requestVisibilityToggle && windowManager) {
    const newVisibility = windowManager.toggleVisibility();
    if (trayManager) {
      trayManager.updateVisibilityState(newVisibility);
    }
    event.reply('visibility-change', { isVisible: newVisibility });
  }
});

// Handle app termination
app.on('before-quit', () => {
  // Log final performance summary
  if (performanceMonitor) {
    performanceMonitor.logSummary();
    performanceMonitor.destroy();
  }
  
  // Clean up tray before quitting
  if (trayManager) {
    trayManager.destroy();
  }
});

// Export for testing
module.exports = { createWindow, WindowManager, TrayManager, DataManager };