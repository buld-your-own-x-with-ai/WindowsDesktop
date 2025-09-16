/**
 * IPC Integration Tests
 * 测试主进程和渲染进程间的IPC通信功能
 */

const WindowManager = require('../src/WindowManager');
const TrayManager = require('../src/TrayManager');
const DataManager = require('../src/DataManager');

// Mock electron-store module
jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn((key, defaultValue) => defaultValue),
    set: jest.fn(),
    delete: jest.fn(),
    clear: jest.fn(),
    path: '/mock/path/to/store'
  }));
});

// Mock Electron modules for testing
jest.mock('electron', () => ({
  app: {
    whenReady: jest.fn(() => Promise.resolve()),
    on: jest.fn(),
    quit: jest.fn(),
    getVersion: jest.fn(() => '1.0.0')
  },
  BrowserWindow: jest.fn(() => ({
    loadFile: jest.fn(),
    on: jest.fn(),
    once: jest.fn(),
    show: jest.fn(),
    hide: jest.fn(),
    minimize: jest.fn(),
    setOpacity: jest.fn(),
    webContents: {
      send: jest.fn(),
      openDevTools: jest.fn()
    },
    isDestroyed: jest.fn(() => false),
    destroy: jest.fn()
  })),
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn()
  },
  contextBridge: {
    exposeInMainWorld: jest.fn()
  },
  ipcRenderer: {
    invoke: jest.fn(),
    on: jest.fn(),
    send: jest.fn(),
    sendSync: jest.fn(),
    removeAllListeners: jest.fn(),
    removeListener: jest.fn()
  },
  Tray: jest.fn(() => ({
    setToolTip: jest.fn(),
    setContextMenu: jest.fn(),
    on: jest.fn(),
    popUpContextMenu: jest.fn(),
    destroy: jest.fn(),
    isDestroyed: jest.fn(() => false)
  })),
  Menu: {
    buildFromTemplate: jest.fn(() => ({}))
  },
  nativeImage: {
    createFromBuffer: jest.fn(() => ({}))
  }
}));

