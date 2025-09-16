const { BrowserWindow } = require('electron');
const path = require('path');

/**
 * WindowManager handles the creation and management of the desktop background window
 * Implements transparent desktop background functionality with proper window level settings
 */
class WindowManager {
  constructor() {
    this.mainWindow = null;
    this.isVisible = true;
    this.defaultOpacity = 0.9;
    this.currentOpacity = this.defaultOpacity;
  }

  /**
   * Creates the main desktop background window
   * @param {Object} options - Window configuration options
   * @returns {BrowserWindow} The created window instance
   */
  createDesktopWindow(options = {}) {
    const defaultOptions = {
      width: 800,
      height: 600,
      transparent: true,
      frame: false,
      alwaysOnTop: false,
      skipTaskbar: true,
      resizable: false,
      focusable: true, // Initially focusable for setup, will be changed later
      show: false, // Don't show until ready
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        enableRemoteModule: false,
        preload: path.join(__dirname, '..', 'renderer', 'preload.js')
      }
    };

    const windowOptions = { ...defaultOptions, ...options };

    this.mainWindow = new BrowserWindow(windowOptions);

    // Set up window event handlers
    this.handleWindowEvents();

    // Load the renderer HTML
    this.mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

    // Set desktop level after window is ready
    this.mainWindow.once('ready-to-show', () => {
      this.setDesktopLevel();
      this.setTransparency(this.currentOpacity);
      this.mainWindow.show();
    });

    return this.mainWindow;
  }

  /**
   * Sets the window to desktop background level (platform-specific implementation)
   */
  setDesktopLevel() {
    if (!this.mainWindow) {
      throw new Error('Window not created. Call createDesktopWindow() first.');
    }

    try {
      if (process.platform === 'win32') {
        // Windows: Set window to desktop level
        this.mainWindow.setAlwaysOnTop(false);
        // Use Windows-specific API to set as desktop background
        if (this.mainWindow.setSkipTaskbar) {
          this.mainWindow.setSkipTaskbar(true);
        }
        // Set window type to desktop for Windows (if available)
        try {
          if (this.mainWindow.setType) {
            this.mainWindow.setType('desktop');
          }
        } catch (error) {
          console.warn('setType not available in this Electron version:', error.message);
        }
      } else if (process.platform === 'darwin') {
        // macOS: Set window level to desktop
        this.mainWindow.setVisibleOnAllWorkspaces(true);
        this.mainWindow.setAlwaysOnTop(false);
        // Set window level to desktop level (below normal windows)
        // Note: setWindowLevel might not be available in all Electron versions
        try {
          this.mainWindow.setWindowLevel('desktop');
        } catch (levelError) {
          console.warn('setWindowLevel not available, using alternative approach');
          // Alternative: set window to be below normal level
          this.mainWindow.setAlwaysOnTop(false);
        }
      } else {
        // Linux: Platform-specific desktop level setting
        this.mainWindow.setAlwaysOnTop(false);
        this.mainWindow.setSkipTaskbar(true);
        // Set window type for Linux desktop environments
        this.mainWindow.setType('desktop');
      }

      // Make window non-focusable after setup to allow desktop interaction
      this.mainWindow.setFocusable(false);
    } catch (error) {
      console.error('Failed to set desktop level:', error);
      // Fallback: just set as non-top-most window
      this.mainWindow.setAlwaysOnTop(false);
    }
  }

  /**
   * Controls window transparency
   * @param {number} opacity - Opacity value between 0 and 1
   */
  setTransparency(opacity) {
    if (!this.mainWindow) {
      throw new Error('Window not created. Call createDesktopWindow() first.');
    }

    if (opacity < 0 || opacity > 1) {
      throw new Error('Opacity must be between 0 and 1');
    }

    this.currentOpacity = opacity;
    this.mainWindow.setOpacity(opacity);
  }

  /**
   * Toggles window visibility
   * @returns {boolean} Current visibility state
   */
  toggleVisibility() {
    if (!this.mainWindow) {
      throw new Error('Window not created. Call createDesktopWindow() first.');
    }

    if (this.isVisible) {
      this.mainWindow.hide();
      this.isVisible = false;
    } else {
      this.mainWindow.show();
      this.isVisible = true;
    }

    return this.isVisible;
  }

  /**
   * Shows the window
   */
  show() {
    if (!this.mainWindow) {
      throw new Error('Window not created. Call createDesktopWindow() first.');
    }

    this.mainWindow.show();
    this.isVisible = true;
  }

  /**
   * Hides the window
   */
  hide() {
    if (!this.mainWindow) {
      throw new Error('Window not created. Call createDesktopWindow() first.');
    }

    this.mainWindow.hide();
    this.isVisible = false;
  }

  /**
   * Gets current window visibility state
   * @returns {boolean} True if window is visible
   */
  getVisibility() {
    return this.isVisible;
  }

  /**
   * Gets current window opacity
   * @returns {number} Current opacity value
   */
  getOpacity() {
    return this.currentOpacity;
  }

  /**
   * Gets the main window instance
   * @returns {BrowserWindow|null} The main window instance
   */
  getWindow() {
    return this.mainWindow;
  }

  /**
   * Temporarily makes window focusable for interaction
   */
  enableInteraction() {
    if (this.mainWindow) {
      this.mainWindow.setFocusable(true);
      this.mainWindow.focus();
    }
  }

  /**
   * Disables window focus to allow desktop interaction
   */
  disableInteraction() {
    if (this.mainWindow) {
      this.mainWindow.setFocusable(false);
    }
  }

  /**
   * Handles window events
   * @private
   */
  handleWindowEvents() {
    if (!this.mainWindow) return;

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
      this.isVisible = false;
    });

    this.mainWindow.on('show', () => {
      this.isVisible = true;
    });

    this.mainWindow.on('hide', () => {
      this.isVisible = false;
    });

    // Handle window focus events for interaction control
    this.mainWindow.on('focus', () => {
      // Temporarily allow interaction when focused
      setTimeout(() => {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.disableInteraction();
        }
      }, 100);
    });
  }

  /**
   * Destroys the window and cleans up resources
   */
  destroy() {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.destroy();
    }
    this.mainWindow = null;
    this.isVisible = false;
  }
}

module.exports = WindowManager;