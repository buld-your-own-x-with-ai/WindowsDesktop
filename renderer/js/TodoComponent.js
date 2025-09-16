/**
 * TodoComponent 类
 * 负责待办事项的 UI 渲染和基本交互
 */
class TodoComponent {
    constructor(containerId, todoModel) {
        this.container = document.getElementById(containerId);
        this.todoModel = todoModel;
        this.currentFilter = 'all'; // all, pending, completed
        
        if (!this.container) {
            throw new Error(`Container with id "${containerId}" not found`);
        }
        
        if (!this.todoModel) {
            throw new Error('TodoModel instance is required');
        }
        
        this.init();
    }

    /**
     * 初始化组件
     */
    init() {
        this.render();
        this.attachEventListeners();
    }

    /**
     * 渲染完整的待办事项组件
     */
    render() {
        this.container.innerHTML = this.getComponentHTML();
        this.updateTodoList();
        this.updateStats();
    }

    /**
     * 获取组件的 HTML 结构
     * @returns {string} HTML 字符串
     */
    getComponentHTML() {
        return `
            <div class="todo-component">
                <div class="todo-input-section">
                    <div class="todo-input-container">
                        <input 
                            type="text" 
                            id="todo-input" 
                            class="todo-input" 
                            placeholder="添加新的待办事项..."
                            maxlength="200"
                        >
                        <button id="add-todo-btn" class="add-todo-btn interactive" title="添加待办事项">
                            <span class="add-icon">+</span>
                        </button>
                    </div>
                </div>
                
                <div class="todo-filters">
                    <button class="filter-btn interactive active" data-filter="all">
                        全部 <span class="filter-count" id="all-count">0</span>
                    </button>
                    <button class="filter-btn interactive" data-filter="pending">
                        待完成 <span class="filter-count" id="pending-count">0</span>
                    </button>
                    <button class="filter-btn interactive" data-filter="completed">
                        已完成 <span class="filter-count" id="completed-count">0</span>
                    </button>
                </div>
                
                <div class="todo-list-container">
                    <div id="todo-list" class="todo-list">
                        <!-- 待办事项列表将在这里渲染 -->
                    </div>
                    <div id="empty-state" class="empty-state" style="display: none;">
                        <div class="empty-icon">📝</div>
                        <div class="empty-text">暂无待办事项</div>
                        <div class="empty-subtext">添加一个新任务开始吧！</div>
                    </div>
                </div>
                
                <div class="todo-actions">
                    <button id="clear-completed-btn" class="action-btn interactive" style="display: none;">
                        <span class="action-icon">🗑️</span>
                        清空已完成
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * 渲染单个待办事项
     * @param {Object} todo - 待办事项对象
     * @returns {string} 待办事项的 HTML
     */
    renderTodoItem(todo) {
        const completedClass = todo.completed ? 'completed' : '';
        const checkedAttr = todo.completed ? 'checked' : '';
        const formattedDate = this.formatDate(todo.createdAt);
        
        return `
            <div class="todo-item ${completedClass}" data-id="${todo.id}">
                <div class="todo-checkbox-container">
                    <input 
                        type="checkbox" 
                        class="todo-checkbox" 
                        ${checkedAttr}
                        id="checkbox-${todo.id}"
                    >
                    <label for="checkbox-${todo.id}" class="checkbox-label"></label>
                </div>
                <div class="todo-content">
                    <div class="todo-text">${this.escapeHtml(todo.text)}</div>
                    <div class="todo-meta">
                        <span class="todo-date">${formattedDate}</span>
                        ${todo.completed && todo.completedAt ? 
                            `<span class="completed-date">完成于 ${this.formatDate(todo.completedAt)}</span>` : 
                            ''
                        }
                    </div>
                </div>
                <div class="todo-actions-container">
                    <button class="todo-delete-btn interactive" title="删除待办事项">
                        <span class="delete-icon">×</span>
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * 更新待办事项列表显示
     */
    updateTodoList() {
        const todoList = this.container.querySelector('#todo-list');
        const emptyState = this.container.querySelector('#empty-state');
        
        let todos;
        switch (this.currentFilter) {
            case 'pending':
                todos = this.todoModel.getPendingTodos();
                break;
            case 'completed':
                todos = this.todoModel.getCompletedTodos();
                break;
            default:
                todos = this.todoModel.getAllTodos();
        }

        if (todos.length === 0) {
            todoList.style.display = 'none';
            emptyState.style.display = 'flex';
            this.updateEmptyStateText();
        } else {
            todoList.style.display = 'block';
            emptyState.style.display = 'none';
            
            // 按创建时间倒序排列（最新的在前面）
            todos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
            todoList.innerHTML = todos.map(todo => this.renderTodoItem(todo)).join('');
        }
    }

    /**
     * 更新空状态文本
     */
    updateEmptyStateText() {
        const emptyState = this.container.querySelector('#empty-state');
        const emptyText = emptyState.querySelector('.empty-text');
        const emptySubtext = emptyState.querySelector('.empty-subtext');
        
        switch (this.currentFilter) {
            case 'pending':
                emptyText.textContent = '没有待完成的任务';
                emptySubtext.textContent = '所有任务都已完成！';
                break;
            case 'completed':
                emptyText.textContent = '没有已完成的任务';
                emptySubtext.textContent = '完成一些任务来查看进度';
                break;
            default:
                emptyText.textContent = '暂无待办事项';
                emptySubtext.textContent = '添加一个新任务开始吧！';
        }
    }

    /**
     * 更新统计信息
     */
    updateStats() {
        const allTodos = this.todoModel.getAllTodos();
        const pendingTodos = this.todoModel.getPendingTodos();
        const completedTodos = this.todoModel.getCompletedTodos();
        
        // 更新计数
        const allCount = this.container.querySelector('#all-count');
        const pendingCount = this.container.querySelector('#pending-count');
        const completedCount = this.container.querySelector('#completed-count');
        
        if (allCount) allCount.textContent = allTodos.length;
        if (pendingCount) pendingCount.textContent = pendingTodos.length;
        if (completedCount) completedCount.textContent = completedTodos.length;
        
        // 显示/隐藏清空已完成按钮
        const clearBtn = this.container.querySelector('#clear-completed-btn');
        if (clearBtn) {
            clearBtn.style.display = completedTodos.length > 0 ? 'block' : 'none';
        }
    }

    /**
     * 设置当前过滤器
     * @param {string} filter - 过滤器类型 ('all', 'pending', 'completed')
     */
    setFilter(filter) {
        if (['all', 'pending', 'completed'].includes(filter)) {
            this.currentFilter = filter;
            
            // 更新过滤器按钮状态
            const filterBtns = this.container.querySelectorAll('.filter-btn');
            filterBtns.forEach(btn => {
                btn.classList.toggle('active', btn.dataset.filter === filter);
            });
            
            this.updateTodoList();
        }
    }

    /**
     * 添加事件监听器
     */
    attachEventListeners() {
        // 添加待办事项
        const addBtn = this.container.querySelector('#add-todo-btn');
        const input = this.container.querySelector('#todo-input');
        
        if (addBtn) {
            addBtn.addEventListener('click', () => this.handleAddTodo());
        }
        
        if (input) {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleAddTodo();
                }
            });
            
