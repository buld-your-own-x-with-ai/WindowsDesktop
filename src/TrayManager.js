const { Tray, Menu, nativeImage, app } = require('electron');
const path = require('path');

/**
 * TrayManager handles system tray functionality
 * Provides show/hide toggle and quit functionality through context menu
 */
class TrayManager {
  constructor(windowManager) {
    this.tray = null;
    this.windowManager = windowManager;
    this.isVisible = true; // Track window visibility state
  }

  /**
   * Create system tray icon and setup context menu
   * @returns {Tray|null} The created tray instance or null if creation failed
   */
  createTray() {
    try {
      // Create a simple icon for the tray (16x16 transparent PNG with a small dot)
      const iconData = this.createTrayIcon();
      const icon = nativeImage.createFromBuffer(iconData);
      
      this.tray = new Tray(icon);
      this.tray.setToolTip('Desktop Widget - Calendar & Todo');
      
      // Build and set context menu
      this.buildContextMenu();
      
      // Handle tray events
      this.handleTrayEvents();
      
      return this.tray;
    } catch (error) {
      console.error('Failed to create system tray:', error);
      return null;
    }
  }

  /**
   * Build the context menu for the tray icon
   */
  buildContextMenu() {
    const contextMenu = Menu.buildFromTemplate([
      {
        label: this.isVisible ? 'Hide Widget' : 'Show Widget',
        click: () => this.toggleVisibility()
      },
      {
        type: 'separator'
      },
      {
        label: 'Quit',
        click: () => this.quitApplication()
      }
    ]);
    
    this.tray.setContextMenu(contextMenu);
  }

  /**
   * Handle tray-related events
   */
  handleTrayEvents() {
    // Handle double-click to toggle visibility (Windows/Linux)
    this.tray.on('double-click', () => {
      this.toggleVisibility();
    });

    // Handle click events (macOS typically uses right-click for menu)
    this.tray.on('click', () => {
      if (process.platform === 'darwin') {
        // On macOS, single click shows context menu
        this.tray.popUpContextMenu();
      } else {
        // On Windows/Linux, single click toggles visibility
        this.toggleVisibility();
      }
    });
  }

  /**
   * Toggle window visibility and update menu
   */
  toggleVisibility() {
    if (this.windowManager) {
      const newVisibility = this.windowManager.toggleVisibility();
      this.isVisible = newVisibility;
      
      // Update context menu to reflect new state
      this.buildContextMenu();
      
      return newVisibility;
    }
    return false;
  }

  /**
   * Quit the application completely
   */
  quitApplication() {
    // Destroy tray before quitting
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
    
    app.quit();
  }

  /**
   * Update the visibility state (called by external components)
   * @param {boolean} visible - The new visibility state
   */
  updateVisibilityState(visible) {
    this.isVisible = visible;
    this.buildContextMenu();
  }

  /**
   * Destroy the tray icon
   */
  destroy() {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }

  /**
   * Create a simple tray icon as a PNG buffer
   * @returns {Buffer} PNG image data for tray icon
   */
  createTrayIcon() {
    // Create a simple 16x16 PNG with a small circle
    // This is a minimal PNG file with a small dot in the center
    const pngData = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
      0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
      0x00, 0x00, 0x00, 0x10, 0x00, 0x00, 0x00, 0x10, // 16x16 dimensions
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0xF3, 0xFF, // RGBA, no compression
      0x61, 0x00, 0x00, 0x00, 0x4F, 0x49, 0x44, 0x41, // IDAT chunk start
      0x54, 0x38, 0x8D, 0x63, 0xF8, 0x0F, 0x00, 0x01, // Compressed image data
      0x01, 0x01, 0x00, 0x18, 0xDD, 0x8D, 0xB4, 0x1C, // (simple transparent with center dot)
      0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, // IEND chunk
      0xAE, 0x42, 0x60, 0x82
    ]);
    
    return pngData;
  }

  /**
   * Get the current tray instance
   * @returns {Tray|null} The tray instance
   */
  getTray() {
    return this.tray;
  }

  /**
   * Show the context menu programmatically
   */
  showContextMenu() {
    if (this.tray && !this.tray.isDestroyed()) {
      this.tray.popUpContextMenu();
    }
  }

  /**
   * Check if tray is created and available
   * @returns {boolean} True if tray is available
   */
  isAvailable() {
    return this.tray !== null && !this.tray.isDestroyed();
  }
}

module.exports = TrayManager;