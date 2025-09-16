/**
 * DataService 类
 * 负责在渲染进程中处理数据持久化的集成
 */
class DataService {
    constructor() {
        this.isInitialized = false;
        this.storageAvailable = false;
        this.autoSaveEnabled = true;
        this.saveTimeout = null;
        this.saveDelay = 500; // 防抖延迟 500ms
    }

    /**
     * 初始化数据服务
     * @returns {Promise<boolean>} 初始化是否成功
     */
    async initialize() {
        try {
            // 检查存储是否可用
            if (window.electronAPI && window.electronAPI.isStorageAvailable) {
                this.storageAvailable = await window.electronAPI.isStorageAvailable();
            }

            // 设置事件监听器
            this.setupEventListeners();

            this.isInitialized = true;
            return true;
        } catch (error) {
            console.error('Failed to initialize DataService:', error);
            this.isInitialized = true; // 即使失败也标记为已初始化，允许应用继续运行
            return false;
        }
    }

    /**
     * 保存待办事项数据
     * @param {Array} todos - 待办事项数组
     * @param {boolean} immediate - 是否立即保存（跳过防抖）
     * @returns {Promise<boolean>} 保存是否成功
     */
    async saveTodos(todos, immediate = false) {
        if (!this.isInitialized || !this.storageAvailable || !this.autoSaveEnabled) {
            return false;
        }

        if (!window.electronAPI || !window.electronAPI.saveTodos) {
            console.warn('Save todos API not available');
            return false;
        }

        try {
            if (immediate) {
                // 立即保存
                return await this._performSave(todos);
            } else {
                // 防抖保存
                return await this._debouncedSave(todos);
            }
        } catch (error) {
            console.error('Failed to save todos:', error);
            this._handleSaveError(error);
            return false;
        }
    }

    /**
     * 加载待办事项数据
     * @returns {Promise<Array>} 待办事项数组
     */
    async loadTodos() {
        if (!this.isInitialized || !this.storageAvailable) {
            return [];
        }

        if (!window.electronAPI || !window.electronAPI.loadTodos) {
            console.warn('Load todos API not available');
            return [];
        }

        try {
            const todos = await window.electronAPI.loadTodos();
            return todos || [];
        } catch (error) {
            console.error('Failed to load todos:', error);
            this._handleLoadError(error);
            return [];
        }
    }

    /**
     * 更新单个待办事项
     * @param {string} id - 待办事项ID
     * @param {Object} todoData - 待办事项数据
     * @returns {Promise<boolean>} 更新是否成功
     */
    async updateTodo(id, todoData) {
        if (!this.isInitialized || !this.storageAvailable || !this.autoSaveEnabled) {
            return false;
        }

        if (!window.electronAPI || !window.electronAPI.updateTodo) {
            console.warn('Update todo API not available');
            return false;
        }

        try {
            return await window.electronAPI.updateTodo(id, todoData);
        } catch (error) {
            console.error('Failed to update todo:', error);
            this._handleSaveError(error);
            return false;
        }
    }

    /**
     * 保存应用设置
     * @param {Object} settings - 设置对象
     * @returns {Promise<boolean>} 保存是否成功
     */
    async saveSettings(settings) {
        if (!this.isInitialized || !this.storageAvailable) {
            return false;
        }

        if (!window.electronAPI || !window.electronAPI.saveSettings) {
            console.warn('Save settings API not available');
            return false;
        }

        try {
            return await window.electronAPI.saveSettings(settings);
        } catch (error) {
            console.error('Failed to save settings:', error);
            this._handleSaveError(error);
            return false;
        }
    }

    /**
     * 加载应用设置
     * @returns {Promise<Object>} 设置对象
     */
    async loadSettings() {
        if (!this.isInitialized || !this.storageAvailable) {
            return this._getDefaultSettings();
        }

        if (!window.electronAPI || !window.electronAPI.loadSettings) {
            console.warn('Load settings API not available');
            return this._getDefaultSettings();
        }

        try {
            const settings = await window.electronAPI.loadSettings();
            return settings || this._getDefaultSettings();
        } catch (error) {
            console.error('Failed to load settings:', error);
            this._handleLoadError(error);
            return this._getDefaultSettings();
        }
    }

    /**
     * 启用或禁用自动保存
     * @param {boolean} enabled - 是否启用自动保存
     */
    setAutoSaveEnabled(enabled) {
        this.autoSaveEnabled = enabled;
        // Notify main process about auto-save setting change
        if (window.electronAPI && window.electronAPI.sendSettingsUpdate) {
            window.electronAPI.sendSettingsUpdate({ autoSaveEnabled: enabled });
        }
    }

