/**
 * @jest-environment jsdom
 */

const TodoModel = require('../renderer/js/TodoModel');
const TodoComponent = require('../renderer/js/TodoComponent');

// Mock DOM methods
Object.defineProperty(window, 'CustomEvent', {
    value: class CustomEvent extends Event {
        constructor(event, params) {
            super(event, params);
            this.detail = params.detail;
        }
    }
});

describe('TodoComponent', () => {
    let todoModel;
    let todoComponent;
    let container;

    beforeEach(() => {
        // Setup DOM
        document.body.innerHTML = '<div id="test-container"></div>';
        container = document.getElementById('test-container');
        
        // Create instances
        todoModel = new TodoModel();
        todoComponent = new TodoComponent('test-container', todoModel);
    });

    afterEach(() => {
        if (todoComponent) {
            todoComponent.destroy();
        }
        document.body.innerHTML = '';
    });

    describe('组件初始化', () => {
        test('应该成功创建TodoComponent实例', () => {
            expect(todoComponent).toBeInstanceOf(TodoComponent);
            expect(todoComponent.todoModel).toBe(todoModel);
            expect(todoComponent.container).toBe(container);
        });

        test('容器不存在时应该抛出错误', () => {
            expect(() => {
                new TodoComponent('non-existent-container', todoModel);
            }).toThrow('Container with id "non-existent-container" not found');
        });

        test('TodoModel未提供时应该抛出错误', () => {
            expect(() => {
                new TodoComponent('test-container', null);
            }).toThrow('TodoModel instance is required');
        });

        test('应该渲染完整的组件结构', () => {
            expect(container.querySelector('.todo-component')).toBeTruthy();
            expect(container.querySelector('#todo-input')).toBeTruthy();
            expect(container.querySelector('#add-todo-btn')).toBeTruthy();
            expect(container.querySelector('.todo-filters')).toBeTruthy();
            expect(container.querySelector('#todo-list')).toBeTruthy();
            expect(container.querySelector('#empty-state')).toBeTruthy();
        });
    });

    describe('添加待办事项交互', () => {
        test('点击添加按钮应该添加新的待办事项', () => {
            const input = container.querySelector('#todo-input');
            const addBtn = container.querySelector('#add-todo-btn');
            
            input.value = '测试任务';
            addBtn.click();
            
            expect(input.value).toBe('');
            expect(todoModel.getAllTodos()).toHaveLength(1);
            expect(todoModel.getAllTodos()[0].text).toBe('测试任务');
        });

        test('按Enter键应该添加新的待办事项', () => {
            const input = container.querySelector('#todo-input');
            
            input.value = '按Enter添加的任务';
            const enterEvent = new KeyboardEvent('keypress', { key: 'Enter' });
            input.dispatchEvent(enterEvent);
            
            expect(input.value).toBe('');
            expect(todoModel.getAllTodos()).toHaveLength(1);
            expect(todoModel.getAllTodos()[0].text).toBe('按Enter添加的任务');
        });

        test('空输入不应该添加待办事项', () => {
            const input = container.querySelector('#todo-input');
            const addBtn = container.querySelector('#add-todo-btn');
            
            input.value = '   ';
            addBtn.click();
            
            expect(todoModel.getAllTodos()).toHaveLength(0);
        });

        test('输入内容时应该更新添加按钮状态', () => {
            const input = container.querySelector('#todo-input');
            const addBtn = container.querySelector('#add-todo-btn');
            
            // 初始状态应该是禁用的
            expect(addBtn.classList.contains('disabled')).toBe(true);
            
            // 输入内容后应该启用
            input.value = '测试';
            input.dispatchEvent(new Event('input'));
            expect(addBtn.classList.contains('disabled')).toBe(false);
            
            // 清空内容后应该禁用
            input.value = '';
            input.dispatchEvent(new Event('input'));
            expect(addBtn.classList.contains('disabled')).toBe(true);
        });

        test('添加待办事项应该触发自定义事件', () => {
            const input = container.querySelector('#todo-input');
            const addBtn = container.querySelector('#add-todo-btn');
            let eventFired = false;
            let eventDetail = null;
            
            container.addEventListener('todoAdded', (e) => {
                eventFired = true;
                eventDetail = e.detail;
            });
            
            input.value = '测试任务';
            addBtn.click();
            
            expect(eventFired).toBe(true);
            expect(eventDetail.text).toBe('测试任务');
        });
    });

    describe('待办事项状态切换交互', () => {
        let todoId;

        beforeEach(() => {
            const todo = todoModel.createTodo('测试任务');
            todoId = todo.id;
            todoComponent.refresh();
        });

        test('点击复选框应该切换完成状态', () => {
            const checkbox = container.querySelector('.todo-checkbox');
            
            expect(checkbox.checked).toBe(false);
            checkbox.click();
            
            const updatedTodo = todoModel.getTodoById(todoId);
            expect(updatedTodo.completed).toBe(true);
        });

        test('切换状态应该更新UI显示', () => {
            const checkbox = container.querySelector('.todo-checkbox');
            const todoItem = container.querySelector('.todo-item');
            
            checkbox.click();
            
            expect(todoItem.classList.contains('completed')).toBe(true);
            expect(checkbox.checked).toBe(true);
        });

        test('切换状态应该触发自定义事件', () => {
            const checkbox = container.querySelector('.todo-checkbox');
            let eventFired = false;
            let eventDetail = null;
            
            container.addEventListener('todoToggled', (e) => {
                eventFired = true;
                eventDetail = e.detail;
            });
            
            checkbox.click();
            
            expect(eventFired).toBe(true);
            expect(eventDetail.id).toBe(todoId);
            expect(eventDetail.completed).toBe(true);
        });
    });

    describe('删除待办事项交互', () => {
        let todoId;

        beforeEach(() => {
            const todo = todoModel.createTodo('要删除的任务');
            todoId = todo.id;
            todoComponent.refresh();
        });

        test('点击删除按钮应该删除待办事项', () => {
            const deleteBtn = container.querySelector('.todo-delete-btn');
            
            deleteBtn.click();
            
            expect(todoModel.getTodoById(todoId)).toBeNull();
            expect(todoModel.getAllTodos()).toHaveLength(0);
        });

        test('删除待办事项应该更新UI显示', () => {
            // 验证初始状态
            expect(container.querySelector('.todo-item')).not.toBeNull();
            expect(todoModel.getAllTodos()).toHaveLength(1);
            
            // 直接删除数据
            const success = todoModel.deleteTodo(todoId);
            expect(success).toBe(true);
            expect(todoModel.getAllTodos()).toHaveLength(0);
            
            // 重新渲染整个组件来确保UI更新
            todoComponent.render();
            
            // 验证UI已更新
            expect(container.querySelector('.todo-item')).toBeNull();
            expect(container.querySelector('#empty-state').style.display).toBe('flex');
        });

        test('删除待办事项应该触发自定义事件', () => {
            const deleteBtn = container.querySelector('.todo-delete-btn');
            let eventFired = false;
            let eventDetail = null;
            
            container.addEventListener('todoDeleted', (e) => {
                eventFired = true;
                eventDetail = e.detail;
            });
            
            deleteBtn.click();
            
            expect(eventFired).toBe(true);
            expect(eventDetail.id).toBe(todoId);
        });
    });

    describe('过滤器交互', () => {
        beforeEach(() => {
            // 添加测试数据
            const todo1 = todoModel.createTodo('未完成任务1');
            const todo2 = todoModel.createTodo('未完成任务2');
            const todo3 = todoModel.createTodo('已完成任务');
            todoModel.toggleTodo(todo3.id);
            todoComponent.refresh();
        });

        test('点击"全部"过滤器应该显示所有待办事项', () => {
            const allFilter = container.querySelector('[data-filter="all"]');
            allFilter.click();
            
            const todoItems = container.querySelectorAll('.todo-item');
            expect(todoItems).toHaveLength(3);
        });

        test('点击"待完成"过滤器应该只显示未完成的待办事项', () => {
            const pendingFilter = container.querySelector('[data-filter="pending"]');
            pendingFilter.click();
            
            const todoItems = container.querySelectorAll('.todo-item');
            expect(todoItems).toHaveLength(2);
            
            todoItems.forEach(item => {
                expect(item.classList.contains('completed')).toBe(false);
            });
        });

        test('点击"已完成"过滤器应该只显示已完成的待办事项', () => {
            const completedFilter = container.querySelector('[data-filter="completed"]');
            completedFilter.click();
            
            const todoItems = container.querySelectorAll('.todo-item');
            expect(todoItems).toHaveLength(1);
            expect(todoItems[0].classList.contains('completed')).toBe(true);
        });

        test('过滤器按钮应该正确显示激活状态', () => {
            const pendingFilter = container.querySelector('[data-filter="pending"]');
            const allFilter = container.querySelector('[data-filter="all"]');
            
            pendingFilter.click();
            
            expect(pendingFilter.classList.contains('active')).toBe(true);
            expect(allFilter.classList.contains('active')).toBe(false);
        });

        test('过滤器计数应该正确显示', () => {
            const allCount = container.querySelector('#all-count');
            const pendingCount = container.querySelector('#pending-count');
            const completedCount = container.querySelector('#completed-count');
            
            expect(allCount.textContent).toBe('3');
            expect(pendingCount.textContent).toBe('2');
            expect(completedCount.textContent).toBe('1');
        });
    });

    describe('清空已完成待办事项交互', () => {
        beforeEach(() => {
            // 添加测试数据
            const todo1 = todoModel.createTodo('未完成任务');
            const todo2 = todoModel.createTodo('已完成任务1');
            const todo3 = todoModel.createTodo('已完成任务2');
            todoModel.toggleTodo(todo2.id);
            todoModel.toggleTodo(todo3.id);
            todoComponent.refresh();
        });

        test('有已完成任务时应该显示清空按钮', () => {
            const clearBtn = container.querySelector('#clear-completed-btn');
            expect(clearBtn.style.display).not.toBe('none');
        });

        test('点击清空按钮应该删除所有已完成的待办事项', () => {
            const clearBtn = container.querySelector('#clear-completed-btn');
            
            clearBtn.click();
            
            const remainingTodos = todoModel.getAllTodos();
            expect(remainingTodos).toHaveLength(1);
            expect(remainingTodos[0].completed).toBe(false);
        });

        test('清空已完成待办事项应该触发自定义事件', () => {
            const clearBtn = container.querySelector('#clear-completed-btn');
            let eventFired = false;
            let eventDetail = null;
            
            container.addEventListener('todosCleared', (e) => {
                eventFired = true;
                eventDetail = e.detail;
            });
            
            clearBtn.click();
            
            expect(eventFired).toBe(true);
            expect(eventDetail.count).toBe(2);
        });

        test('清空后应该隐藏清空按钮', () => {
            const clearBtn = container.querySelector('#clear-completed-btn');
            
            clearBtn.click();
            
            expect(clearBtn.style.display).toBe('none');
        });
    });

    describe('空状态显示', () => {
        test('没有待办事项时应该显示空状态', () => {
            const emptyState = container.querySelector('#empty-state');
            const todoList = container.querySelector('#todo-list');
            
            expect(emptyState.style.display).not.toBe('none');
            expect(todoList.style.display).toBe('none');
        });

        test('有待办事项时应该隐藏空状态', () => {
            todoModel.createTodo('测试任务');
            todoComponent.refresh();
            
            const emptyState = container.querySelector('#empty-state');
            const todoList = container.querySelector('#todo-list');
            
            expect(emptyState.style.display).toBe('none');
            expect(todoList.style.display).toBe('block');
        });

        test('不同过滤器下应该显示相应的空状态文本', () => {
            const todo = todoModel.createTodo('测试任务');
            todoModel.toggleTodo(todo.id);
            todoComponent.setFilter('pending');
            
            const emptyText = container.querySelector('.empty-text');
            const emptySubtext = container.querySelector('.empty-subtext');
            
            expect(emptyText.textContent).toBe('没有待完成的任务');
            expect(emptySubtext.textContent).toBe('所有任务都已完成！');
        });
    });

    describe('UI 更新和刷新', () => {
        test('refresh方法应该更新所有UI元素', () => {
            // 直接修改模型数据
            todoModel.createTodo('直接添加的任务');
            
            // 调用refresh更新UI
            todoComponent.refresh();
            
            const todoItems = container.querySelectorAll('.todo-item');
            expect(todoItems).toHaveLength(1);
            
            const allCount = container.querySelector('#all-count');
            expect(allCount.textContent).toBe('1');
        });

        test('统计信息应该实时更新', () => {
            const todo1 = todoModel.createTodo('任务1');
            const todo2 = todoModel.createTodo('任务2');
            todoComponent.refresh();
            
            let allCount = container.querySelector('#all-count');
            let pendingCount = container.querySelector('#pending-count');
            let completedCount = container.querySelector('#completed-count');
            
            expect(allCount.textContent).toBe('2');
            expect(pendingCount.textContent).toBe('2');
            expect(completedCount.textContent).toBe('0');
            
            // 完成一个任务
            todoModel.toggleTodo(todo1.id);
            todoComponent.refresh();
            
            allCount = container.querySelector('#all-count');
            pendingCount = container.querySelector('#pending-count');
            completedCount = container.querySelector('#completed-count');
            
            expect(allCount.textContent).toBe('2');
            expect(pendingCount.textContent).toBe('1');
            expect(completedCount.textContent).toBe('1');
        });
    });

    describe('错误处理', () => {
        test('模型操作失败时应该处理错误', () => {
            // Mock console.error to capture error messages
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
            
            // Mock todoModel.createTodo to throw an error
            jest.spyOn(todoModel, 'createTodo').mockImplementation(() => {
                throw new Error('创建失败');
            });
            
            const input = container.querySelector('#todo-input');
            const addBtn = container.querySelector('#add-todo-btn');
            
            input.value = '测试任务';
            addBtn.click();
            
            expect(consoleSpy).toHaveBeenCalledWith('添加待办事项失败: 创建失败');
            
            consoleSpy.mockRestore();
        });
    });

    describe('辅助方法', () => {
        test('formatDate应该正确格式化日期', () => {
            const today = new Date();
            const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
            const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
            
            expect(todoComponent.formatDate(today)).toBe('今天');
            expect(todoComponent.formatDate(yesterday)).toBe('昨天');
            expect(todoComponent.formatDate(weekAgo)).toContain('天前');
        });

        test('escapeHtml应该正确转义HTML字符', () => {
            const htmlString = '<script>alert("xss")</script>';
            const escaped = todoComponent.escapeHtml(htmlString);
            
            expect(escaped).toBe('&lt;script&gt;alert("xss")&lt;/script&gt;');
        });
    });
});