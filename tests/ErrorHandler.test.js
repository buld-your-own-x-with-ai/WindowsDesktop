/**
 * ErrorHandler 测试
 * 验证错误处理和用户通知系统的功能
 */

describe('ErrorHandler', () => {
    let ErrorHandler;
    let errorHandler;
    let mockDocument;
    let mockWindow;

    beforeEach(() => {
        // 模拟DOM环境
        mockDocument = {
            createElement: jest.fn((tag) => ({
                id: '',
                className: '',
                innerHTML: '',
                style: {},
                dataset: {},
                addEventListener: jest.fn(),
                appendChild: jest.fn(),
                querySelector: jest.fn(),
                querySelectorAll: jest.fn(() => []),
                parentNode: { removeChild: jest.fn() },
                classList: {
                    add: jest.fn(),
                    remove: jest.fn(),
                    contains: jest.fn(() => false)
                }
            })),
            getElementById: jest.fn(() => null),
            body: {
                appendChild: jest.fn()
            }
        };

        mockWindow = {
            addEventListener: jest.fn(),
            location: {
                hostname: 'localhost',
                protocol: 'http:',
                href: 'http://localhost:3000'
            },
            ErrorEvent: class ErrorEvent {
                constructor(type, options) {
                    this.type = type;
                    this.message = options.message;
                    this.filename = options.filename;
                    this.lineno = options.lineno;
                    this.colno = options.colno;
                    this.error = options.error;
                }
            },
            PromiseRejectionEvent: class PromiseRejectionEvent {
                constructor(type, options) {
                    this.type = type;
                    this.promise = options.promise;
                    this.reason = options.reason;
                }
            },
            MouseEvent: class MouseEvent {
                constructor(type, options) {
                    this.type = type;
                    this.bubbles = options.bubbles;
                    this.cancelable = options.cancelable;
                }
            },
            dispatchEvent: jest.fn()
        };
        
        // 设置全局对象
        global.document = mockDocument;
        global.window = mockWindow;
        global.navigator = { userAgent: 'test-agent' };
        global.requestAnimationFrame = jest.fn((callback) => {
            setTimeout(callback, 16);
            return 1;
        });
        global.process = { env: { NODE_ENV: 'test' } };

        // 创建ErrorHandler实例
        ErrorHandler = require('../renderer/js/ErrorHandler');
        errorHandler = new ErrorHandler();
    });

    afterEach(() => {
        if (errorHandler) {
            errorHandler.destroy();
        }
    });

    describe('初始化', () => {
        test('应该创建通知容器', () => {
            expect(mockDocument.createElement).toHaveBeenCalledWith('div');
            expect(mockDocument.body.appendChild).toHaveBeenCalled();
        });

        test('应该设置全局错误处理器', () => {
            expect(mockWindow.addEventListener).toHaveBeenCalledWith('error', expect.any(Function));
        });

        test('应该设置未处理的Promise拒绝处理器', () => {
            expect(mockWindow.addEventListener).toHaveBeenCalledWith('unhandledrejection', expect.any(Function));
        });
    });

    describe('错误处理', () => {
        test('应该处理JavaScript错误', () => {
            const error = {
                type: 'javascript',
                message: 'Test JavaScript error',
                filename: 'test.js',
                lineno: 10,
                colno: 5,
                stack: 'Error stack trace'
            };

            errorHandler.handleError(error);

            expect(errorHandler.errorHistory.length).toBe(1);
            expect(errorHandler.errorHistory[0].message).toBe('Test JavaScript error');
            expect(errorHandler.errorHistory[0].type).toBe('javascript');
        });

        test('应该处理Promise拒绝错误', () => {
            const error = {
                type: 'promise',
                message: 'Test promise rejection',
                stack: 'Promise rejection stack'
            };

            errorHandler.handleError(error);

            expect(errorHandler.errorHistory.length).toBe(1);
            expect(errorHandler.errorHistory[0].type).toBe('promise');
        });

        test('应该生成用户友好的错误消息', () => {
            const networkError = { message: 'Network request failed' };
            const storageError = { message: 'Storage quota exceeded' };
            const permissionError = { message: 'Permission denied' };
            const timeoutError = { message: 'Request timeout' };

            expect(errorHandler.getUserFriendlyMessage(networkError))
                .toContain('网络连接出现问题');
            expect(errorHandler.getUserFriendlyMessage(storageError))
                .toContain('存储空间不足');
            expect(errorHandler.getUserFriendlyMessage(permissionError))
                .toContain('权限不足');
            expect(errorHandler.getUserFriendlyMessage(timeoutError))
                .toContain('操作超时');
        });
    });

    describe('通知系统', () => {
        test('应该显示成功通知', () => {
            errorHandler.showSuccess('操作成功');
            expect(errorHandler.notificationQueue.length).toBeGreaterThan(0);
        });

        test('应该显示错误通知', () => {
            errorHandler.showError('操作失败');
            expect(errorHandler.notificationQueue.length).toBeGreaterThan(0);
        });

        test('应该显示警告通知', () => {
            errorHandler.showWarning('注意事项');
            expect(errorHandler.notificationQueue.length).toBeGreaterThan(0);
        });

        test('应该显示信息通知', () => {
            errorHandler.showInfo('提示信息');
            expect(errorHandler.notificationQueue.length).toBeGreaterThan(0);
        });

        test('应该处理通知队列', () => {
            // 快速添加多个通知
            errorHandler.showInfo('通知1');
            errorHandler.showInfo('通知2');
            errorHandler.showInfo('通知3');

            // 应该有3个通知在队列中
            expect(errorHandler.notificationQueue.length).toBe(3);
        });

        test('应该创建通知元素', () => {
            const notification = {
                id: 'test-id',
                type: 'info',
                title: '测试标题',
                message: '测试消息',
                actions: []
            };

            const element = errorHandler.createNotificationElement(notification);
            expect(element).toBeTruthy();
            expect(element.className).toContain('notification');
            expect(element.className).toContain('info');
        });
    });

    describe('确认对话框', () => {
        test('应该创建确认对话框', () => {
            const confirmationPromise = errorHandler.showConfirmation({
                title: '确认删除',
                message: '您确定要删除此项目吗？'
            });

            expect(confirmationPromise).toBeInstanceOf(Promise);
            expect(errorHandler.notificationQueue.length).toBe(1);
            
            const notification = errorHandler.notificationQueue[0];
            expect(notification.type).toBe('warning');
            expect(notification.persistent).toBe(true);
            expect(notification.actions).toHaveLength(2);
        });

        test('应该支持自定义确认和取消文本', () => {
            errorHandler.showConfirmation({
                title: '确认操作',
                message: '继续执行吗？',
                confirmText: '继续',
                cancelText: '停止'
            });

            const notification = errorHandler.notificationQueue[0];
            expect(notification.actions[0].text).toBe('继续');
            expect(notification.actions[1].text).toBe('停止');
        });
    });

    describe('通知图标', () => {
        test('应该为不同类型的通知显示正确的图标', () => {
            expect(errorHandler.getNotificationIcon('success')).toBe('✅');
            expect(errorHandler.getNotificationIcon('error')).toBe('❌');
            expect(errorHandler.getNotificationIcon('warning')).toBe('⚠️');
            expect(errorHandler.getNotificationIcon('info')).toBe('ℹ️');
            expect(errorHandler.getNotificationIcon('unknown')).toBe('ℹ️');
        });
    });

    describe('错误历史管理', () => {
        test('应该记录错误历史', () => {
            const error1 = { type: 'test', message: 'Error 1' };
            const error2 = { type: 'test', message: 'Error 2' };

            errorHandler.handleError(error1);
            errorHandler.handleError(error2);

            const history = errorHandler.getErrorHistory();
            expect(history.length).toBe(2);
            expect(history[0].message).toBe('Error 2'); // 最新的在前面
            expect(history[1].message).toBe('Error 1');
        });

        test('应该限制错误历史数量', () => {
            // 设置较小的历史限制进行测试
            errorHandler.maxErrorHistory = 3;

            for (let i = 1; i <= 5; i++) {
                errorHandler.handleError({ type: 'test', message: `Error ${i}` });
            }

            const history = errorHandler.getErrorHistory();
            expect(history.length).toBe(3);
            expect(history[0].message).toBe('Error 5');
            expect(history[2].message).toBe('Error 3');
        });

        test('应该支持清理错误历史', () => {
            errorHandler.handleError({ type: 'test', message: 'Test error' });
            expect(errorHandler.getErrorHistory().length).toBe(1);

            errorHandler.clearErrorHistory();
            expect(errorHandler.getErrorHistory().length).toBe(0);
        });
    });

    describe('开发模式检测', () => {
        test('应该正确检测开发模式', () => {
            // 测试环境应该被识别为开发模式
            expect(errorHandler.isDevelopmentMode()).toBe(true);
        });
    });

    describe('资源清理', () => {
        test('应该清理所有资源', () => {
            // 添加一些数据
            errorHandler.handleError({ type: 'test', message: 'Test error' });
            errorHandler.showInfo('Test notification');

            expect(errorHandler.errorHistory.length).toBeGreaterThan(0);
            expect(errorHandler.notificationQueue.length).toBeGreaterThan(0);

            // 清理
            errorHandler.destroy();

            expect(errorHandler.errorHistory.length).toBe(0);
            expect(errorHandler.notificationQueue.length).toBe(0);
            expect(errorHandler.isShowingNotification).toBe(false);
        });
    });

    describe('ID生成', () => {
        test('应该生成唯一ID', () => {
            const id1 = errorHandler.generateId();
            const id2 = errorHandler.generateId();

            expect(id1).toBeTruthy();
            expect(id2).toBeTruthy();
            expect(id1).not.toBe(id2);
        });
    });

    describe('通知操作', () => {
        test('应该支持自定义操作按钮', () => {
            const mockCallback = jest.fn();

            errorHandler.showNotification({
                type: 'info',
                title: '测试通知',
                message: '带有自定义操作的通知',
                actions: [
                    {
                        text: '自定义操作',
                        type: 'primary',
                        callback: mockCallback
                    }
                ]
            });

            const notification = errorHandler.notificationQueue[0];
            expect(notification.actions).toHaveLength(1);
            expect(notification.actions[0].text).toBe('自定义操作');
            expect(notification.actions[0].type).toBe('primary');
            expect(notification.actions[0].callback).toBe(mockCallback);
        });
    });
});