    /**
     * 设置事件监听器以处理来自主进程的数据同步
     */
    setupEventListeners() {
        if (!window.electronAPI) return;

        // 监听来自主进程的数据同步事件
        if (window.electronAPI.onDataSync) {
            window.electronAPI.onDataSync((event, data) => {
                this._handleDataSync(data);
            });
        }

        // 监听设置变化
        if (window.electronAPI.onSettingsChange) {
            window.electronAPI.onSettingsChange((event, settings) => {
                this._handleSettingsChange(settings);
            });
        }
    }

    /**
     * 通知主进程待办事项已更新
     * @param {Object} todoData - 待办事项数据
     */
    notifyTodoUpdate(todoData) {
        if (window.electronAPI && window.electronAPI.sendTodoUpdate) {
            window.electronAPI.sendTodoUpdate(todoData);
        }
    }

    /**
     * 通知主进程设置已更新
     * @param {Object} settings - 设置数据
     */
    notifySettingsUpdate(settings) {
        if (window.electronAPI && window.electronAPI.sendSettingsUpdate) {
            window.electronAPI.sendSettingsUpdate(settings);
        }
    }

    /**
     * 检查存储是否可用
     * @returns {boolean} 存储是否可用
     */
    isStorageAvailable() {
        return this.storageAvailable;
    }

    /**
     * 获取数据服务状态
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            initialized: this.isInitialized,
            storageAvailable: this.storageAvailable,
            autoSaveEnabled: this.autoSaveEnabled
        };
    }

    /**
     * 执行实际的保存操作
     * @param {Array} todos - 待办事项数组
     * @returns {Promise<boolean>} 保存是否成功
     * @private
     */
    async _performSave(todos) {
        const result = await window.electronAPI.saveTodos(todos);
        if (result) {
            }
        return result;
    }

    /**
     * 防抖保存
     * @param {Array} todos - 待办事项数组
     * @returns {Promise<boolean>} 保存是否成功
     * @private
     */
    async _debouncedSave(todos) {
        return new Promise((resolve) => {
            // 清除之前的保存定时器
            if (this.saveTimeout) {
                clearTimeout(this.saveTimeout);
            }

            // 设置新的保存定时器
            this.saveTimeout = setTimeout(async () => {
                try {
                    const result = await this._performSave(todos);
                    resolve(result);
                } catch (error) {
                    console.error('Debounced save failed:', error);
                    resolve(false);
                }
            }, this.saveDelay);
        });
    }

    /**
     * 处理保存错误
     * @param {Error} error - 错误对象
     * @private
     */
    _handleSaveError(error) {
        // 可以在这里添加用户通知或错误恢复逻辑
        console.error('Data save error:', error.message);
        
        // 如果是存储不可用的错误，更新状态
        if (error.message.includes('storage') || error.message.includes('DataManager')) {
            this.storageAvailable = false;
        }
    }

    /**
     * 处理加载错误
     * @param {Error} error - 错误对象
     * @private
     */
    _handleLoadError(error) {
        // 可以在这里添加用户通知或错误恢复逻辑
        console.error('Data load error:', error.message);
        
        // 如果是存储不可用的错误，更新状态
        if (error.message.includes('storage') || error.message.includes('DataManager')) {
            this.storageAvailable = false;
        }
    }

    /**
     * 获取默认设置
     * @returns {Object} 默认设置对象
     * @private
     */
    _getDefaultSettings() {
        return {
            opacity: 0.9,
            position: { x: 100, y: 100 },
            isVisible: true
        };
    }

    /**
     * 处理来自主进程的数据同步
     * @param {Object} data - 同步的数据
     * @private
     */
    _handleDataSync(data) {
        // 触发自定义事件，让应用组件知道数据已同步
        const event = new CustomEvent('dataSync', { detail: data });
        document.dispatchEvent(event);
    }

    /**
     * 处理来自主进程的设置变化
     * @param {Object} settings - 变化的设置
     * @private
     */
    _handleSettingsChange(settings) {
        // 触发自定义事件，让应用组件知道设置已变化
        const event = new CustomEvent('settingsChange', { detail: settings });
        document.dispatchEvent(event);
    }

    /**
     * 清理资源
     */
    destroy() {
        if (this.saveTimeout) {
            clearTimeout(this.saveTimeout);
            this.saveTimeout = null;
        }
        
        // 清理事件监听器
        if (window.electronAPI) {
            if (window.electronAPI.removeAllListeners) {
                window.electronAPI.removeAllListeners('data-sync');
                window.electronAPI.removeAllListeners('settings-change');
            }
        }
        
        this.isInitialized = false;
        this.storageAvailable = false;
        }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataService;
}