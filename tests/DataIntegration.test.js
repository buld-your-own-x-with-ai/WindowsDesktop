/**
 * 数据持久化集成测试
 */
const DataManager = require('../src/DataManager');
const TodoModel = require('../renderer/js/TodoModel');

// Mock electron-store
jest.mock('electron-store', () => {
    return jest.fn().mockImplementation(() => {
        const store = new Map();
        return {
            get: jest.fn((key, defaultValue) => store.get(key) ?? defaultValue),
            set: jest.fn((key, value) => store.set(key, value)),
            delete: jest.fn((key) => store.delete(key)),
            clear: jest.fn(() => store.clear()),
            path: '/mock/path/to/store.json'
        };
    });
});

describe('数据持久化集成测试', () => {
    let dataManager;
    let todoModel;
    let mockStore;

    beforeEach(() => {
        jest.clearAllMocks();
        
        dataManager = new DataManager();
        todoModel = new TodoModel();
        mockStore = dataManager.store;
    });

    describe('TodoModel 与 DataManager 集成', () => {
        test('应该能够保存和加载待办事项数据', async () => {
            // 创建一些测试数据
            const todo1 = todoModel.createTodo('测试待办事项 1');
            const todo2 = todoModel.createTodo('测试待办事项 2');
            todoModel.toggleTodo(todo2.id); // 标记第二个为已完成

            // 获取可序列化的数据
            const serializableData = todoModel.getSerializableData();

            // 保存数据
            const saveResult = await dataManager.saveTodos(serializableData);
            expect(saveResult).toBe(true);

            // 验证数据已保存
            expect(mockStore.set).toHaveBeenCalledWith('todos', serializableData);

            // 模拟从存储加载数据
            mockStore.get.mockReturnValue(serializableData);
            const loadedData = await dataManager.loadTodos();

            // 创建新的 TodoModel 并加载数据
            const newTodoModel = new TodoModel();
            newTodoModel.loadTodos(loadedData);

            // 验证数据完整性
            const allTodos = newTodoModel.getAllTodos();
            expect(allTodos).toHaveLength(2);
            expect(allTodos[0].text).toBe('测试待办事项 1');
            expect(allTodos[0].completed).toBe(false);
            expect(allTodos[1].text).toBe('测试待办事项 2');
            expect(allTodos[1].completed).toBe(true);
        });

        test('应该正确处理日期序列化和反序列化', async () => {
            // 创建待办事项并完成它
            const todo = todoModel.createTodo('测试日期序列化');
            const completedTodo = todoModel.toggleTodo(todo.id);

            // 保存数据
            const serializableData = todoModel.getSerializableData();
            await dataManager.saveTodos(serializableData);

            // 模拟加载数据
            mockStore.get.mockReturnValue(serializableData);
            const loadedData = await dataManager.loadTodos();

            // 加载到新的模型
            const newTodoModel = new TodoModel();
            newTodoModel.loadTodos(loadedData);

            const loadedTodo = newTodoModel.getTodoById(todo.id);
            expect(loadedTodo).toBeTruthy();
            expect(loadedTodo.createdAt).toBeInstanceOf(Date);
            expect(loadedTodo.completedAt).toBeInstanceOf(Date);
            expect(loadedTodo.completed).toBe(true);
        });

        test('应该处理空数据的情况', async () => {
            // 模拟空存储
            mockStore.get.mockReturnValue([]);
            const loadedData = await dataManager.loadTodos();

            const newTodoModel = new TodoModel();
            newTodoModel.loadTodos(loadedData);

            expect(newTodoModel.getAllTodos()).toHaveLength(0);
        });

        test('应该处理损坏的数据', async () => {
            // 模拟损坏的数据
            const corruptedData = [
                {
                    id: 'todo_1',
                    text: '正常的待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z'
                },
                {
                    // 缺少必需字段
                    text: '损坏的待办事项',
                    completed: false
                }
            ];

            mockStore.get.mockReturnValue(corruptedData);

            // 加载损坏的数据应该返回空数组（因为验证失败）
            const result = await dataManager.loadTodos();
            expect(result).toEqual([]);
        });
    });

    describe('数据同步场景', () => {
        test('应该支持增量更新', async () => {
            // 初始数据
            const todo1 = todoModel.createTodo('待办事项 1');
            const todo2 = todoModel.createTodo('待办事项 2');

            let serializableData = todoModel.getSerializableData();
            await dataManager.saveTodos(serializableData);

            // 更新一个待办事项
            todoModel.toggleTodo(todo1.id);
            serializableData = todoModel.getSerializableData();
            await dataManager.saveTodos(serializableData);

            // 验证更新被保存
            expect(mockStore.set).toHaveBeenCalledTimes(4); // 2次todos + 2次lastSaved
        });

        test('应该处理并发操作', async () => {
            const todo = todoModel.createTodo('并发测试待办事项');
            const serializableData = todoModel.getSerializableData();

            // 模拟并发保存操作
            const savePromises = [
                dataManager.saveTodos(serializableData),
                dataManager.saveTodos(serializableData),
                dataManager.saveTodos(serializableData)
            ];

            const results = await Promise.all(savePromises);
            expect(results.every(result => result === true)).toBe(true);
        });
    });

    describe('错误处理', () => {
        test('应该处理存储写入失败', async () => {
            mockStore.set.mockImplementation(() => {
                throw new Error('存储写入失败');
            });

            const todo = todoModel.createTodo('测试待办事项');
            const serializableData = todoModel.getSerializableData();

            await expect(dataManager.saveTodos(serializableData)).rejects.toThrow('数据保存失败');
        });

        test('应该处理存储读取失败', async () => {
            mockStore.get.mockImplementation(() => {
                throw new Error('存储读取失败');
            });

            // 加载失败时应该返回空数组而不是抛出错误
            const result = await dataManager.loadTodos();
            expect(result).toEqual([]);
        });

        test('应该验证数据完整性', async () => {
            const invalidData = [
                {
                    // 缺少 id
                    text: '无效的待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z'
                }
            ];

            await expect(dataManager.saveTodos(invalidData)).rejects.toThrow('待办事项必须有有效的ID');
        });
    });

    describe('性能测试', () => {
        test('应该能处理大量数据', async () => {
            // 创建大量待办事项
            const largeTodoCount = 1000;
            for (let i = 0; i < largeTodoCount; i++) {
                todoModel.createTodo(`待办事项 ${i + 1}`);
            }

            const serializableData = todoModel.getSerializableData();
            expect(serializableData).toHaveLength(largeTodoCount);

            // 测试保存性能
            const startTime = Date.now();
            const saveResult = await dataManager.saveTodos(serializableData);
            const saveTime = Date.now() - startTime;

            expect(saveResult).toBe(true);
            expect(saveTime).toBeLessThan(1000); // 应该在1秒内完成

            // 测试加载性能
            mockStore.get.mockReturnValue(serializableData);
            const loadStartTime = Date.now();
            const loadedData = await dataManager.loadTodos();
            const loadTime = Date.now() - loadStartTime;

            expect(loadedData).toHaveLength(largeTodoCount);
            expect(loadTime).toBeLessThan(1000); // 应该在1秒内完成
        });
    });

    describe('数据迁移和兼容性', () => {
        test('应该处理旧版本数据格式', async () => {
            // 模拟旧版本数据（可能缺少某些字段）
            const oldFormatData = [
                {
                    id: 'todo_1',
                    text: '旧格式待办事项',
                    completed: false
                    // 缺少 createdAt 和 completedAt
                }
            ];

            mockStore.get.mockReturnValue(oldFormatData);
            const loadedData = await dataManager.loadTodos();

            expect(loadedData).toHaveLength(1);
            expect(loadedData[0].createdAt).toBeDefined();
            expect(loadedData[0].completedAt).toBeNull();
        });

        test('应该修复无效的日期格式', async () => {
            const dataWithInvalidDates = [
                {
                    id: 'todo_1',
                    text: '无效日期待办事项',
                    completed: false,
                    createdAt: 'invalid-date',
                    completedAt: 'also-invalid'
                }
            ];

            mockStore.get.mockReturnValue(dataWithInvalidDates);
            const loadedData = await dataManager.loadTodos();

            expect(loadedData).toHaveLength(1);
            expect(loadedData[0].createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
            expect(loadedData[0].completedAt).toBeNull();
        });
    });
});