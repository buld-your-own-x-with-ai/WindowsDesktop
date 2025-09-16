/**
 * ErrorHandler - 错误处理和用户通知系统
 * 提供统一的错误处理、用户友好的错误提示和操作确认功能
 */
class ErrorHandler {
    constructor() {
        this.errorHistory = [];
        this.notificationQueue = [];
        this.isShowingNotification = false;
        this.maxErrorHistory = 50;
        this.notificationContainer = null;
        this.init();
    }

    /**
     * 初始化错误处理系统
     */
    init() {
        this.createNotificationContainer();
        this.setupGlobalErrorHandlers();
        this.setupUnhandledRejectionHandler();
    }

    /**
     * 创建通知容器
     */
    createNotificationContainer() {
        if (document.getElementById('notification-container')) {
            this.notificationContainer = document.getElementById('notification-container');
            return;
        }

        this.notificationContainer = document.createElement('div');
        this.notificationContainer.id = 'notification-container';
        this.notificationContainer.className = 'notification-container';
        this.notificationContainer.innerHTML = `
            <style>
                .notification-container {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 10000;
                    pointer-events: none;
                }
                
                .notification {
                    background: rgba(255, 255, 255, 0.95);
                    backdrop-filter: blur(20px);
                    border-radius: 12px;
                    padding: 16px 20px;
                    margin-bottom: 12px;
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
                    border: 1px solid rgba(255, 255, 255, 0.3);
                    min-width: 300px;
                    max-width: 400px;
                    pointer-events: auto;
                    transform: translateX(100%);
                    opacity: 0;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    position: relative;
                    overflow: hidden;
                }
                
                .notification.show {
                    transform: translateX(0);
                    opacity: 1;
                }
                
                .notification.hide {
                    transform: translateX(100%);
                    opacity: 0;
                }
                
                .notification::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 4px;
                    height: 100%;
                    background: var(--notification-color, #3498db);
                }
                
                .notification.success::before {
                    background: #2ecc71;
                }
                
                .notification.error::before {
                    background: #e74c3c;
                }
                
                .notification.warning::before {
                    background: #f39c12;
                }
                
                .notification.info::before {
                    background: #3498db;
                }
                
                .notification-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 8px;
                }
                
                .notification-title {
                    font-size: 14px;
                    font-weight: 600;
                    color: #2c3e50;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                
                .notification-icon {
                    font-size: 16px;
                }
                
                .notification-close {
                    background: none;
                    border: none;
                    font-size: 18px;
                    color: #7f8c8d;
                    cursor: pointer;
                    padding: 0;
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 4px;
                    transition: all 0.2s ease;
                }
                
                .notification-close:hover {
                    background: rgba(0, 0, 0, 0.1);
                    color: #2c3e50;
                }
                
                .notification-message {
                    font-size: 13px;
                    color: #34495e;
                    line-height: 1.4;
                    margin-bottom: 12px;
                }
                
                .notification-actions {
                    display: flex;
                    gap: 8px;
                    justify-content: flex-end;
                }
                
                .notification-btn {
                    padding: 6px 12px;
                    border: 1px solid rgba(0, 0, 0, 0.1);
                    border-radius: 6px;
                    background: rgba(255, 255, 255, 0.8);
                    color: #2c3e50;
                    font-size: 12px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }
                
                .notification-btn:hover {
                    background: rgba(255, 255, 255, 1);
                    transform: translateY(-1px);
                }
                
                .notification-btn.primary {
                    background: #3498db;
                    color: white;
                    border-color: #3498db;
                }
                
                .notification-btn.primary:hover {
                    background: #2980b9;
                    border-color: #2980b9;
                }
                
                .notification-btn.danger {
                    background: #e74c3c;
                    color: white;
                    border-color: #e74c3c;
                }
                
                .notification-btn.danger:hover {
                    background: #c0392b;
                    border-color: #c0392b;
                }
                
                .notification-progress {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    height: 2px;
                    background: var(--notification-color, #3498db);
                    transition: width linear;
                }
                
                @media (max-width: 480px) {
                    .notification-container {
                        top: 10px;
                        right: 10px;
                        left: 10px;
                    }
                    
                    .notification {
                        min-width: auto;
                        max-width: none;
                        margin-bottom: 8px;
                    }
                }
            </style>
        `;
        
        document.body.appendChild(this.notificationContainer);
    }

    /**
     * 设置全局错误处理器
     */
    setupGlobalErrorHandlers() {
        window.addEventListener('error', (event) => {
            this.handleError({
                type: 'javascript',
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                error: event.error,
                stack: event.error?.stack
            });
        });
    }

    /**
     * 设置未处理的Promise拒绝处理器
     */
    setupUnhandledRejectionHandler() {
        window.addEventListener('unhandledrejection', (event) => {
            this.handleError({
                type: 'promise',
                message: event.reason?.message || 'Unhandled promise rejection',
                error: event.reason,
                stack: event.reason?.stack
            });
        });
    }

