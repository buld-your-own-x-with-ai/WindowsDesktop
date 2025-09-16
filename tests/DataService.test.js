/**
 * DataService 单元测试
 */

// Mock the global window object and electronAPI
global.window = {
    electronAPI: {
        isStorageAvailable: jest.fn(),
        saveTodos: jest.fn(),
        loadTodos: jest.fn(),
        updateTodo: jest.fn(),
        saveSettings: jest.fn(),
        loadSettings: jest.fn()
    }
};

const DataService = require('../renderer/js/DataService');

describe('DataService', () => {
    let dataService;
    let mockElectronAPI;

    beforeEach(() => {
        jest.clearAllMocks();
        
        // Reset the global window.electronAPI to the original mock
        global.window.electronAPI = {
            isStorageAvailable: jest.fn(),
            saveTodos: jest.fn(),
            loadTodos: jest.fn(),
            updateTodo: jest.fn(),
            saveSettings: jest.fn(),
            loadSettings: jest.fn()
        };
        
        mockElectronAPI = global.window.electronAPI;
        dataService = new DataService();
    });

    describe('初始化', () => {
        test('应该正确初始化 DataService', async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);

            const result = await dataService.initialize();

            expect(result).toBe(true);
            expect(dataService.isStorageAvailable()).toBe(true);
            expect(mockElectronAPI.isStorageAvailable).toHaveBeenCalled();
        });

        test('应该处理初始化失败的情况', async () => {
            mockElectronAPI.isStorageAvailable.mockRejectedValue(new Error('初始化失败'));

            const result = await dataService.initialize();

            expect(result).toBe(false);
            expect(dataService.isStorageAvailable()).toBe(false);
        });

        test('应该在没有 electronAPI 时正确处理', async () => {
            global.window.electronAPI = null;
            
            const result = await dataService.initialize();

            expect(result).toBe(true);
            expect(dataService.isStorageAvailable()).toBe(false);
        });
    });

    describe('保存待办事项', () => {
        beforeEach(async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);
            await dataService.initialize();
        });

        test('应该成功保存待办事项', async () => {
            const todos = [
                {
                    id: 'todo_1',
                    text: '测试待办事项',
                    completed: false,
                    createdAt: '2023-01-01T00:00:00.000Z',
                    completedAt: null
                }
            ];

            mockElectronAPI.saveTodos.mockResolvedValue(true);

            const result = await dataService.saveTodos(todos, true); // 立即保存

            expect(result).toBe(true);
            expect(mockElectronAPI.saveTodos).toHaveBeenCalledWith(todos);
        });

        test('应该在存储不可用时返回 false', async () => {
            dataService.storageAvailable = false;

            const result = await dataService.saveTodos([]);

            expect(result).toBe(false);
            expect(mockElectronAPI.saveTodos).not.toHaveBeenCalled();
        });

        test('应该处理保存错误', async () => {
            mockElectronAPI.saveTodos.mockRejectedValue(new Error('保存失败'));

            const result = await dataService.saveTodos([]);

            expect(result).toBe(false);
        });

        test('应该支持防抖保存', async () => {
            mockElectronAPI.saveTodos.mockResolvedValue(true);
            
            // 设置较短的防抖延迟用于测试
            dataService.saveDelay = 50;

            const todos = [{ id: 'test', text: 'test', completed: false }];
            
            // 快速连续调用多次（不使用 immediate 参数）
            dataService.saveTodos(todos);
            dataService.saveTodos(todos);
            const finalPromise = dataService.saveTodos(todos);

            // 等待最后一个防抖保存完成
            await finalPromise;

            // 由于防抖，实际只应该调用一次
            expect(mockElectronAPI.saveTodos).toHaveBeenCalledTimes(1);
        });
    });

    describe('加载待办事项', () => {
        beforeEach(async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);
            await dataService.initialize();
        });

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

            mockElectronAPI.loadTodos.mockResolvedValue(todos);

            const result = await dataService.loadTodos();

            expect(result).toEqual(todos);
            expect(mockElectronAPI.loadTodos).toHaveBeenCalled();
        });

        test('应该在存储不可用时返回空数组', async () => {
            dataService.storageAvailable = false;

            const result = await dataService.loadTodos();

            expect(result).toEqual([]);
            expect(mockElectronAPI.loadTodos).not.toHaveBeenCalled();
        });

        test('应该处理加载错误', async () => {
            mockElectronAPI.loadTodos.mockRejectedValue(new Error('加载失败'));

            const result = await dataService.loadTodos();

            expect(result).toEqual([]);
        });
    });

    describe('更新待办事项', () => {
        beforeEach(async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);
            await dataService.initialize();
        });

        test('应该成功更新待办事项', async () => {
            mockElectronAPI.updateTodo.mockResolvedValue(true);

            const result = await dataService.updateTodo('todo_1', { completed: true });

            expect(result).toBe(true);
            expect(mockElectronAPI.updateTodo).toHaveBeenCalledWith('todo_1', { completed: true });
        });

        test('应该在存储不可用时返回 false', async () => {
            dataService.storageAvailable = false;

            const result = await dataService.updateTodo('todo_1', { completed: true });

            expect(result).toBe(false);
            expect(mockElectronAPI.updateTodo).not.toHaveBeenCalled();
        });
    });

    describe('设置管理', () => {
        beforeEach(async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);
            await dataService.initialize();
        });

        test('应该成功保存设置', async () => {
            const settings = { opacity: 0.8, position: { x: 200, y: 300 } };
            mockElectronAPI.saveSettings.mockResolvedValue(true);

            const result = await dataService.saveSettings(settings);

            expect(result).toBe(true);
            expect(mockElectronAPI.saveSettings).toHaveBeenCalledWith(settings);
        });

        test('应该成功加载设置', async () => {
            const settings = { opacity: 0.8, position: { x: 200, y: 300 } };
            mockElectronAPI.loadSettings.mockResolvedValue(settings);

            const result = await dataService.loadSettings();

            expect(result).toEqual(settings);
            expect(mockElectronAPI.loadSettings).toHaveBeenCalled();
        });

        test('应该在加载设置失败时返回默认设置', async () => {
            mockElectronAPI.loadSettings.mockRejectedValue(new Error('加载失败'));

            const result = await dataService.loadSettings();

            expect(result).toEqual({
                opacity: 0.9,
                position: { x: 100, y: 100 },
                isVisible: true
            });
        });
    });

    describe('自动保存控制', () => {
        test('应该能够启用和禁用自动保存', () => {
            expect(dataService.autoSaveEnabled).toBe(true);

            dataService.setAutoSaveEnabled(false);
            expect(dataService.autoSaveEnabled).toBe(false);

            dataService.setAutoSaveEnabled(true);
            expect(dataService.autoSaveEnabled).toBe(true);
        });

        test('应该在自动保存禁用时不保存数据', async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);
            await dataService.initialize();

            dataService.setAutoSaveEnabled(false);

            const result = await dataService.saveTodos([]);

            expect(result).toBe(false);
            expect(mockElectronAPI.saveTodos).not.toHaveBeenCalled();
        });
    });

    describe('状态管理', () => {
        test('应该返回正确的状态信息', async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);
            await dataService.initialize();

            const status = dataService.getStatus();

            expect(status).toEqual({
                initialized: true,
                storageAvailable: true,
                autoSaveEnabled: true
            });
        });
    });

    describe('错误处理', () => {
        beforeEach(async () => {
            mockElectronAPI.isStorageAvailable.mockResolvedValue(true);
            await dataService.initialize();
        });

        test('应该处理存储不可用的错误', async () => {
            mockElectronAPI.saveTodos.mockRejectedValue(new Error('DataManager not initialized'));

            const result = await dataService.saveTodos([], true); // 使用立即保存

            // 保存应该失败
            expect(result).toBe(false);
            // 存储状态应该被更新为不可用（因为错误消息包含 'DataManager'）
            expect(dataService.isStorageAvailable()).toBe(false);
        });

        test('应该处理加载时的存储错误', async () => {
            mockElectronAPI.loadTodos.mockRejectedValue(new Error('storage error'));

            await dataService.loadTodos();

            // 存储状态应该被更新为不可用
            expect(dataService.isStorageAvailable()).toBe(false);
        });
    });

    describe('清理', () => {
        test('应该正确清理资源', () => {
            // 设置一个保存定时器
            dataService.saveTimeout = setTimeout(() => {}, 1000);

            dataService.destroy();

            expect(dataService.isInitialized).toBe(false);
            expect(dataService.storageAvailable).toBe(false);
            expect(dataService.saveTimeout).toBeNull();
        });
    });

    describe('API 不可用的情况', () => {
        test('应该在 electronAPI 不存在时正确处理', async () => {
            global.window.electronAPI = undefined;
            
            await dataService.initialize();

            const saveResult = await dataService.saveTodos([]);
            const loadResult = await dataService.loadTodos();
            const updateResult = await dataService.updateTodo('test', {});

            expect(saveResult).toBe(false);
            expect(loadResult).toEqual([]);
            expect(updateResult).toBe(false);
        });

        test('应该在特定 API 方法不存在时正确处理', async () => {
            global.window.electronAPI = {
                isStorageAvailable: jest.fn().mockResolvedValue(true)
                // 其他方法不存在
            };

            await dataService.initialize();

            const saveResult = await dataService.saveTodos([]);
            const loadResult = await dataService.loadTodos();

            expect(saveResult).toBe(false);
            expect(loadResult).toEqual([]);
        });
    });
});