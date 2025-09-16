/**
 * Todo 数据模型类
 * 负责待办事项的数据结构定义和 CRUD 操作
 */
class TodoModel {
    constructor() {
        this.todos = [];
        this.nextId = 1;
    }

    /**
     * 创建新的待办事项
     * @param {string} text - 待办事项内容
     * @returns {Object} 新创建的待办事项
     */
    createTodo(text) {
        if (!text || typeof text !== 'string' || text.trim() === '') {
            throw new Error('待办事项内容不能为空');
        }

        const todo = {
            id: this.generateId(),
            text: text.trim(),
            completed: false,
            createdAt: new Date(),
            completedAt: null
        };

        this.todos.push(todo);
        return { ...todo };
    }

    /**
     * 获取所有待办事项
     * @returns {Array} 待办事项列表
     */
    getAllTodos() {
        return this.todos.map(todo => ({ ...todo }));
    }

    /**
     * 根据ID获取待办事项
     * @param {string} id - 待办事项ID
     * @returns {Object|null} 待办事项或null
     */
    getTodoById(id) {
        const todo = this.todos.find(t => t.id === id);
        return todo ? { ...todo } : null;
    }

    /**
     * 更新待办事项
     * @param {string} id - 待办事项ID
     * @param {Object} updates - 更新的字段
     * @returns {Object|null} 更新后的待办事项或null
     */
    updateTodo(id, updates) {
        const todoIndex = this.todos.findIndex(t => t.id === id);
        if (todoIndex === -1) {
            return null;
        }

        const todo = this.todos[todoIndex];
        const updatedTodo = { ...todo, ...updates };

        // 验证更新的数据
        if (updates.hasOwnProperty('text') && (!updates.text || updates.text.trim() === '')) {
            throw new Error('待办事项内容不能为空');
        }

        // 如果状态从未完成变为完成，设置完成时间
        if (updates.hasOwnProperty('completed') && updates.completed && !todo.completed) {
            updatedTodo.completedAt = new Date();
        }
        // 如果状态从完成变为未完成，清除完成时间
        else if (updates.hasOwnProperty('completed') && !updates.completed && todo.completed) {
            updatedTodo.completedAt = null;
        }

        this.todos[todoIndex] = updatedTodo;
        return { ...updatedTodo };
    }

    /**
     * 删除待办事项
     * @param {string} id - 待办事项ID
     * @returns {boolean} 是否删除成功
     */
    deleteTodo(id) {
        const todoIndex = this.todos.findIndex(t => t.id === id);
        if (todoIndex === -1) {
            return false;
        }

        this.todos.splice(todoIndex, 1);
        return true;
    }

    /**
     * 切换待办事项完成状态
     * @param {string} id - 待办事项ID
     * @returns {Object|null} 更新后的待办事项或null
     */
    toggleTodo(id) {
        const todo = this.getTodoById(id);
        if (!todo) {
            return null;
        }

        return this.updateTodo(id, { completed: !todo.completed });
    }

    /**
     * 获取已完成的待办事项
     * @returns {Array} 已完成的待办事项列表
     */
    getCompletedTodos() {
        return this.todos.filter(todo => todo.completed).map(todo => ({ ...todo }));
    }

    /**
     * 获取未完成的待办事项
     * @returns {Array} 未完成的待办事项列表
     */
    getPendingTodos() {
        return this.todos.filter(todo => !todo.completed).map(todo => ({ ...todo }));
    }

    /**
     * 清空所有已完成的待办事项
     * @returns {number} 删除的待办事项数量
     */
    clearCompletedTodos() {
        const completedCount = this.todos.filter(todo => todo.completed).length;
        this.todos = this.todos.filter(todo => !todo.completed);
        return completedCount;
    }

    /**
     * 生成唯一ID
     * @returns {string} 唯一ID
     */
    generateId() {
        return `todo_${this.nextId++}_${Date.now()}`;
    }

    /**
     * 从数据数组加载待办事项（用于数据持久化）
     * @param {Array} todosData - 待办事项数据数组
     */
    loadTodos(todosData) {
        if (!Array.isArray(todosData)) {
            throw new Error('待办事项数据必须是数组格式');
        }

        this.todos = todosData.map(todo => ({
            ...todo,
            createdAt: new Date(todo.createdAt),
            completedAt: todo.completedAt ? new Date(todo.completedAt) : null
        }));

        // 更新下一个ID计数器
        const maxId = this.todos.reduce((max, todo) => {
            const idNum = parseInt(todo.id.split('_')[1]);
            return idNum > max ? idNum : max;
        }, 0);
        this.nextId = maxId + 1;
    }

    /**
     * 获取用于持久化的数据
     * @returns {Array} 可序列化的待办事项数据
     */
    getSerializableData() {
        return this.todos.map(todo => ({
            ...todo,
            createdAt: todo.createdAt.toISOString(),
            completedAt: todo.completedAt ? todo.completedAt.toISOString() : null
        }));
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TodoModel;
}