    /**
     * 处理错误
     * @param {Object} errorInfo - 错误信息
     */
    handleError(errorInfo) {
        const error = {
            id: this.generateId(),
            timestamp: new Date(),
            type: errorInfo.type || 'unknown',
            message: errorInfo.message || 'Unknown error',
            stack: errorInfo.stack,
            filename: errorInfo.filename,
            lineno: errorInfo.lineno,
            colno: errorInfo.colno,
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        // 添加到错误历史
        this.addToErrorHistory(error);

        // 显示用户友好的错误提示
        this.showUserFriendlyError(error);

        // 记录到控制台（开发模式）
        if (this.isDevelopmentMode()) {
            console.error('Error handled by ErrorHandler:', error);
        }

        // 可以在这里添加错误上报逻辑
        this.reportError(error);
    }

    /**
     * 显示用户友好的错误提示
     * @param {Object} error - 错误对象
     */
    showUserFriendlyError(error) {
        const userMessage = this.getUserFriendlyMessage(error);
        
        this.showNotification({
            type: 'error',
            title: '操作失败',
            message: userMessage,
            duration: 5000,
            actions: [
                {
                    text: '重试',
                    type: 'primary',
                    callback: () => this.handleRetry(error)
                },
                {
                    text: '忽略',
                    type: 'secondary',
                    callback: () => this.dismissNotification()
                }
            ]
        });
    }

    /**
     * 获取用户友好的错误消息
     * @param {Object} error - 错误对象
     * @returns {string} 用户友好的消息
     */
    getUserFriendlyMessage(error) {
        const message = error.message.toLowerCase();
        
        if (message.includes('network') || message.includes('fetch')) {
            return '网络连接出现问题，请检查网络设置后重试';
        }
        
        if (message.includes('storage') || message.includes('quota')) {
            return '存储空间不足，请清理一些数据后重试';
        }
        
        if (message.includes('permission')) {
            return '权限不足，请检查应用权限设置';
        }
        
        if (message.includes('timeout')) {
            return '操作超时，请稍后重试';
        }
        
        if (error.type === 'promise') {
            return '操作未能完成，请重试';
        }
        
        // 默认消息
        return '发生了一个意外错误，请重试或联系支持';
    }

    /**
     * 显示通知
     * @param {Object} options - 通知选项
     */
    showNotification(options) {
        const notification = {
            id: this.generateId(),
            type: options.type || 'info',
            title: options.title || '通知',
            message: options.message || '',
            duration: options.duration || 3000,
            actions: options.actions || [],
            persistent: options.persistent || false,
            callback: options.callback
        };

        this.notificationQueue.push(notification);
        this.processNotificationQueue();
    }

    /**
     * 处理通知队列
     */
    processNotificationQueue() {
        if (this.isShowingNotification || this.notificationQueue.length === 0) {
            return;
        }

        this.isShowingNotification = true;
        const notification = this.notificationQueue.shift();
        this.displayNotification(notification);
    }

    /**
     * 显示通知元素
     * @param {Object} notification - 通知对象
     */
    displayNotification(notification) {
        const notificationElement = this.createNotificationElement(notification);
        this.notificationContainer.appendChild(notificationElement);

        // 触发显示动画
        requestAnimationFrame(() => {
            notificationElement.classList.add('show');
        });

        // 设置自动关闭
        if (!notification.persistent && notification.duration > 0) {
            this.setupAutoClose(notificationElement, notification.duration);
        }

        // 设置事件监听器
        this.setupNotificationEvents(notificationElement, notification);
    }

    /**
     * 创建通知元素
     * @param {Object} notification - 通知对象
     * @returns {HTMLElement} 通知元素
     */
    createNotificationElement(notification) {
        const element = document.createElement('div');
        element.className = `notification ${notification.type}`;
        element.dataset.notificationId = notification.id;

        const icon = this.getNotificationIcon(notification.type);
        const actionsHtml = notification.actions.map(action => 
            `<button class="notification-btn ${action.type || 'secondary'}" data-action="${action.text}">
                ${action.text}
            </button>`
        ).join('');

        element.innerHTML = `
            <div class="notification-header">
                <div class="notification-title">
                    <span class="notification-icon">${icon}</span>
                    ${notification.title}
                </div>
                <button class="notification-close" data-action="close">×</button>
            </div>
            <div class="notification-message">${notification.message}</div>
            ${actionsHtml ? `<div class="notification-actions">${actionsHtml}</div>` : ''}
            ${!notification.persistent ? '<div class="notification-progress"></div>' : ''}
        `;

        return element;
    }

    /**
     * 获取通知图标
     * @param {string} type - 通知类型
     * @returns {string} 图标
     */
    getNotificationIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        return icons[type] || icons.info;
    }

    /**
     * 设置通知事件监听器
     * @param {HTMLElement} element - 通知元素
     * @param {Object} notification - 通知对象
     */
    setupNotificationEvents(element, notification) {
        element.addEventListener('click', (event) => {
            const action = event.target.dataset.action;
            
            if (action === 'close') {
                this.closeNotification(element);
                return;
            }

            const actionConfig = notification.actions.find(a => a.text === action);
            if (actionConfig && actionConfig.callback) {
                actionConfig.callback();
                this.closeNotification(element);
            }
        });
    }

