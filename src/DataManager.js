/**
 * 数据管理器类
 * 负责处理应用数据的持久化存储和加载
 */
const SimpleStore = require('./SimpleStore');

class DataManager {
    constructor() {
        // 初始化 SimpleStore
        this.store = new SimpleStore({
            name: 'desktop-widget-data',
            defaults: {
                todos: [],
                settings: {
                    opacity: 0.9,
                    position: { x: 100, y: 100 },
                    isVisible: true
                },
                lastSaved: null
            }
        });
    }

    /**
     * 保存待办事项数据
     * @param {Array} todos - 待办事项数组
     * @returns {Promise<boolean>} 保存是否成功
     */
    async saveTodos(todos) {
        try {
            if (!Array.isArray(todos)) {
                throw new Error('待办事项数据必须是数组格式');
            }

            // 验证数据格式
            const validatedTodos = this.validateTodosData(todos);
            
            this.store.set('todos', validatedTodos);
            this.store.set('lastSaved', new Date().toISOString());
            
            return true;
        } catch (error) {
            console.error('保存待办事项失败:', error);
            throw new Error(`数据保存失败: ${error.message}`);
        }
    }

    /**
     * 加载待办事项数据
     * @returns {Promise<Array>} 待办事项数组
     */
    async loadTodos() {
        try {
            const todos = this.store.get('todos', []);
            return this.validateTodosData(todos);
        } catch (error) {
            console.error('加载待办事项失败:', error);
            // 返回空数组而不是抛出错误，确保应用能正常启动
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
        try {
            const todos = await this.loadTodos();
            const todoIndex = todos.findIndex(todo => todo.id === id);
            
            if (todoIndex === -1) {
                throw new Error(`未找到ID为 ${id} 的待办事项`);
            }

            todos[todoIndex] = { ...todos[todoIndex], ...todoData };
            await this.saveTodos(todos);
            
            return true;
        } catch (error) {
            console.error('更新待办事项失败:', error);
            throw new Error(`更新待办事项失败: ${error.message}`);
        }
    }

    /**
     * 保存应用设置
     * @param {Object} settings - 设置对象
     * @returns {Promise<boolean>} 保存是否成功
     */
    async saveSettings(settings) {
        try {
            const currentSettings = this.store.get('settings', {});
            const updatedSettings = { ...currentSettings, ...settings };
            
            this.store.set('settings', updatedSettings);
            this.store.set('lastSaved', new Date().toISOString());
            
            return true;
        } catch (error) {
            console.error('保存设置失败:', error);
            throw new Error(`设置保存失败: ${error.message}`);
        }
    }

    /**
     * 加载应用设置
     * @returns {Promise<Object>} 设置对象
     */
    async loadSettings() {
        try {
            return this.store.get('settings', {
                opacity: 0.9,
                position: { x: 100, y: 100 },
                isVisible: true
            });
        } catch (error) {
            console.error('加载设置失败:', error);
            // 返回默认设置
            return {
                opacity: 0.9,
                position: { x: 100, y: 100 },
                isVisible: true
            };
        }
    }

    /**
     * 获取最后保存时间
     * @returns {Promise<string|null>} 最后保存时间的ISO字符串
     */
    async getLastSavedTime() {
        try {
            return this.store.get('lastSaved', null);
        } catch (error) {
            console.error('获取最后保存时间失败:', error);
            return null;
        }
    }

    /**
     * 清空所有数据
     * @returns {Promise<boolean>} 清空是否成功
     */
    async clearAllData() {
        try {
            this.store.clear();
            return true;
        } catch (error) {
            console.error('清空数据失败:', error);
            throw new Error(`清空数据失败: ${error.message}`);
        }
    }

    /**
     * 验证待办事项数据格式
     * @param {Array} todos - 待办事项数组
     * @returns {Array} 验证后的待办事项数组
     * @private
     */
    validateTodosData(todos) {
        if (!Array.isArray(todos)) {
            throw new Error('待办事项数据必须是数组格式');
        }

        return todos.map(todo => {
            // 验证必需字段
            if (!todo.id || typeof todo.id !== 'string') {
                throw new Error('待办事项必须有有效的ID');
            }
            if (!todo.text || typeof todo.text !== 'string') {
                throw new Error('待办事项必须有有效的文本内容');
            }
            if (typeof todo.completed !== 'boolean') {
                throw new Error('待办事项的完成状态必须是布尔值');
            }

            // 确保日期字段格式正确
            const validatedTodo = {
                id: todo.id,
                text: todo.text,
                completed: todo.completed,
                createdAt: todo.createdAt || new Date().toISOString(),
                completedAt: todo.completedAt || null
            };

            // 验证日期格式
            if (validatedTodo.createdAt && !this.isValidISODate(validatedTodo.createdAt)) {
                validatedTodo.createdAt = new Date().toISOString();
            }
            if (validatedTodo.completedAt && !this.isValidISODate(validatedTodo.completedAt)) {
                validatedTodo.completedAt = null;
            }

            return validatedTodo;
        });
    }

    /**
     * 验证ISO日期字符串格式
     * @param {string} dateString - 日期字符串
     * @returns {boolean} 是否为有效的ISO日期
     * @private
     */
    isValidISODate(dateString) {
        if (typeof dateString !== 'string') return false;
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date.getTime()) && date.toISOString() === dateString;
    }

    /**
     * 获取存储文件路径（用于调试）
     * @returns {string} 存储文件路径
     */
    getStorePath() {
        return this.store.path;
    }

    /**
     * 检查数据存储是否可用
     * @returns {Promise<boolean>} 存储是否可用
     */
    async isStorageAvailable() {
        try {
            return this.store.isAvailable();
        } catch (error) {
            console.error('存储可用性检查失败:', error);
            return false;
        }
    }
}

module.exports = DataManager;