/**
 * Performance monitoring for the main process
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = {
      startTime: Date.now(),
      memoryUsage: [],
      cpuUsage: [],
      windowCount: 0,
      ipcMessages: 0
    };
    
    this.monitoringInterval = null;
    this.isMonitoring = false;
  }

  /**
   * Start performance monitoring
   */
  start() {
    if (this.isMonitoring) return;

    this.isMonitoring = true;
    this.metrics.startTime = Date.now();

    // Monitor every 30 seconds
    this.monitoringInterval = setInterval(() => {
      this.collectMetrics();
    }, 30000);

    // Initial collection
    this.collectMetrics();

    console.log('Performance monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stop() {
    if (!this.isMonitoring) return;

    this.isMonitoring = false;
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    console.log('Performance monitoring stopped');
  }

  /**
   * Collect current performance metrics
   */
  collectMetrics() {
    const now = Date.now();
    const uptime = now - this.metrics.startTime;

    // Memory usage
    const memUsage = process.memoryUsage();
    this.metrics.memoryUsage.push({
      timestamp: now,
      uptime,
      rss: memUsage.rss,
      heapUsed: memUsage.heapUsed,
      heapTotal: memUsage.heapTotal,
      external: memUsage.external
    });

    // CPU usage
    const cpuUsage = process.cpuUsage();
    this.metrics.cpuUsage.push({
      timestamp: now,
      uptime,
      user: cpuUsage.user,
      system: cpuUsage.system
    });

    // Keep only last 100 entries to prevent memory bloat
    if (this.metrics.memoryUsage.length > 100) {
      this.metrics.memoryUsage = this.metrics.memoryUsage.slice(-100);
    }
    if (this.metrics.cpuUsage.length > 100) {
      this.metrics.cpuUsage = this.metrics.cpuUsage.slice(-100);
    }

    // Log warnings for high usage
    this.checkThresholds(memUsage, cpuUsage);
  }

  /**
   * Check performance thresholds and log warnings
   */
  checkThresholds(memUsage, cpuUsage) {
    // Memory threshold: 256MB
    const memoryMB = memUsage.heapUsed / 1024 / 1024;
    if (memoryMB > 256) {
      console.warn(`High memory usage: ${memoryMB.toFixed(2)}MB`);
    }

    // Heap usage threshold: 90% (increased to reduce spam)
    const heapUsagePercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;
    if (heapUsagePercent > 90) {
      console.warn(`High heap usage: ${heapUsagePercent.toFixed(2)}%`);
    }
  }

  /**
   * Increment IPC message counter
   */
  incrementIpcMessages() {
    this.metrics.ipcMessages++;
  }

  /**
   * Update window count
   */
  updateWindowCount(count) {
    this.metrics.windowCount = count;
  }

  /**
   * Get current performance summary
   */
  getSummary() {
    const now = Date.now();
    const uptime = now - this.metrics.startTime;
    const currentMemory = process.memoryUsage();

    return {
      uptime: {
        ms: uptime,
        formatted: this.formatUptime(uptime)
      },
      memory: {
        current: {
          rss: Math.round(currentMemory.rss / 1024 / 1024),
          heapUsed: Math.round(currentMemory.heapUsed / 1024 / 1024),
          heapTotal: Math.round(currentMemory.heapTotal / 1024 / 1024),
          external: Math.round(currentMemory.external / 1024 / 1024)
        },
        peak: this.getPeakMemoryUsage()
      },
      windows: this.metrics.windowCount,
      ipcMessages: this.metrics.ipcMessages,
      averageCpuUsage: this.getAverageCpuUsage()
    };
  }

  /**
   * Get peak memory usage
   */
  getPeakMemoryUsage() {
    if (this.metrics.memoryUsage.length === 0) return null;

    const peak = this.metrics.memoryUsage.reduce((max, current) => {
      return current.heapUsed > max.heapUsed ? current : max;
    });

    return {
      heapUsed: Math.round(peak.heapUsed / 1024 / 1024),
      timestamp: new Date(peak.timestamp).toISOString()
    };
  }

  /**
   * Get average CPU usage
   */
  getAverageCpuUsage() {
    if (this.metrics.cpuUsage.length === 0) return null;

    const total = this.metrics.cpuUsage.reduce((sum, current) => {
      return {
        user: sum.user + current.user,
        system: sum.system + current.system
      };
    }, { user: 0, system: 0 });

    return {
      user: Math.round(total.user / this.metrics.cpuUsage.length),
      system: Math.round(total.system / this.metrics.cpuUsage.length)
    };
  }

  /**
   * Format uptime in human readable format
   */
  formatUptime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ${hours % 24}h ${minutes % 60}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Export metrics for analysis
   */
  exportMetrics() {
    return {
      summary: this.getSummary(),
      detailed: {
        memoryUsage: this.metrics.memoryUsage,
        cpuUsage: this.metrics.cpuUsage
      }
    };
  }

  /**
   * Log performance summary
   */
  logSummary() {
    const summary = this.getSummary();
    console.log('Performance Summary:', JSON.stringify(summary, null, 2));
  }

  /**
   * Cleanup on destroy
   */
  destroy() {
    this.stop();
    this.metrics = null;
  }
}

module.exports = PerformanceMonitor;