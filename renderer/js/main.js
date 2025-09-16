// Main renderer process JavaScript
class DesktopWidget {
    constructor() {
        this.initialized = false;
        this.calendarComponent = null;
        this.todoModel = null;
        this.todoComponent = null;
        this.dataService = null;
        this.performanceMonitor = null;
        this.init();
    }

    async init() {
        try {
            // Wait for DOM to be fully loaded
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.setup());
            } else {
                this.setup();
            }
        } catch (error) {
            console.error('Failed to initialize desktop widget:', error);
        }
    }

    async setup() {
        try {
            // Get app version for debugging (with fallback for development)
            let version = 'dev';
            try {
                if (window.electronAPI && window.electronAPI.getVersion) {
                    version = await window.electronAPI.getVersion();
                }
            } catch (e) {
                }
            // Initialize performance monitoring
            this.initializePerformanceMonitoring();

            // Initialize data service first
            await this.initializeDataService();

            // Initialize components
            await this.initializeComponents();

            // Setup basic event listeners
            this.setupEventListeners();
            
            // Mark as initialized
            this.initialized = true;
            
            // Log initial performance report
            setTimeout(() => {
                const report = performanceUtils.getPerformanceReport();
                }, 2000);
        } catch (error) {
            console.error('Setup failed:', error);
        }
    }

    /**
     * 初始化数据服务
     */
    async initializeDataService() {
        try {
            this.dataService = new DataService();
            await this.dataService.initialize();
            );
        } catch (error) {
            console.error('Failed to initialize data service:', error);
            // 创建一个空的数据服务以确保应用能继续运行
            this.dataService = {
                saveTodos: () => Promise.resolve(false),
                loadTodos: () => Promise.resolve([]),
                updateTodo: () => Promise.resolve(false),
                saveSettings: () => Promise.resolve(false),
                loadSettings: () => Promise.resolve({}),
                isStorageAvailable: () => false,
                getStatus: () => ({ initialized: false, storageAvailable: false, autoSaveEnabled: false })
            };
        }
    }

    /**
     * 初始化组件
     */
    async initializeComponents() {
        // 初始化日历组件
        this.initializeCalendar();
        
        // 初始化待办事项组件
        await this.initializeTodo();
    }

    /**
     * 初始化日历组件
     */
    initializeCalendar() {
        try {
            // 移除占位符内容
            const calendarContainer = document.getElementById('calendar-container');
            if (!calendarContainer) {
                throw new Error('Calendar container not found');
            }

            calendarContainer.innerHTML = '';
            
            // 创建日历组件
            this.calendarComponent = new CalendarComponent('calendar-container');
            
            // 监听日期选择事件
            calendarContainer.addEventListener('dateSelect', (event) => {
                if (typeof errorHandler !== 'undefined') {
                    errorHandler.showInfo(`已选择日期: ${event.detail.date.toLocaleDateString('zh-CN')}`);
                }
            });
            
            if (typeof errorHandler !== 'undefined') {
                errorHandler.showSuccess('日历组件初始化成功');
            }
        } catch (error) {
            console.error('Failed to initialize calendar:', error);
            if (typeof errorHandler !== 'undefined') {
                errorHandler.showError('日历组件初始化失败: ' + error.message, {
                    actions: [
                        {
                            text: '重试',
                            type: 'primary',
                            callback: () => this.initializeCalendar()
                        }
                    ]
                });
            }
        }
    }

    /**
     * 初始化待办事项组件
     */
    async initializeTodo() {
        try {
            // 移除占位符内容
            const todoContainer = document.getElementById('todo-container');
            if (!todoContainer) {
                throw new Error('Todo container not found');
            }

            todoContainer.innerHTML = '';
            
            // 创建待办事项数据模型
            this.todoModel = new TodoModel();
            
            // 从持久化存储加载数据
            await this.loadTodosFromStorage();
            
            // 创建待办事项组件
            this.todoComponent = new TodoComponent('todo-container', this.todoModel);
            
            // 监听待办事项事件并集成数据持久化
            this.setupTodoEventListeners(todoContainer);
            
            if (typeof errorHandler !== 'undefined') {
                errorHandler.showSuccess('待办事项组件初始化成功');
            }
        } catch (error) {
            console.error('Failed to initialize todo component:', error);
            if (typeof errorHandler !== 'undefined') {
                errorHandler.showError('待办事项组件初始化失败: ' + error.message, {
                    actions: [
                        {
                            text: '重试',
                            type: 'primary',
                            callback: () => this.initializeTodo()
                        }
                    ]
                });
            }
        }
    }

    /**
     * 从存储加载待办事项数据
     */
    async loadTodosFromStorage() {
        try {
            if (this.dataService && this.dataService.isStorageAvailable()) {
                const todosData = await this.dataService.loadTodos();
                if (todosData && todosData.length > 0) {
                    this.todoModel.loadTodos(todosData);
                    }
            }
        } catch (error) {
            console.error('Failed to load todos from storage:', error);
            // 应用继续运行，只是没有持久化数据
        }
    }

    /**
     * 保存待办事项数据到存储
     */
    async saveTodosToStorage() {
        try {
            if (this.dataService && this.todoModel) {
                const todosData = this.todoModel.getSerializableData();
                await this.dataService.saveTodos(todosData);
            }
        } catch (error) {
            console.error('Failed to save todos to storage:', error);
            // 显示错误提示给用户
            this.showDataError('保存数据失败，请检查存储权限');
        }
    }

    /**
     * 设置待办事项事件监听器
     */
    setupTodoEventListeners(todoContainer) {
        todoContainer.addEventListener('todoAdded', async (event) => {
            await this.saveTodosToStorage();
            
            // 通知主进程待办事项已更新
            if (this.dataService && this.dataService.notifyTodoUpdate) {
                this.dataService.notifyTodoUpdate({
                    action: 'added',
                    todo: event.detail
                });
            }
        });
        
        todoContainer.addEventListener('todoToggled', async (event) => {
            await this.saveTodosToStorage();
            
            // 通知主进程待办事项已更新
            if (this.dataService && this.dataService.notifyTodoUpdate) {
                this.dataService.notifyTodoUpdate({
                    action: 'toggled',
                    todo: event.detail
                });
            }
        });
        
        todoContainer.addEventListener('todoDeleted', async (event) => {
            await this.saveTodosToStorage();
            
            // 通知主进程待办事项已更新
            if (this.dataService && this.dataService.notifyTodoUpdate) {
                this.dataService.notifyTodoUpdate({
                    action: 'deleted',
                    todoId: event.detail.id
                });
            }
        });
        
        todoContainer.addEventListener('todosCleared', async (event) => {
            await this.saveTodosToStorage();
            
            // 通知主进程待办事项已更新
            if (this.dataService && this.dataService.notifyTodoUpdate) {
                this.dataService.notifyTodoUpdate({
                    action: 'cleared',
                    count: event.detail.count
                });
            }
        });
    }

    /**
     * 显示数据错误提示
     */
    showDataError(message) {
        if (typeof errorHandler !== 'undefined') {
            errorHandler.showError(message, {
                actions: [
                    {
                        text: '重试',
                        type: 'primary',
                        callback: () => this.retryDataOperation()
                    }
                ]
            });
        } else {
            console.error('Data error:', message);
        }
    }

    /**
     * 重试数据操作
     */
    async retryDataOperation() {
        try {
            await this.saveTodosToStorage();
            if (typeof errorHandler !== 'undefined') {
                errorHandler.showSuccess('数据保存成功');
            }
        } catch (error) {
            this.showDataError('重试失败: ' + error.message);
        }
    }

    setupEventListeners() {
        // Basic window event listeners
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });

        // Error handling - ErrorHandler will handle these automatically
        window.addEventListener('error', (event) => {
            console.error('Renderer error:', event.error);
            // ErrorHandler will automatically catch and handle this
        });

        // Unhandled promise rejections - ErrorHandler will handle these automatically
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            // ErrorHandler will automatically catch and handle this
        });

        // IPC event listeners
        this.setupIPCEventListeners();

        // Data service event listeners
        this.setupDataServiceEventListeners();
    }

    /**
     * 设置IPC事件监听器
     */
    setupIPCEventListeners() {
        if (!window.electronAPI) return;

        // 监听窗口可见性变化
        if (window.electronAPI.onVisibilityChange) {
            window.electronAPI.onVisibilityChange((event, data) => {
                this.handleVisibilityChange(data.isVisible);
            });
        }

        // 监听窗口切换事件
        if (window.electronAPI.onWindowToggle) {
            window.electronAPI.onWindowToggle((event, data) => {
                this.handleWindowToggle(data);
            });
        }
    }

    /**
     * 设置数据服务事件监听器
     */
    setupDataServiceEventListeners() {
        // 监听数据同步事件
        document.addEventListener('dataSync', (event) => {
            this.handleDataSync(event.detail);
        });

        // 监听设置变化事件
        document.addEventListener('settingsChange', (event) => {
            this.handleSettingsChange(event.detail);
        });
    }

    /**
     * 处理窗口可见性变化
     */
    handleVisibilityChange(isVisible) {
        // 可以在这里添加UI状态更新逻辑
        document.body.classList.toggle('window-hidden', !isVisible);
    }

    /**
     * 处理窗口切换事件
     */
    handleWindowToggle(data) {
        // 处理窗口切换相关的UI更新
        }

    /**
     * 处理数据同步
     */
    handleDataSync(data) {
        // 处理来自主进程的数据同步
        if (data.todos && this.todoModel) {
            this.todoModel.loadTodos(data.todos);
            if (this.todoComponent) {
                this.todoComponent.render();
            }
        }
    }

    /**
     * 处理设置变化
     */
    handleSettingsChange(settings) {
        // 处理来自主进程的设置变化
        if (settings.opacity !== undefined) {
            document.documentElement.style.setProperty('--app-opacity', settings.opacity);
        }
    }

    /**
     * 初始化性能监控
     */
    initializePerformanceMonitoring() {
        // 设置性能监控定时器
        this.performanceMonitor = setInterval(() => {
            const report = performanceUtils.getPerformanceReport();
            
            // 如果性能等级低于B，输出警告
            if (['C', 'D'].includes(report.performanceGrade)) {
                console.warn('Performance degradation detected:', report);
            }
            
            // 清理旧的性能数据（保留最近100个交互记录）
            if (performanceUtils.performanceMetrics.interactions.length > 100) {
                performanceUtils.performanceMetrics.interactions = 
                    performanceUtils.performanceMetrics.interactions.slice(-50);
            }
            
            if (performanceUtils.performanceMetrics.responseTime.length > 100) {
                performanceUtils.performanceMetrics.responseTime = 
                    performanceUtils.performanceMetrics.responseTime.slice(-50);
            }
        }, 30000); // 每30秒检查一次
    }

    cleanup() {
        // Save data before cleanup
        if (this.dataService && this.todoModel) {
            try {
                const todosData = this.todoModel.getSerializableData();
                this.dataService.saveTodos(todosData, true); // 立即保存
            } catch (error) {
                console.error('Failed to save data during cleanup:', error);
            }
        }

        // Cleanup performance monitoring
        if (this.performanceMonitor) {
            clearInterval(this.performanceMonitor);
        }
        
        // Cleanup performance utils
        if (typeof performanceUtils !== 'undefined') {
            performanceUtils.cleanup();
        }

        // Cleanup components
        if (this.calendarComponent) {
            this.calendarComponent.destroy();
        }
        
        if (this.todoComponent) {
            this.todoComponent.destroy();
        }
        
        if (this.dataService) {
            this.dataService.destroy();
        }
        
        // Cleanup resources before window closes
        try {
            if (window.electronAPI && window.electronAPI.removeAllListeners) {
                window.electronAPI.removeAllListeners('todo-update');
                window.electronAPI.removeAllListeners('window-toggle');
            }
        } catch (error) {
            }
        
        // Final performance report
        if (typeof performanceUtils !== 'undefined') {
            const finalReport = performanceUtils.getPerformanceReport();
            }
    }
}

// Initialize the desktop widget when the script loads
const desktopWidget = new DesktopWidget();