            // 输入验证
            input.addEventListener('input', (e) => {
                const addBtn = this.container.querySelector('#add-todo-btn');
                const hasText = e.target.value.trim().length > 0;
                if (hasText) {
                    addBtn.classList.remove('disabled');
                } else {
                    addBtn.classList.add('disabled');
                }
            });
            
            // 初始状态设置为禁用
            const addBtn = this.container.querySelector('#add-todo-btn');
            addBtn.classList.add('disabled');
        }
        
        // 过滤器按钮
        const filterBtns = this.container.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.setFilter(btn.dataset.filter);
            });
        });
        
        // 清空已完成按钮
        const clearBtn = this.container.querySelector('#clear-completed-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.handleClearCompleted());
        }
        
        // 待办事项列表事件委托
        const todoList = this.container.querySelector('#todo-list');
        if (todoList) {
            todoList.addEventListener('click', (e) => this.handleTodoListClick(e));
            todoList.addEventListener('change', (e) => this.handleTodoListChange(e));
        }
    }

    /**
     * 处理添加待办事项
     */
    async handleAddTodo() {
        const input = this.container.querySelector('#todo-input');
        const addBtn = this.container.querySelector('#add-todo-btn');
        const text = input.value.trim();
        
        if (!text || addBtn.classList.contains('disabled')) return;
        
        try {
            // 使用性能工具测量交互响应时间
            await performanceUtils.measureInteraction('add-todo', async () => {
                // 添加加载状态
                performanceUtils.addInteractionFeedback(addBtn, 'loading', 600);
                addBtn.classList.add('adding');
                
                // 创建待办事项
                this.todoModel.createTodo(text);
                
                // 批量更新DOM
                performanceUtils.batchDOMUpdates(() => {
                    input.value = '';
                    this.updateTodoList();
                    this.updateStats();
                });
                
                // 重置添加按钮状态
                addBtn.classList.add('disabled');
                addBtn.classList.remove('adding');
                
                // 添加成功反馈
                performanceUtils.addInteractionFeedback(addBtn, 'success', 400);
                
                // 显示成功消息
                if (typeof errorHandler !== 'undefined') {
                    errorHandler.showSuccess('待办事项添加成功');
                }
                
                // 触发自定义事件
                this.dispatchEvent('todoAdded', { text });
                
                // 聚焦到输入框以便继续添加
                setTimeout(() => input.focus(), 100);
            });
        } catch (error) {
            // 添加错误反馈
            performanceUtils.addInteractionFeedback(addBtn, 'error', 400);
            addBtn.classList.remove('adding');
            this.showError('添加待办事项失败: ' + error.message);
        }
    }

    /**
     * 处理清空已完成待办事项
     */
    async handleClearCompleted() {
        const completedCount = this.todoModel.getCompletedTodos().length;
        if (completedCount === 0) return;

        try {
            // 显示确认对话框
            const confirmed = await errorHandler.showConfirmation({
                title: '确认清空',
                message: `您确定要删除所有 ${completedCount} 个已完成的待办事项吗？此操作无法撤销。`,
                confirmText: '删除',
                cancelText: '取消'
            });

            if (confirmed) {
                await performanceUtils.measureInteraction('clear-completed', async () => {
                    const deletedCount = this.todoModel.clearCompletedTodos();
                    
                    performanceUtils.batchDOMUpdates(() => {
                        this.updateTodoList();
                        this.updateStats();
                    });
                    
                    // 显示成功消息
                    errorHandler.showSuccess(`已删除 ${deletedCount} 个已完成的待办事项`);
                    
                    // 触发自定义事件
                    this.dispatchEvent('todosCleared', { count: deletedCount });
                });
            }
        } catch (error) {
            this.showError('清空已完成待办事项失败: ' + error.message);
        }
    }

    /**
     * 处理待办事项列表点击事件
     * @param {Event} e - 点击事件
     */
    handleTodoListClick(e) {
        const todoItem = e.target.closest('.todo-item');
        if (!todoItem) return;
        
        const todoId = todoItem.dataset.id;
        
        // 删除按钮
        if (e.target.closest('.todo-delete-btn')) {
            this.handleDeleteTodo(todoId);
        }
    }

    /**
     * 处理待办事项列表变化事件
     * @param {Event} e - 变化事件
     */
    handleTodoListChange(e) {
        if (e.target.classList.contains('todo-checkbox')) {
            const todoItem = e.target.closest('.todo-item');
            const todoId = todoItem.dataset.id;
            this.handleToggleTodo(todoId);
        }
    }

    /**
     * 处理切换待办事项状态
     * @param {string} todoId - 待办事项ID
     */
    async handleToggleTodo(todoId) {
        try {
            await performanceUtils.measureInteraction('toggle-todo', async () => {
                const updatedTodo = this.todoModel.toggleTodo(todoId);
                if (updatedTodo) {
                    const todoItem = this.container.querySelector(`[data-id="${todoId}"]`);
                    const checkbox = todoItem.querySelector('.todo-checkbox');
                    
                    // 添加切换动画
                    if (updatedTodo.completed) {
                        todoItem.classList.add('completing');
                        setTimeout(() => {
                            todoItem.classList.remove('completing');
                            todoItem.classList.add('completed');
                            checkbox.checked = true;
                        }, 250);
                    } else {
                        todoItem.classList.add('uncompleting');
                        setTimeout(() => {
                            todoItem.classList.remove('uncompleting', 'completed');
                            checkbox.checked = false;
                        }, 150);
                    }
                    
                    // 延迟更新列表以允许动画完成
                    setTimeout(() => {
                        performanceUtils.batchDOMUpdates(() => {
                            this.updateTodoList();
                            this.updateStats();
                        });
                    }, updatedTodo.completed ? 300 : 200);
                    
                    // 触发自定义事件
                    this.dispatchEvent('todoToggled', { 
                        id: todoId, 
                        completed: updatedTodo.completed 
                    });
                }
            });
        } catch (error) {
            this.showError('更新待办事项失败: ' + error.message);
        }
    }

    /**
     * 处理删除待办事项
     * @param {string} todoId - 待办事项ID
     */
    async handleDeleteTodo(todoId) {
        try {
            await performanceUtils.measureInteraction('delete-todo', async () => {
                const todoItem = this.container.querySelector(`[data-id="${todoId}"]`);
                
                // 添加删除动画
                todoItem.classList.add('deleting');
                
                // 等待动画完成后删除数据
                setTimeout(() => {
                    const success = this.todoModel.deleteTodo(todoId);
                    if (success) {
                        performanceUtils.batchDOMUpdates(() => {
                            this.updateTodoList();
                            this.updateStats();
                        });
                        
                        // 触发自定义事件
                        this.dispatchEvent('todoDeleted', { id: todoId });
                    }
                }, 300);
            });
        } catch (error) {
            this.showError('删除待办事项失败: ' + error.message);
        }
    }

    /**
     * 显示错误信息
     * @param {string} message - 错误信息
     */
    showError(message) {
        if (typeof errorHandler !== 'undefined') {
            errorHandler.showError(message);
        } else {
            console.error(message);
        }
    }

    /**
     * 触发自定义事件
     * @param {string} eventName - 事件名称
     * @param {Object} detail - 事件详情
     */
    dispatchEvent(eventName, detail) {
        const event = new CustomEvent(eventName, { detail });
        this.container.dispatchEvent(event);
    }

    /**
     * 格式化日期
     * @param {Date} date - 日期对象
     * @returns {string} 格式化后的日期字符串
     */
    formatDate(date) {
        const now = new Date();
        const diffTime = now - date;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) {
            return '今天';
        } else if (diffDays === 1) {
            return '昨天';
        } else if (diffDays < 7) {
            return `${diffDays}天前`;
        } else if (diffDays < 30) {
            return `${diffDays}天前`;
        } else {
            return date.toLocaleDateString('zh-CN', {
                month: 'short',
                day: 'numeric'
            });
        }
    }

    /**
     * HTML 转义
     * @param {string} text - 需要转义的文本
     * @returns {string} 转义后的文本
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * 刷新组件显示
     */
    refresh() {
        this.updateTodoList();
        this.updateStats();
    }

    /**
     * 销毁组件
     */
    destroy() {
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TodoComponent;
}