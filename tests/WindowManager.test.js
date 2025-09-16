const WindowManager = require('../src/WindowManager');
const { BrowserWindow } = require('electron');

// Mock Electron's BrowserWindow
jest.mock('electron', () => ({
  BrowserWindow: jest.fn().mockImplementation(() => ({
    loadFile: jest.fn(),
    once: jest.fn((event, callback) => {
      if (event === 'ready-to-show') {
        // Simulate ready-to-show event
        setTimeout(callback, 0);
      }
    }),
    on: jest.fn(),
    show: jest.fn(),
    hide: jest.fn(),
    destroy: jest.fn(),
    setAlwaysOnTop: jest.fn(),
    setSkipTaskbar: jest.fn(),
    setType: jest.fn(),
    setVisibleOnAllWorkspaces: jest.fn(),
    setWindowLevel: jest.fn(),
    setFocusable: jest.fn(),
    setOpacity: jest.fn(),
    focus: jest.fn(),
    isDestroyed: jest.fn(() => false),
    webContents: {
      openDevTools: jest.fn()
    }
  }))
}));

describe('WindowManager', () => {
  let windowManager;
  let mockWindow;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    
    windowManager = new WindowManager();
    
    // Create a mock window instance
    mockWindow = {
      loadFile: jest.fn(),
      once: jest.fn(),
      on: jest.fn(),
      show: jest.fn(),
      hide: jest.fn(),
      destroy: jest.fn(),
      setAlwaysOnTop: jest.fn(),
      setSkipTaskbar: jest.fn(),
      setType: jest.fn(),
      setVisibleOnAllWorkspaces: jest.fn(),
      setWindowLevel: jest.fn(),
      setFocusable: jest.fn(),
      setOpacity: jest.fn(),
      focus: jest.fn(),
      isDestroyed: jest.fn(() => false),
      webContents: {
        openDevTools: jest.fn()
      }
    };

    // Mock BrowserWindow constructor to return our mock
    BrowserWindow.mockImplementation(() => mockWindow);
  });

  afterEach(() => {
    if (windowManager) {
      windowManager.destroy();
    }
  });

  describe('Constructor', () => {
    test('should initialize with default values', () => {
      expect(windowManager.mainWindow).toBeNull();
      expect(windowManager.isVisible).toBe(true);
      expect(windowManager.defaultOpacity).toBe(0.9);
      expect(windowManager.currentOpacity).toBe(0.9);
    });
  });

  describe('createDesktopWindow', () => {
    test('should create window with default options', () => {
      const window = windowManager.createDesktopWindow();

      expect(BrowserWindow).toHaveBeenCalledWith({
        width: 800,
        height: 600,
        transparent: true,
        frame: false,
        alwaysOnTop: false,
        skipTaskbar: true,
        resizable: false,
        focusable: true,
        show: false,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          enableRemoteModule: false,
          preload: expect.stringContaining('preload.js')
        }
      });

      expect(window).toBe(mockWindow);
      expect(windowManager.mainWindow).toBe(mockWindow);
    });

    test('should merge custom options with defaults', () => {
      const customOptions = {
        width: 1000,
        height: 800,
        customProperty: 'test'
      };

      windowManager.createDesktopWindow(customOptions);

      expect(BrowserWindow).toHaveBeenCalledWith(
        expect.objectContaining({
          width: 1000,
          height: 800,
          customProperty: 'test',
          transparent: true, // Should still have defaults
          frame: false
        })
      );
    });

    test('should load renderer HTML file', () => {
      windowManager.createDesktopWindow();
      
      expect(mockWindow.loadFile).toHaveBeenCalledWith(
        expect.stringContaining('index.html')
      );
    });

    test('should set up window event handlers', () => {
      windowManager.createDesktopWindow();
      
      expect(mockWindow.on).toHaveBeenCalledWith('closed', expect.any(Function));
      expect(mockWindow.on).toHaveBeenCalledWith('show', expect.any(Function));
      expect(mockWindow.on).toHaveBeenCalledWith('hide', expect.any(Function));
      expect(mockWindow.on).toHaveBeenCalledWith('focus', expect.any(Function));
    });

    test('should set up ready-to-show handler', () => {
      windowManager.createDesktopWindow();
      
      expect(mockWindow.once).toHaveBeenCalledWith('ready-to-show', expect.any(Function));
    });

    test('should call setDesktopLevel and show window when ready', (done) => {
      // Spy on setDesktopLevel method
      const setDesktopLevelSpy = jest.spyOn(windowManager, 'setDesktopLevel').mockImplementation();
      const setTransparencySpy = jest.spyOn(windowManager, 'setTransparency').mockImplementation();

      windowManager.createDesktopWindow();

      // Get the ready-to-show callback and call it
      const readyCallback = mockWindow.once.mock.calls.find(call => call[0] === 'ready-to-show')[1];
      
      readyCallback();

      // Use setTimeout to allow async operations to complete
      setTimeout(() => {
        expect(setDesktopLevelSpy).toHaveBeenCalled();
        expect(setTransparencySpy).toHaveBeenCalledWith(0.9);
        expect(mockWindow.show).toHaveBeenCalled();
        
        setDesktopLevelSpy.mockRestore();
        setTransparencySpy.mockRestore();
        done();
      }, 10);
    });
  });

  describe('setDesktopLevel', () => {
    beforeEach(() => {
      windowManager.createDesktopWindow();
    });

    test('should throw error if window not created', () => {
      const emptyWindowManager = new WindowManager();
      
      expect(() => {
        emptyWindowManager.setDesktopLevel();
      }).toThrow('Window not created. Call createDesktopWindow() first.');
    });

    test('should configure window for Windows platform', () => {
      const originalPlatform = process.platform;
      Object.defineProperty(process, 'platform', { value: 'win32' });

      windowManager.setDesktopLevel();

      expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(false);
      expect(mockWindow.setSkipTaskbar).toHaveBeenCalledWith(true);
      expect(mockWindow.setType).toHaveBeenCalledWith('desktop');
      expect(mockWindow.setFocusable).toHaveBeenCalledWith(false);

      Object.defineProperty(process, 'platform', { value: originalPlatform });
    });

    test('should configure window for macOS platform', () => {
      const originalPlatform = process.platform;
      Object.defineProperty(process, 'platform', { value: 'darwin' });

      windowManager.setDesktopLevel();

      expect(mockWindow.setVisibleOnAllWorkspaces).toHaveBeenCalledWith(true);
      expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(false);
      expect(mockWindow.setWindowLevel).toHaveBeenCalledWith('desktop');
      expect(mockWindow.setFocusable).toHaveBeenCalledWith(false);

      Object.defineProperty(process, 'platform', { value: originalPlatform });
    });

    test('should configure window for Linux platform', () => {
      const originalPlatform = process.platform;
      Object.defineProperty(process, 'platform', { value: 'linux' });

      windowManager.setDesktopLevel();

      expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(false);
      expect(mockWindow.setSkipTaskbar).toHaveBeenCalledWith(true);
      expect(mockWindow.setType).toHaveBeenCalledWith('desktop');
      expect(mockWindow.setFocusable).toHaveBeenCalledWith(false);

      Object.defineProperty(process, 'platform', { value: originalPlatform });
    });

    test('should handle errors gracefully and fallback', () => {
      // Mock setFocusable to throw an error (this is called on all platforms)
      mockWindow.setFocusable = jest.fn(() => {
        throw new Error('Platform not supported');
      });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      windowManager.setDesktopLevel();

      expect(consoleSpy).toHaveBeenCalledWith('Failed to set desktop level:', expect.any(Error));
      expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(false);

      consoleSpy.mockRestore();
    });
  });

  describe('setTransparency', () => {
    beforeEach(() => {
      windowManager.createDesktopWindow();
    });

    test('should throw error if window not created', () => {
      const emptyWindowManager = new WindowManager();
      
      expect(() => {
        emptyWindowManager.setTransparency(0.5);
      }).toThrow('Window not created. Call createDesktopWindow() first.');
    });

    test('should set valid opacity values', () => {
      windowManager.setTransparency(0.5);

      expect(mockWindow.setOpacity).toHaveBeenCalledWith(0.5);
      expect(windowManager.currentOpacity).toBe(0.5);
    });

    test('should throw error for opacity below 0', () => {
      expect(() => {
        windowManager.setTransparency(-0.1);
      }).toThrow('Opacity must be between 0 and 1');
    });

    test('should throw error for opacity above 1', () => {
      expect(() => {
        windowManager.setTransparency(1.1);
      }).toThrow('Opacity must be between 0 and 1');
    });

    test('should accept boundary values 0 and 1', () => {
      windowManager.setTransparency(0);
      expect(mockWindow.setOpacity).toHaveBeenCalledWith(0);
      expect(windowManager.currentOpacity).toBe(0);

      windowManager.setTransparency(1);
      expect(mockWindow.setOpacity).toHaveBeenCalledWith(1);
      expect(windowManager.currentOpacity).toBe(1);
    });
  });

  describe('toggleVisibility', () => {
    beforeEach(() => {
      windowManager.createDesktopWindow();
    });

    test('should throw error if window not created', () => {
      const emptyWindowManager = new WindowManager();
      
      expect(() => {
        emptyWindowManager.toggleVisibility();
      }).toThrow('Window not created. Call createDesktopWindow() first.');
    });

    test('should hide window when visible', () => {
      windowManager.isVisible = true;
      
      const result = windowManager.toggleVisibility();

      expect(mockWindow.hide).toHaveBeenCalled();
      expect(windowManager.isVisible).toBe(false);
      expect(result).toBe(false);
    });

    test('should show window when hidden', () => {
      windowManager.isVisible = false;
      
      const result = windowManager.toggleVisibility();

      expect(mockWindow.show).toHaveBeenCalled();
      expect(windowManager.isVisible).toBe(true);
      expect(result).toBe(true);
    });
  });

  describe('show and hide methods', () => {
    beforeEach(() => {
      windowManager.createDesktopWindow();
    });

    test('show should throw error if window not created', () => {
      const emptyWindowManager = new WindowManager();
      
      expect(() => {
        emptyWindowManager.show();
      }).toThrow('Window not created. Call createDesktopWindow() first.');
    });

    test('hide should throw error if window not created', () => {
      const emptyWindowManager = new WindowManager();
      
      expect(() => {
        emptyWindowManager.hide();
      }).toThrow('Window not created. Call createDesktopWindow() first.');
    });

    test('show should display window and update visibility', () => {
      windowManager.show();

      expect(mockWindow.show).toHaveBeenCalled();
      expect(windowManager.isVisible).toBe(true);
    });

    test('hide should hide window and update visibility', () => {
      windowManager.hide();

      expect(mockWindow.hide).toHaveBeenCalled();
      expect(windowManager.isVisible).toBe(false);
    });
  });

  describe('getters', () => {
    test('getVisibility should return current visibility state', () => {
      expect(windowManager.getVisibility()).toBe(true);
      
      windowManager.isVisible = false;
      expect(windowManager.getVisibility()).toBe(false);
    });

    test('getOpacity should return current opacity', () => {
      expect(windowManager.getOpacity()).toBe(0.9);
      
      windowManager.currentOpacity = 0.5;
      expect(windowManager.getOpacity()).toBe(0.5);
    });

    test('getWindow should return window instance', () => {
      expect(windowManager.getWindow()).toBeNull();
      
      windowManager.createDesktopWindow();
      expect(windowManager.getWindow()).toBe(mockWindow);
    });
  });

  describe('interaction control', () => {
    beforeEach(() => {
      windowManager.createDesktopWindow();
    });

    test('enableInteraction should make window focusable and focus it', () => {
      windowManager.enableInteraction();

      expect(mockWindow.setFocusable).toHaveBeenCalledWith(true);
      expect(mockWindow.focus).toHaveBeenCalled();
    });

    test('disableInteraction should make window non-focusable', () => {
      windowManager.disableInteraction();

      expect(mockWindow.setFocusable).toHaveBeenCalledWith(false);
    });

    test('should handle null window gracefully', () => {
      windowManager.mainWindow = null;
      
      expect(() => {
        windowManager.enableInteraction();
        windowManager.disableInteraction();
      }).not.toThrow();
    });
  });

  describe('window event handling', () => {
    test('should handle closed event', () => {
      windowManager.createDesktopWindow();
      
      // Get the closed event handler
      const closedHandler = mockWindow.on.mock.calls.find(call => call[0] === 'closed')[1];
      
      // Simulate closed event
      closedHandler();

      expect(windowManager.mainWindow).toBeNull();
      expect(windowManager.isVisible).toBe(false);
    });

    test('should handle show event', () => {
      windowManager.createDesktopWindow();
      windowManager.isVisible = false;
      
      // Get the show event handler
      const showHandler = mockWindow.on.mock.calls.find(call => call[0] === 'show')[1];
      
      // Simulate show event
      showHandler();

      expect(windowManager.isVisible).toBe(true);
    });

    test('should handle hide event', () => {
      windowManager.createDesktopWindow();
      windowManager.isVisible = true;
      
      // Get the hide event handler
      const hideHandler = mockWindow.on.mock.calls.find(call => call[0] === 'hide')[1];
      
      // Simulate hide event
      hideHandler();

      expect(windowManager.isVisible).toBe(false);
    });

    test('should handle focus event with timeout', (done) => {
      windowManager.createDesktopWindow();
      
      // Get the focus event handler
      const focusHandler = mockWindow.on.mock.calls.find(call => call[0] === 'focus')[1];
      
      // Simulate focus event
      focusHandler();

      // Check that disableInteraction is called after timeout
      setTimeout(() => {
        expect(mockWindow.setFocusable).toHaveBeenCalledWith(false);
        done();
      }, 150);
    });
  });

  describe('destroy', () => {
    test('should destroy window and clean up', () => {
      windowManager.createDesktopWindow();
      
      windowManager.destroy();

      expect(mockWindow.destroy).toHaveBeenCalled();
      expect(windowManager.mainWindow).toBeNull();
      expect(windowManager.isVisible).toBe(false);
    });

    test('should handle already destroyed window', () => {
      windowManager.createDesktopWindow();
      mockWindow.isDestroyed.mockReturnValue(true);
      
      expect(() => {
        windowManager.destroy();
      }).not.toThrow();
    });

    test('should handle null window', () => {
      expect(() => {
        windowManager.destroy();
      }).not.toThrow();
    });
  });
});