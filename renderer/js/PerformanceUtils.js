/**
 * PerformanceUtils - 性能优化工具类
 * 提供防抖、节流、动画优化等功能
 */
class PerformanceUtils {
    constructor() {
        this.debounceTimers = new Map();
        this.throttleTimers = new Map();
        this.animationFrames = new Map();
        this.performanceMetrics = {
            interactions: [],
            responseTime: [],
            animationFrames: 0
        };
    }

    /**
     * 防抖函数 - 确保函数在指定时间内只执行一次
     * @param {Function} func - 要防抖的函数
     * @param {number} delay - 延迟时间（毫秒）
     * @param {string} key - 唯一标识符
     * @returns {Function} 防抖后的函数
     */
    debounce(func, delay = 300, key = 'default') {
        return (...args) => {
            const existingTimer = this.debounceTimers.get(key);
            if (existingTimer) {
                clearTimeout(existingTimer);
            }

            const timer = setTimeout(() => {
                func.apply(this, args);
                this.debounceTimers.delete(key);
            }, delay);

            this.debounceTimers.set(key, timer);
        };
    }

    /**
     * 节流函数 - 确保函数在指定时间间隔内最多执行一次
     * @param {Function} func - 要节流的函数
     * @param {number} interval - 时间间隔（毫秒）
     * @param {string} key - 唯一标识符
     * @returns {Function} 节流后的函数
     */
    throttle(func, interval = 100, key = 'default') {
        return (...args) => {
            if (this.throttleTimers.has(key)) {
                return;
            }

            func.apply(this, args);
            
            const timer = setTimeout(() => {
                this.throttleTimers.delete(key);
            }, interval);

            this.throttleTimers.set(key, timer);
        };
    }

    /**
     * 优化的 requestAnimationFrame 包装器
     * @param {Function} callback - 动画回调函数
     * @param {string} key - 唯一标识符
     */
    requestAnimationFrame(callback, key = 'default') {
        // 取消之前的动画帧
        const existingFrame = this.animationFrames.get(key);
        if (existingFrame) {
            cancelAnimationFrame(existingFrame);
        }

        const frameId = requestAnimationFrame(() => {
            this.performanceMetrics.animationFrames++;
            callback();
            this.animationFrames.delete(key);
        });

        this.animationFrames.set(key, frameId);
    }

    /**
     * 测量交互响应时间
     * @param {string} interactionType - 交互类型
     * @param {Function} callback - 要执行的函数
     * @returns {Promise} 执行结果
     */
    async measureInteraction(interactionType, callback) {
        const startTime = performance.now();
        
        try {
            const result = await callback();
            const endTime = performance.now();
            const responseTime = endTime - startTime;
            
            // 记录性能指标
            this.performanceMetrics.interactions.push({
                type: interactionType,
                responseTime,
                timestamp: Date.now()
            });

            this.performanceMetrics.responseTime.push(responseTime);

            // 如果响应时间超过200ms，发出警告
            if (responseTime > 200) {
                console.warn(`Slow interaction detected: ${interactionType} took ${responseTime.toFixed(2)}ms`);
            }

            return result;
        } catch (error) {
            const endTime = performance.now();
            const responseTime = endTime - startTime;
            
            this.performanceMetrics.interactions.push({
                type: interactionType,
                responseTime,
                timestamp: Date.now(),
                error: error.message
            });

            throw error;
        }
    }

    /**
     * 批量DOM更新优化
     * @param {Function} updateFunction - DOM更新函数
     */
    batchDOMUpdates(updateFunction) {
        this.requestAnimationFrame(() => {
            // 使用 DocumentFragment 来批量更新DOM
            updateFunction();
        }, 'dom-batch-update');
    }

    /**
     * 虚拟滚动优化（用于大量列表项）
     * @param {Array} items - 所有项目
     * @param {number} containerHeight - 容器高度
     * @param {number} itemHeight - 单个项目高度
     * @param {number} scrollTop - 滚动位置
     * @returns {Object} 可见项目信息
     */
    calculateVisibleItems(items, containerHeight, itemHeight, scrollTop) {
        const startIndex = Math.floor(scrollTop / itemHeight);
        const endIndex = Math.min(
            startIndex + Math.ceil(containerHeight / itemHeight) + 1,
            items.length
        );

        return {
            startIndex: Math.max(0, startIndex),
            endIndex,
            visibleItems: items.slice(Math.max(0, startIndex), endIndex),
            totalHeight: items.length * itemHeight,
            offsetY: Math.max(0, startIndex) * itemHeight
        };
    }

