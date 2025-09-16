const TodoModel = require('../renderer/js/TodoModel');

describe('TodoModel', () => {
    let todoModel;

    beforeEach(() => {
        todoModel = new TodoModel();
    });

    describe('创建待办事项', () => {
        test('应该成功创建新的待办事项', () => {
            const text = '完成项目文档';
            const todo = todoModel.createTodo(text);

            expect(todo).toHaveProperty('id');
            expect(todo.text).toBe(text);
            expect(todo.completed).toBe(false);
            expect(todo.createdAt).toBeInstanceOf(Date);
            expect(todo.completedAt).toBeNull();
        });

        test('应该为每个待办事项生成唯一ID', () => {
            const todo1 = todoModel.createTodo('任务1');
            const todo2 = todoModel.createTodo('任务2');

            expect(todo1.id).not.toBe(todo2.id);
        });

        test('应该拒绝空的待办事项内容', () => {
            expect(() => todoModel.createTodo('')).toThrow('待办事项内容不能为空');
            expect(() => todoModel.createTodo('   ')).toThrow('待办事项内容不能为空');
            expect(() => todoModel.createTodo(null)).toThrow('待办事项内容不能为空');
        });

        test('应该自动去除待办事项内容的前后空格', () => {
            const todo = todoModel.createTodo('  测试任务  ');
            expect(todo.text).toBe('测试任务');
        });
    });

    describe('获取待办事项', () => {
        beforeEach(() => {
            todoModel.createTodo('任务1');
            todoModel.createTodo('任务2');
        });

        test('应该返回所有待办事项', () => {
            const todos = todoModel.getAllTodos();
            expect(todos).toHaveLength(2);
            expect(todos[0].text).toBe('任务1');
            expect(todos[1].text).toBe('任务2');
        });

        test('应该根据ID获取特定待办事项', () => {
            const allTodos = todoModel.getAllTodos();
            const todo = todoModel.getTodoById(allTodos[0].id);

            expect(todo).not.toBeNull();
            expect(todo.text).toBe('任务1');
        });

        test('获取不存在的待办事项应该返回null', () => {
            const todo = todoModel.getTodoById('不存在的ID');
            expect(todo).toBeNull();
        });

        test('应该返回数据的副本而不是原始引用', () => {
            const todos = todoModel.getAllTodos();
            todos[0].text = '修改后的文本';

            const originalTodos = todoModel.getAllTodos();
            expect(originalTodos[0].text).toBe('任务1');
        });
    });

    describe('更新待办事项', () => {
        let todoId;

        beforeEach(() => {
            const todo = todoModel.createTodo('原始任务');
            todoId = todo.id;
        });

        test('应该成功更新待办事项文本', () => {
            const updatedTodo = todoModel.updateTodo(todoId, { text: '更新后的任务' });

            expect(updatedTodo).not.toBeNull();
            expect(updatedTodo.text).toBe('更新后的任务');
        });

        test('应该成功更新待办事项完成状态', () => {
            const updatedTodo = todoModel.updateTodo(todoId, { completed: true });

            expect(updatedTodo.completed).toBe(true);
            expect(updatedTodo.completedAt).toBeInstanceOf(Date);
        });

        test('从完成状态改为未完成应该清除完成时间', () => {
            todoModel.updateTodo(todoId, { completed: true });
            const updatedTodo = todoModel.updateTodo(todoId, { completed: false });

            expect(updatedTodo.completed).toBe(false);
            expect(updatedTodo.completedAt).toBeNull();
        });

        test('更新不存在的待办事项应该返回null', () => {
            const result = todoModel.updateTodo('不存在的ID', { text: '新文本' });
            expect(result).toBeNull();
        });

        test('应该拒绝空的文本更新', () => {
            expect(() => todoModel.updateTodo(todoId, { text: '' })).toThrow('待办事项内容不能为空');
        });
    });

    describe('删除待办事项', () => {
        let todoId;

        beforeEach(() => {
            const todo = todoModel.createTodo('要删除的任务');
            todoId = todo.id;
        });

        test('应该成功删除待办事项', () => {
            const result = todoModel.deleteTodo(todoId);
            expect(result).toBe(true);

            const todo = todoModel.getTodoById(todoId);
            expect(todo).toBeNull();
        });

        test('删除不存在的待办事项应该返回false', () => {
            const result = todoModel.deleteTodo('不存在的ID');
            expect(result).toBe(false);
        });

        test('删除后应该减少待办事项总数', () => {
            expect(todoModel.getAllTodos()).toHaveLength(1);
            todoModel.deleteTodo(todoId);
            expect(todoModel.getAllTodos()).toHaveLength(0);
        });
    });

    describe('切换待办事项状态', () => {
        let todoId;

        beforeEach(() => {
            const todo = todoModel.createTodo('切换状态的任务');
            todoId = todo.id;
        });

        test('应该将未完成的任务标记为完成', () => {
            const updatedTodo = todoModel.toggleTodo(todoId);

            expect(updatedTodo.completed).toBe(true);
            expect(updatedTodo.completedAt).toBeInstanceOf(Date);
        });

        test('应该将完成的任务标记为未完成', () => {
            todoModel.toggleTodo(todoId); // 先标记为完成
            const updatedTodo = todoModel.toggleTodo(todoId); // 再标记为未完成

            expect(updatedTodo.completed).toBe(false);
            expect(updatedTodo.completedAt).toBeNull();
        });

        test('切换不存在的待办事项应该返回null', () => {
            const result = todoModel.toggleTodo('不存在的ID');
            expect(result).toBeNull();
        });
    });

    describe('筛选待办事项', () => {
        beforeEach(() => {
            const todo1 = todoModel.createTodo('未完成任务1');
            const todo2 = todoModel.createTodo('未完成任务2');
            const todo3 = todoModel.createTodo('已完成任务');
            todoModel.toggleTodo(todo3.id);
        });

        test('应该获取所有已完成的待办事项', () => {
            const completedTodos = todoModel.getCompletedTodos();
            expect(completedTodos).toHaveLength(1);
            expect(completedTodos[0].text).toBe('已完成任务');
            expect(completedTodos[0].completed).toBe(true);
        });

        test('应该获取所有未完成的待办事项', () => {
            const pendingTodos = todoModel.getPendingTodos();
            expect(pendingTodos).toHaveLength(2);
            expect(pendingTodos.every(todo => !todo.completed)).toBe(true);
        });
    });

    describe('清空已完成的待办事项', () => {
        beforeEach(() => {
            const todo1 = todoModel.createTodo('任务1');
            const todo2 = todoModel.createTodo('任务2');
            const todo3 = todoModel.createTodo('任务3');
            todoModel.toggleTodo(todo1.id);
            todoModel.toggleTodo(todo3.id);
        });

        test('应该删除所有已完成的待办事项', () => {
            const deletedCount = todoModel.clearCompletedTodos();
            expect(deletedCount).toBe(2);

            const remainingTodos = todoModel.getAllTodos();
            expect(remainingTodos).toHaveLength(1);
            expect(remainingTodos[0].text).toBe('任务2');
        });
    });

    describe('数据持久化', () => {
        test('应该正确加载待办事项数据', () => {
            const testData = [
                {
                    id: 'todo_1_123456',
                    text: '测试任务',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ];

            todoModel.loadTodos(testData);
            const todos = todoModel.getAllTodos();

            expect(todos).toHaveLength(1);
            expect(todos[0].text).toBe('测试任务');
            expect(todos[0].createdAt).toBeInstanceOf(Date);
        });

        test('应该返回可序列化的数据', () => {
            todoModel.createTodo('测试任务');
            const serializableData = todoModel.getSerializableData();

            expect(serializableData).toHaveLength(1);
            expect(typeof serializableData[0].createdAt).toBe('string');
            expect(serializableData[0].completedAt).toBeNull();
        });

        test('加载无效数据应该抛出错误', () => {
            expect(() => todoModel.loadTodos('无效数据')).toThrow('待办事项数据必须是数组格式');
        });
    });
});