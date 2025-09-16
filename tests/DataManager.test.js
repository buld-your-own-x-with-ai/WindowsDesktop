/**
 * DataManager 单元测试
 */
const DataManager = require('../src/DataManager');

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

describe('DataManager', () => {
    let dataManager;
    let mockStore;

    beforeEach(() => {
        // 清除所有模拟调用
        jest.clearAllMocks();
        
        dataManager = new DataManager();
        mockStore = dataManager.store;
    });

    describe('构造函数', () => {
        test('应该正确初始化 DataManager', () => {
            expect(dataManager).toBeInstanceOf(DataManager);
            expect(dataManager.store).toBeDefined();
        });
    });

    describe('saveTodos', () => {
        test('应该成功保存有效的待办事项数组', async () => {
            const todos = [
                {
                    id: 'todo_1',
                    text: '测试待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ];

            const result = await dataManager.saveTodos(todos);

            expect(result).toBe(true);
            expect(mockStore.set).toHaveBeenCalledWith('todos', todos);
            expect(mockStore.set).toHaveBeenCalledWith('lastSaved', expect.any(String));
        });

        test('应该拒绝非数组格式的数据', async () => {
            await expect(dataManager.saveTodos('not an array')).rejects.toThrow('待办事项数据必须是数组格式');
        });

        test('应该验证待办事项数据格式', async () => {
            const invalidTodos = [
                {
                    // 缺少 id
                    text: '测试待办事项',
                    completed: false
                }
            ];

            await expect(dataManager.saveTodos(invalidTodos)).rejects.toThrow('待办事项必须有有效的ID');
        });

        test('应该处理存储错误', async () => {
            mockStore.set.mockImplementation(() => {
                throw new Error('存储错误');
            });

            const todos = [
                {
                    id: 'todo_1',
                    text: '测试待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ];

            await expect(dataManager.saveTodos(todos)).rejects.toThrow('数据保存失败');
        });
    });

    describe('loadTodos', () => {
        test('应该成功加载待办事项', async () => {
            const todos = [
                {
                    id: 'todo_1',
                    text: '测试待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ];

            mockStore.get.mockReturnValue(todos);

            const result = await dataManager.loadTodos();

            expect(result).toEqual(todos);
            expect(mockStore.get).toHaveBeenCalledWith('todos', []);
        });

        test('应该在没有数据时返回空数组', async () => {
            mockStore.get.mockReturnValue([]);

            const result = await dataManager.loadTodos();

            expect(result).toEqual([]);
        });

        test('应该在加载错误时返回空数组', async () => {
            mockStore.get.mockImplementation(() => {
                throw new Error('加载错误');
            });

            const result = await dataManager.loadTodos();

            expect(result).toEqual([]);
        });
    });

    describe('updateTodo', () => {
        test('应该成功更新存在的待办事项', async () => {
            const todos = [
                {
                    id: 'todo_1',
                    text: '原始待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ];

            mockStore.get.mockReturnValue(todos);

            const updateData = { text: '更新后的待办事项', completed: true };
            const result = await dataManager.updateTodo('todo_1', updateData);

            expect(result).toBe(true);
            expect(mockStore.set).toHaveBeenCalledWith('todos', [
                {
                    id: 'todo_1',
                    text: '更新后的待办事项',
                    completed: true,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ]);
        });

        test('应该在待办事项不存在时抛出错误', async () => {
            mockStore.get.mockReturnValue([]);

            await expect(dataManager.updateTodo('nonexistent', {})).rejects.toThrow('未找到ID为 nonexistent 的待办事项');
        });
    });

    describe('saveSettings 和 loadSettings', () => {
        test('应该成功保存和加载设置', async () => {
            const settings = {
                opacity: 0.8,
                position: { x: 200, y: 300 }
            };

            // 保存设置
            const saveResult = await dataManager.saveSettings(settings);
            expect(saveResult).toBe(true);

            // 模拟加载设置
            mockStore.get.mockReturnValue(settings);
            const loadResult = await dataManager.loadSettings();
            expect(loadResult).toEqual(settings);
        });

        test('应该在加载设置失败时返回默认设置', async () => {
            mockStore.get.mockImplementation(() => {
                throw new Error('加载错误');
            });

            const result = await dataManager.loadSettings();

            expect(result).toEqual({
                opacity: 0.9,
                position: { x: 100, y: 100 },
                isVisible: true
            });
        });
    });

    describe('getLastSavedTime', () => {
        test('应该返回最后保存时间', async () => {
            const timestamp = '2023-01-01T12:00:00.000Z';
            mockStore.get.mockReturnValue(timestamp);

            const result = await dataManager.getLastSavedTime();

            expect(result).toBe(timestamp);
            expect(mockStore.get).toHaveBeenCalledWith('lastSaved', null);
        });

        test('应该在获取时间失败时返回 null', async () => {
            mockStore.get.mockImplementation(() => {
                throw new Error('获取错误');
            });

            const result = await dataManager.getLastSavedTime();

            expect(result).toBeNull();
        });
    });

    describe('clearAllData', () => {
        test('应该成功清空所有数据', async () => {
            const result = await dataManager.clearAllData();

            expect(result).toBe(true);
            expect(mockStore.clear).toHaveBeenCalled();
        });

        test('应该处理清空数据时的错误', async () => {
            mockStore.clear.mockImplementation(() => {
                throw new Error('清空错误');
            });

            await expect(dataManager.clearAllData()).rejects.toThrow('清空数据失败');
        });
    });

    describe('validateTodosData', () => {
        test('应该验证有效的待办事项数据', () => {
            const validTodos = [
                {
                    id: 'todo_1',
                    text: '测试待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ];

            const result = dataManager.validateTodosData(validTodos);

            expect(result).toEqual(validTodos);
        });

        test('应该拒绝缺少必需字段的数据', () => {
            const invalidTodos = [
                {
                    text: '测试待办事项',
                    completed: false
                }
            ];

            expect(() => dataManager.validateTodosData(invalidTodos)).toThrow('待办事项必须有有效的ID');
        });

        test('应该修复无效的日期格式', () => {
            const todosWithInvalidDates = [
                {
                    id: 'todo_1',
                    text: '测试待办事项',
                    completed: false,
                    createdAt: 'invalid-date',
                    completedAt: 'invalid-date'
                }
            ];

            const result = dataManager.validateTodosData(todosWithInvalidDates);

            expect(result[0].createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
            expect(result[0].completedAt).toBeNull();
        });
    });

    describe('isValidISODate', () => {
        test('应该验证有效的ISO日期字符串', () => {
            expect(dataManager.isValidISODate('2023-01-01T00:00:00.000Z')).toBe(true);
        });

        test('应该拒绝无效的日期字符串', () => {
            expect(dataManager.isValidISODate('invalid-date')).toBe(false);
            expect(dataManager.isValidISODate(null)).toBe(false);
            expect(dataManager.isValidISODate(123)).toBe(false);
        });
    });

    describe('isStorageAvailable', () => {
        test('应该检测存储可用性', async () => {
            const result = await dataManager.isStorageAvailable();

            expect(result).toBe(true);
            expect(mockStore.set).toHaveBeenCalled();
            expect(mockStore.get).toHaveBeenCalled();
            expect(mockStore.delete).toHaveBeenCalled();
        });

        test('应该在存储不可用时返回 false', async () => {
            mockStore.set.mockImplementation(() => {
                throw new Error('存储错误');
            });

            const result = await dataManager.isStorageAvailable();

            expect(result).toBe(false);
        });
    });

    describe('getStorePath', () => {
        test('应该返回存储文件路径', () => {
            const path = dataManager.getStorePath();

            expect(path).toBe('/mock/path/to/store.json');
        });
    });
});