    /**
     * 添加交互反馈动画
     * @param {HTMLElement} element - 目标元素
     * @param {string} feedbackType - 反馈类型 ('success', 'error', 'loading')
     * @param {number} duration - 动画持续时间
     */
    addInteractionFeedback(element, feedbackType = 'success', duration = 400) {
        if (!element) return;

        // 移除之前的反馈类
        element.classList.remove('success', 'error', 'loading');
        
        // 添加新的反馈类
        element.classList.add(feedbackType);

        // 自动移除反馈类
        setTimeout(() => {
            element.classList.remove(feedbackType);
        }, duration);
    }

    /**
     * 优化的事件监听器添加
     * @param {HTMLElement} element - 目标元素
     * @param {string} eventType - 事件类型
     * @param {Function} handler - 事件处理器
     * @param {Object} options - 选项
     */
    addOptimizedEventListener(element, eventType, handler, options = {}) {
        const optimizedHandler = this.throttle(handler, options.throttle || 100, `${eventType}-${element.id || 'anonymous'}`);
        
        element.addEventListener(eventType, optimizedHandler, {
            passive: options.passive !== false,
            capture: options.capture || false
        });

        return () => element.removeEventListener(eventType, optimizedHandler);
    }

    /**
     * 预加载关键资源
     * @param {Array} resources - 资源URL数组
     */
    preloadResources(resources) {
        resources.forEach(resource => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.href = resource.url;
            link.as = resource.type || 'fetch';
            document.head.appendChild(link);
        });
    }

    /**
     * 获取性能报告
     * @returns {Object} 性能指标报告
     */
    getPerformanceReport() {
        const responseTime = this.performanceMetrics.responseTime;
        const avgResponseTime = responseTime.length > 0 
            ? responseTime.reduce((a, b) => a + b, 0) / responseTime.length 
            : 0;

        const slowInteractions = this.performanceMetrics.interactions.filter(
            interaction => interaction.responseTime > 200
        );

        return {
            totalInteractions: this.performanceMetrics.interactions.length,
            averageResponseTime: Math.round(avgResponseTime * 100) / 100,
            slowInteractions: slowInteractions.length,
            animationFrames: this.performanceMetrics.animationFrames,
            recentInteractions: this.performanceMetrics.interactions.slice(-10),
            performanceGrade: this.calculatePerformanceGrade(avgResponseTime, slowInteractions.length)
        };
    }

    /**
     * 计算性能等级
     * @param {number} avgResponseTime - 平均响应时间
     * @param {number} slowInteractionCount - 慢交互数量
     * @returns {string} 性能等级
     */
    calculatePerformanceGrade(avgResponseTime, slowInteractionCount) {
        if (avgResponseTime < 50 && slowInteractionCount === 0) return 'A+';
        if (avgResponseTime < 100 && slowInteractionCount < 2) return 'A';
        if (avgResponseTime < 150 && slowInteractionCount < 5) return 'B';
        if (avgResponseTime < 200 && slowInteractionCount < 10) return 'C';
        return 'D';
    }

    /**
     * 清理资源
     */
    cleanup() {
        // 清理所有定时器
        this.debounceTimers.forEach(timer => clearTimeout(timer));
        this.throttleTimers.forEach(timer => clearTimeout(timer));
        this.animationFrames.forEach(frameId => cancelAnimationFrame(frameId));

        // 清空映射
        this.debounceTimers.clear();
        this.throttleTimers.clear();
        this.animationFrames.clear();

        // 重置性能指标
        this.performanceMetrics = {
            interactions: [],
            responseTime: [],
            animationFrames: 0
        };
    }
}

// 创建全局实例
const performanceUtils = new PerformanceUtils();

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PerformanceUtils;
}