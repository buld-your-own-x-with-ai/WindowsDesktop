const TrayManager = require('../src/TrayManager');
const { Tray, Menu, app } = require('electron');

// Mock Electron modules
jest.mock('electron', () => ({
  Tray: jest.fn(),
  Menu: {
    buildFromTemplate: jest.fn()
  },
  nativeImage: {
    createFromBuffer: jest.fn()
  },
  app: {
    quit: jest.fn()
  }
}));

describe('TrayManager', () => {
  let trayManager;
  let mockWindowManager;
  let mockTray;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Mock WindowManager
    mockWindowManager = {
      toggleVisibility: jest.fn()
    };

    // Mock Tray instance
    mockTray = {
      setToolTip: jest.fn(),
      setContextMenu: jest.fn(),
      on: jest.fn(),
      popUpContextMenu: jest.fn(),
      destroy: jest.fn(),
      isDestroyed: jest.fn().mockReturnValue(false)
    };

    // Mock Tray constructor
    Tray.mockImplementation(() => mockTray);

    // Mock Menu.buildFromTemplate
    Menu.buildFromTemplate.mockReturnValue({});

    // Create TrayManager instance
    trayManager = new TrayManager(mockWindowManager);
  });

  afterEach(() => {
    if (trayManager) {
      trayManager.destroy();
    }
  });

  describe('constructor', () => {
    it('should initialize with correct default values', () => {
      expect(trayManager.tray).toBeNull();
      expect(trayManager.windowManager).toBe(mockWindowManager);
      expect(trayManager.isVisible).toBe(true);
    });
  });

  describe('createTray', () => {
    it('should create tray successfully', () => {
      const result = trayManager.createTray();

      expect(Tray).toHaveBeenCalledTimes(1);
      expect(mockTray.setToolTip).toHaveBeenCalledWith('Desktop Widget - Calendar & Todo');
      expect(mockTray.setContextMenu).toHaveBeenCalledTimes(1);
      expect(result).toBe(mockTray);
      expect(trayManager.tray).toBe(mockTray);
    });

    it('should handle tray creation failure', () => {
      // Mock Tray constructor to throw error
      Tray.mockImplementation(() => {
        throw new Error('Tray creation failed');
      });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = trayManager.createTray();

      expect(consoleSpy).toHaveBeenCalledWith('Failed to create system tray:', expect.any(Error));
      expect(result).toBeNull();
      expect(trayManager.tray).toBeNull();

      consoleSpy.mockRestore();
    });

    it('should setup tray event handlers', () => {
      trayManager.createTray();

      expect(mockTray.on).toHaveBeenCalledWith('double-click', expect.any(Function));
      expect(mockTray.on).toHaveBeenCalledWith('click', expect.any(Function));
    });
  });

  describe('buildContextMenu', () => {
    beforeEach(() => {
      trayManager.createTray();
    });

    it('should build context menu with correct items when visible', () => {
      trayManager.isVisible = true;
      trayManager.buildContextMenu();

      expect(Menu.buildFromTemplate).toHaveBeenCalledWith([
        {
          label: 'Hide Widget',
          click: expect.any(Function)
        },
        {
          type: 'separator'
        },
        {
          label: 'Quit',
          click: expect.any(Function)
        }
      ]);
    });

    it('should build context menu with correct items when hidden', () => {
      trayManager.isVisible = false;
      trayManager.buildContextMenu();

      expect(Menu.buildFromTemplate).toHaveBeenCalledWith([
        {
          label: 'Show Widget',
          click: expect.any(Function)
        },
        {
          type: 'separator'
        },
        {
          label: 'Quit',
          click: expect.any(Function)
        }
      ]);
    });
  });

  describe('toggleVisibility', () => {
    beforeEach(() => {
      trayManager.createTray();
    });

    it('should toggle visibility and update menu', () => {
      mockWindowManager.toggleVisibility.mockReturnValue(false);

      const result = trayManager.toggleVisibility();

      expect(mockWindowManager.toggleVisibility).toHaveBeenCalledTimes(1);
      expect(trayManager.isVisible).toBe(false);
      expect(result).toBe(false);
      expect(Menu.buildFromTemplate).toHaveBeenCalledTimes(2); // Once in createTray, once in toggleVisibility
    });

    it('should return false when windowManager is null', () => {
      trayManager.windowManager = null;

      const result = trayManager.toggleVisibility();

      expect(result).toBe(false);
      expect(mockWindowManager.toggleVisibility).not.toHaveBeenCalled();
    });
  });

  describe('quitApplication', () => {
    beforeEach(() => {
      trayManager.createTray();
    });

    it('should destroy tray and quit app', () => {
      trayManager.quitApplication();

      expect(mockTray.destroy).toHaveBeenCalledTimes(1);
      expect(app.quit).toHaveBeenCalledTimes(1);
      expect(trayManager.tray).toBeNull();
    });
  });

  describe('updateVisibilityState', () => {
    beforeEach(() => {
      trayManager.createTray();
    });

    it('should update visibility state and rebuild menu', () => {
      trayManager.updateVisibilityState(false);

      expect(trayManager.isVisible).toBe(false);
      expect(Menu.buildFromTemplate).toHaveBeenCalledTimes(2); // Once in createTray, once in updateVisibilityState
    });
  });

  describe('destroy', () => {
    it('should destroy tray when it exists', () => {
      trayManager.createTray();
      trayManager.destroy();

      expect(mockTray.destroy).toHaveBeenCalledTimes(1);
      expect(trayManager.tray).toBeNull();
    });

    it('should handle destroy when tray is null', () => {
      expect(() => trayManager.destroy()).not.toThrow();
    });
  });

  describe('getTray', () => {
    it('should return null when tray not created', () => {
      expect(trayManager.getTray()).toBeNull();
    });

    it('should return tray instance when created', () => {
      trayManager.createTray();
      expect(trayManager.getTray()).toBe(mockTray);
    });
  });

  describe('isAvailable', () => {
    it('should return false when tray is null', () => {
      expect(trayManager.isAvailable()).toBe(false);
    });

    it('should return false when tray is destroyed', () => {
      trayManager.createTray();
      mockTray.isDestroyed.mockReturnValue(true);
      
      expect(trayManager.isAvailable()).toBe(false);
    });

    it('should return true when tray is available', () => {
      trayManager.createTray();
      mockTray.isDestroyed.mockReturnValue(false);
      
      expect(trayManager.isAvailable()).toBe(true);
    });
  });

  describe('handleTrayEvents', () => {
    beforeEach(() => {
      trayManager.createTray();
    });

    it('should handle double-click event', () => {
      const toggleSpy = jest.spyOn(trayManager, 'toggleVisibility');
      
      // Get the double-click handler
      const doubleClickHandler = mockTray.on.mock.calls.find(call => call[0] === 'double-click')[1];
      doubleClickHandler();

      expect(toggleSpy).toHaveBeenCalledTimes(1);
    });

    it('should handle click event on macOS', () => {
      const originalPlatform = process.platform;
      Object.defineProperty(process, 'platform', { value: 'darwin' });

      // Re-create tray to apply platform-specific behavior
      trayManager.destroy();
      trayManager.createTray();

      // Get the click handler
      const clickHandler = mockTray.on.mock.calls.find(call => call[0] === 'click')[1];
      clickHandler();

      expect(mockTray.popUpContextMenu).toHaveBeenCalledTimes(1);

      // Restore original platform
      Object.defineProperty(process, 'platform', { value: originalPlatform });
    });

    it('should handle click event on Windows/Linux', () => {
      const originalPlatform = process.platform;
      Object.defineProperty(process, 'platform', { value: 'win32' });

      const toggleSpy = jest.spyOn(trayManager, 'toggleVisibility');

      // Re-create tray to apply platform-specific behavior
      trayManager.destroy();
      trayManager.createTray();

      // Get the click handler
      const clickHandler = mockTray.on.mock.calls.find(call => call[0] === 'click')[1];
      clickHandler();

      expect(toggleSpy).toHaveBeenCalledTimes(1);

      // Restore original platform
      Object.defineProperty(process, 'platform', { value: originalPlatform });
    });
  });

  describe('createTrayIcon', () => {
    it('should create a valid PNG buffer', () => {
      const iconData = trayManager.createTrayIcon();
      
      expect(Buffer.isBuffer(iconData)).toBe(true);
      expect(iconData.length).toBeGreaterThan(0);
      // Check PNG signature
      expect(iconData.slice(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
    });
  });
});