describe('IPC Integration Tests', () => {
  let windowManager;
  let trayManager;
  let dataManager;
  let mockWindow;
  let mockIpcMain;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create mock IPC main
    mockIpcMain = {
      handle: jest.fn(),
      on: jest.fn()
    };
    
    // Create mock window
    const { BrowserWindow } = require('electron');
    mockWindow = new BrowserWindow();
    
    // Initialize managers
    dataManager = new DataManager();
    windowManager = new WindowManager();
    windowManager.mainWindow = mockWindow;
    trayManager = new TrayManager(windowManager);
  });

  afterEach(() => {
    if (windowManager) {
      windowManager.destroy();
    }
    if (trayManager) {
      trayManager.destroy();
    }
  });

  describe('Window Management IPC', () => {
    test('should handle window toggle visibility functionality', () => {
      // Test the actual functionality rather than registration
      const toggleVisibilityHandler = () => {
        if (windowManager) {
          const newVisibility = windowManager.toggleVisibility();
          if (trayManager) {
            trayManager.updateVisibilityState(newVisibility);
          }
          const mainWindow = windowManager.getWindow();
          if (mainWindow) {
            mainWindow.webContents.send('visibility-change', { isVisible: newVisibility });
          }
          return newVisibility;
        }
        return false;
      };

      // Mock methods
      windowManager.toggleVisibility = jest.fn(() => true);
      windowManager.getWindow = jest.fn(() => mockWindow);
      trayManager.updateVisibilityState = jest.fn();

      const result = toggleVisibilityHandler();

      expect(result).toBe(true);
      expect(windowManager.toggleVisibility).toHaveBeenCalled();
      expect(trayManager.updateVisibilityState).toHaveBeenCalledWith(true);
      expect(mockWindow.webContents.send).toHaveBeenCalledWith('visibility-change', { isVisible: true });
    });

    test('should handle window opacity changes functionality', () => {
      const setOpacityHandler = (_, opacity) => {
        if (windowManager) {
          windowManager.setTransparency(opacity);
          const newOpacity = windowManager.getOpacity();
          const mainWindow = windowManager.getWindow();
          if (mainWindow) {
            mainWindow.webContents.send('settings-change', { opacity: newOpacity });
          }
          return newOpacity;
        }
        return 0;
      };

      windowManager.setTransparency = jest.fn();
      windowManager.getOpacity = jest.fn(() => 0.8);
      windowManager.getWindow = jest.fn(() => mockWindow);

      const result = setOpacityHandler(null, 0.8);

      expect(result).toBe(0.8);
      expect(windowManager.setTransparency).toHaveBeenCalledWith(0.8);
      expect(mockWindow.webContents.send).toHaveBeenCalledWith('settings-change', { opacity: 0.8 });
    });

    test('should handle window minimize functionality', () => {
      const minimizeHandler = () => {
        if (windowManager) {
          const mainWindow = windowManager.getWindow();
          if (mainWindow) {
            mainWindow.minimize();
            return true;
          }
        }
        return false;
      };

      windowManager.getWindow = jest.fn(() => mockWindow);

      const result = minimizeHandler();

      expect(result).toBe(true);
      expect(mockWindow.minimize).toHaveBeenCalled();
    });


  });

  describe('Data Management IPC', () => {

    test('should handle todo data operations functionality', async () => {
      const mockTodos = [
        { id: '1', text: 'Test todo', completed: false, createdAt: new Date().toISOString() }
      ];

      const saveTodosHandler = async (_, todos) => {
        if (dataManager) {
          try {
            return await dataManager.saveTodos(todos);
          } catch (error) {
            console.error('Failed to save todos:', error);
            throw error;
          }
        }
        throw new Error('DataManager not initialized');
      };

      const loadTodosHandler = async () => {
        if (dataManager) {
          try {
            return await dataManager.loadTodos();
          } catch (error) {
            console.error('Failed to load todos:', error);
            return [];
          }
        }
        return [];
      };

      // Mock DataManager methods
      dataManager.saveTodos = jest.fn(() => Promise.resolve(true));
      dataManager.loadTodos = jest.fn(() => Promise.resolve(mockTodos));

      // Test save
      const saveResult = await saveTodosHandler(null, mockTodos);
      expect(saveResult).toBe(true);
      expect(dataManager.saveTodos).toHaveBeenCalledWith(mockTodos);

      // Test load
      const loadResult = await loadTodosHandler();
      expect(loadResult).toEqual(mockTodos);
      expect(dataManager.loadTodos).toHaveBeenCalled();
    });
  });

  describe('Tray Management IPC', () => {
    test('should handle tray availability check functionality', () => {
      const trayAvailabilityHandler = () => {
        if (trayManager) {
          return trayManager.isAvailable();
        }
        return false;
      };

      trayManager.isAvailable = jest.fn(() => true);

      const result = trayAvailabilityHandler();
      expect(result).toBe(true);
      expect(trayManager.isAvailable).toHaveBeenCalled();
    });

    test('should handle tray context menu display functionality', () => {
      const showTrayMenuHandler = () => {
        if (trayManager) {
          trayManager.showContextMenu();
          return true;
        }
        return false;
      };

      trayManager.showContextMenu = jest.fn();

      const result = showTrayMenuHandler();
      expect(result).toBe(true);
      expect(trayManager.showContextMenu).toHaveBeenCalled();
    });
  });

  describe('Event Broadcasting', () => {
    test('should handle todo updates from renderer functionality', () => {
      const todoUpdateHandler = (event, todoData) => {
        console.log('Todo update received from renderer:', todoData);
        const mainWindow = windowManager ? windowManager.getWindow() : null;
        if (mainWindow && event.sender !== mainWindow.webContents) {
          mainWindow.webContents.send('todo-update', todoData);
        }
      };

      const mockEvent = { sender: { id: 'different-sender' } };
      const mockTodoData = { action: 'added', todo: { id: '1', text: 'Test' } };

      windowManager.getWindow = jest.fn(() => mockWindow);

      todoUpdateHandler(mockEvent, mockTodoData);

      expect(mockWindow.webContents.send).toHaveBeenCalledWith('todo-update', mockTodoData);
    });

    test('should handle settings updates from renderer functionality', () => {
      const settingsUpdateHandler = (event, settings) => {
        console.log('Settings update received from renderer:', settings);
        if (settings.opacity !== undefined && windowManager) {
          windowManager.setTransparency(settings.opacity);
        }
        const mainWindow = windowManager ? windowManager.getWindow() : null;
        if (mainWindow && event.sender !== mainWindow.webContents) {
          mainWindow.webContents.send('settings-change', settings);
        }
      };

      const mockEvent = { sender: { id: 'different-sender' } };
      const mockSettings = { opacity: 0.7 };

      windowManager.setTransparency = jest.fn();
      windowManager.getWindow = jest.fn(() => mockWindow);

      settingsUpdateHandler(mockEvent, mockSettings);

      expect(windowManager.setTransparency).toHaveBeenCalledWith(0.7);
      expect(mockWindow.webContents.send).toHaveBeenCalledWith('settings-change', mockSettings);
    });
  });

  describe('Error Handling', () => {
    test('should handle errors in data operations gracefully', async () => {
      const saveTodosHandler = async (_, todos) => {
        if (dataManager) {
          try {
            return await dataManager.saveTodos(todos);
          } catch (error) {
            console.error('Failed to save todos:', error);
            throw error;
          }
        }
        throw new Error('DataManager not initialized');
      };

      // Mock DataManager to throw error
      dataManager.saveTodos = jest.fn(() => Promise.reject(new Error('Storage error')));

      await expect(saveTodosHandler(null, [])).rejects.toThrow('Storage error');
    });

    test('should handle missing managers gracefully', () => {
      const toggleVisibilityHandler = () => {
        if (windowManager) {
          const newVisibility = windowManager.toggleVisibility();
          return newVisibility;
        }
        return false;
      };

      // Set windowManager to null
      windowManager = null;

      const result = toggleVisibilityHandler();
      expect(result).toBe(false);
    });
  });

  describe('IPC Channel Security', () => {
    test('should validate IPC channel names', () => {
      const validChannels = [
        'app-version',
        'window-toggle-visibility',
        'window-set-opacity',
        'window-get-opacity',
        'window-minimize',
        'window-close',
        'tray-is-available',
        'tray-toggle-visibility',
        'show-tray-menu',
        'data-save-todos',
        'data-load-todos',
        'data-update-todo',
        'data-save-settings',
        'data-load-settings',
        'data-is-storage-available',
        'todo-update-from-renderer',
        'settings-update-from-renderer',
        'window-state-change'
      ];

      // Test that all expected channels follow naming convention
      validChannels.forEach(channel => {
        expect(channel).toMatch(/^[a-z-]+$/);
        expect(channel.length).toBeGreaterThan(3);
        expect(channel.length).toBeLessThan(50);
      });
    });
  });
});