    /**
     * 设置自动关闭
     * @param {HTMLElement} element - 通知元素
     * @param {number} duration - 持续时间
     */
    setupAutoClose(element, duration) {
        const progressBar = element.querySelector('.notification-progress');
        
        if (progressBar) {
            progressBar.style.width = '100%';
            progressBar.style.transitionDuration = `${duration}ms`;
            
            requestAnimationFrame(() => {
                progressBar.style.width = '0%';
            });
        }

        setTimeout(() => {
            this.closeNotification(element);
        }, duration);
    }

    /**
     * 关闭通知
     * @param {HTMLElement} element - 通知元素
     */
    closeNotification(element) {
        element.classList.add('hide');
        
        setTimeout(() => {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
            }
            this.isShowingNotification = false;
            this.processNotificationQueue();
        }, 300);
    }

    /**
     * 显示确认对话框
     * @param {Object} options - 确认选项
     * @returns {Promise<boolean>} 用户选择结果
     */
    showConfirmation(options) {
        return new Promise((resolve) => {
            this.showNotification({
                type: 'warning',
                title: options.title || '确认操作',
                message: options.message || '您确定要执行此操作吗？',
                persistent: true,
                actions: [
                    {
                        text: options.confirmText || '确认',
                        type: 'danger',
                        callback: () => resolve(true)
                    },
                    {
                        text: options.cancelText || '取消',
                        type: 'secondary',
                        callback: () => resolve(false)
                    }
                ]
            });
        });
    }

    /**
     * 显示成功消息
     * @param {string} message - 消息内容
     * @param {Object} options - 选项
     */
    showSuccess(message, options = {}) {
        this.showNotification({
            type: 'success',
            title: '操作成功',
            message,
            duration: options.duration || 3000,
            ...options
        });
    }

    /**
     * 显示错误消息
     * @param {string} message - 消息内容
     * @param {Object} options - 选项
     */
    showError(message, options = {}) {
        this.showNotification({
            type: 'error',
            title: '操作失败',
            message,
            duration: options.duration || 5000,
            ...options
        });
    }

    /**
     * 显示警告消息
     * @param {string} message - 消息内容
     * @param {Object} options - 选项
     */
    showWarning(message, options = {}) {
        this.showNotification({
            type: 'warning',
            title: '注意',
            message,
            duration: options.duration || 4000,
            ...options
        });
    }

    /**
     * 显示信息消息
     * @param {string} message - 消息内容
     * @param {Object} options - 选项
     */
    showInfo(message, options = {}) {
        this.showNotification({
            type: 'info',
            title: '提示',
            message,
            duration: options.duration || 3000,
            ...options
        });
    }

    /**
     * 处理重试操作
     * @param {Object} error - 错误对象
     */
    handleRetry(error) {
        // 可以在这里实现重试逻辑
        this.showInfo('正在重试操作...');
    }

    /**
     * 添加到错误历史
     * @param {Object} error - 错误对象
     */
    addToErrorHistory(error) {
        this.errorHistory.unshift(error);
        
        // 限制历史记录数量
        if (this.errorHistory.length > this.maxErrorHistory) {
            this.errorHistory = this.errorHistory.slice(0, this.maxErrorHistory);
        }
    }

    /**
     * 上报错误
     * @param {Object} error - 错误对象
     */
    reportError(error) {
        // 在实际应用中，这里可以发送错误到服务器
        if (this.isDevelopmentMode()) {
            }
    }

    /**
     * 检查是否为开发模式
     * @returns {boolean} 是否为开发模式
     */
    isDevelopmentMode() {
        return process?.env?.NODE_ENV === 'development' || 
               window.location.hostname === 'localhost' ||
               window.location.protocol === 'file:';
    }

    /**
     * 生成唯一ID
     * @returns {string} 唯一ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * 关闭通知
     */
    dismissNotification() {
        // 关闭当前显示的通知
        const currentNotification = this.notificationContainer.querySelector('.notification.show');
        if (currentNotification) {
            this.closeNotification(currentNotification);
        }
    }

    /**
     * 获取错误历史
     * @returns {Array} 错误历史
     */
    getErrorHistory() {
        return [...this.errorHistory];
    }

    /**
     * 清理错误历史
     */
    clearErrorHistory() {
        this.errorHistory = [];
    }

    /**
     * 销毁错误处理器
     */
    destroy() {
        // 清理通知容器
        if (this.notificationContainer && this.notificationContainer.parentNode) {
            this.notificationContainer.parentNode.removeChild(this.notificationContainer);
        }

        // 清理队列和历史
        this.notificationQueue = [];
        this.errorHistory = [];
        this.isShowingNotification = false;
    }
}

// 创建全局实例
const errorHandler = new ErrorHandler();

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ErrorHandler;
}