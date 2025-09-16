/**
 * Performance optimization utilities for the renderer process
 */

class PerformanceOptimizer {
  constructor() {
    this.rafId = null;
    this.resizeTimeout = null;
    this.scrollTimeout = null;
    this.initialized = false;
  }

  /**
   * Initialize performance optimizations
   */
  init() {
    if (this.initialized) return;

    this.setupRequestAnimationFrame();
    this.setupResizeOptimization();
    this.setupScrollOptimization();
    this.setupMemoryOptimization();
    this.setupDOMOptimization();

    this.initialized = true;
    console.log('Performance optimizations initialized');
  }

  /**
   * Setup optimized animation frame handling
   */
  setupRequestAnimationFrame() {
    // Create a centralized RAF scheduler
    window.optimizedRAF = (callback) => {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
      }
      this.rafId = requestAnimationFrame(callback);
    };
  }

  /**
   * Setup optimized resize handling
   */
  setupResizeOptimization() {
    let resizeCallbacks = [];

    window.addEventListener('resize', () => {
      clearTimeout(this.resizeTimeout);
      this.resizeTimeout = setTimeout(() => {
        resizeCallbacks.forEach(callback => {
          try {
            callback();
          } catch (error) {
            console.error('Resize callback error:', error);
          }
        });
      }, 100);
    });

    // Provide a way to register resize callbacks
    window.onOptimizedResize = (callback) => {
      resizeCallbacks.push(callback);
      return () => {
        const index = resizeCallbacks.indexOf(callback);
        if (index > -1) {
          resizeCallbacks.splice(index, 1);
        }
      };
    };
  }

  /**
   * Setup optimized scroll handling
   */
  setupScrollOptimization() {
    let scrollCallbacks = [];

    // Use passive listeners for better performance
    document.addEventListener('scroll', () => {
      clearTimeout(this.scrollTimeout);
      this.scrollTimeout = setTimeout(() => {
        scrollCallbacks.forEach(callback => {
          try {
            callback();
          } catch (error) {
            console.error('Scroll callback error:', error);
          }
        });
      }, 16); // ~60fps
    }, { passive: true });

    // Provide a way to register scroll callbacks
    window.onOptimizedScroll = (callback) => {
      scrollCallbacks.push(callback);
      return () => {
        const index = scrollCallbacks.indexOf(callback);
        if (index > -1) {
          scrollCallbacks.splice(index, 1);
        }
      };
    };
  }

  /**
   * Setup memory optimization
   */
  setupMemoryOptimization() {
    // Clean up event listeners and timers periodically
    setInterval(() => {
      this.cleanupMemory();
    }, 300000); // Every 5 minutes

    // Clean up on visibility change
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.cleanupMemory();
      }
    });
  }

  /**
   * Setup DOM optimization
   */
  setupDOMOptimization() {
    // Use document fragments for batch DOM operations
    window.createOptimizedFragment = () => {
      return document.createDocumentFragment();
    };

    // Debounced DOM updates
    let domUpdateQueue = [];
    let domUpdateScheduled = false;

    window.scheduleOptimizedDOMUpdate = (updateFn) => {
      domUpdateQueue.push(updateFn);
      
      if (!domUpdateScheduled) {
        domUpdateScheduled = true;
        requestAnimationFrame(() => {
          const updates = [...domUpdateQueue];
          domUpdateQueue.length = 0;
          domUpdateScheduled = false;

          updates.forEach(updateFn => {
            try {
              updateFn();
            } catch (error) {
              console.error('DOM update error:', error);
            }
          });
        });
      }
    };
  }

  /**
   * Clean up memory and resources
   */
  cleanupMemory() {
    // Force garbage collection if available (dev mode)
    if (window.gc && typeof window.gc === 'function') {
      try {
        window.gc();
      } catch (error) {
        // Ignore errors in production
      }
    }

    // Clear any cached data that's no longer needed
    this.clearUnusedCaches();
  }

  /**
   * Clear unused caches
   */
  clearUnusedCaches() {
    // Clear any application-specific caches
    if (window.todoCache) {
      const now = Date.now();
      Object.keys(window.todoCache).forEach(key => {
        if (window.todoCache[key].timestamp < now - 600000) { // 10 minutes
          delete window.todoCache[key];
        }
      });
    }
  }

  /**
   * Get performance metrics
   */
  getMetrics() {
    const performance = window.performance;
    if (!performance) return null;

    return {
      memory: performance.memory ? {
        used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
        total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
        limit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024)
      } : null,
      timing: {
        domContentLoaded: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart,
        loadComplete: performance.timing.loadEventEnd - performance.timing.navigationStart
      },
      navigation: performance.navigation ? {
        type: performance.navigation.type,
        redirectCount: performance.navigation.redirectCount
      } : null
    };
  }

  /**
   * Log performance metrics
   */
  logMetrics() {
    const metrics = this.getMetrics();
    if (metrics) {
      console.log('Performance Metrics:', metrics);
    }
  }

  /**
   * Cleanup on destroy
   */
  destroy() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
    }
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    if (this.scrollTimeout) {
      clearTimeout(this.scrollTimeout);
    }
    this.initialized = false;
  }
}

// Create global instance
window.performanceOptimizer = new PerformanceOptimizer();

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.performanceOptimizer.init();
  });
} else {
  window.performanceOptimizer.init();
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PerformanceOptimizer;
}