/**
 * PerformanceUtils 测试
 * 验证性能优化工具的功能和响应时间要求
 */

const PerformanceUtils = require('../renderer/js/PerformanceUtils');

describe('PerformanceUtils', () => {
    let performanceUtils;

    beforeEach(() => {
        performanceUtils = new PerformanceUtils();
        // 模拟 performance.now()
        global.performance = {
            now: jest.fn(() => Date.now())
        };
    });

    afterEach(() => {
        performanceUtils.cleanup();
    });

    describe('防抖功能', () => {
        test('应该在指定延迟后执行函数', (done) => {
            const mockFn = jest.fn();
            const debouncedFn = performanceUtils.debounce(mockFn, 100);

            debouncedFn();
            debouncedFn();
            debouncedFn();

            // 立即检查，函数不应该被调用
            expect(mockFn).not.toHaveBeenCalled();

            // 100ms后检查，函数应该被调用一次
            setTimeout(() => {
                expect(mockFn).toHaveBeenCalledTimes(1);
                done();
            }, 150);
        });

        test('应该取消之前的定时器', (done) => {
            const mockFn = jest.fn();
            const debouncedFn = performanceUtils.debounce(mockFn, 100);

            debouncedFn();
            setTimeout(() => debouncedFn(), 50); // 在第一个定时器完成前再次调用

            setTimeout(() => {
                expect(mockFn).toHaveBeenCalledTimes(1);
                done();
            }, 200);
        });
    });

    describe('节流功能', () => {
        test('应该在指定间隔内最多执行一次', (done) => {
            const mockFn = jest.fn();
            const throttledFn = performanceUtils.throttle(mockFn, 100);

            throttledFn();
            throttledFn();
            throttledFn();

            // 立即检查，函数应该被调用一次
            expect(mockFn).toHaveBeenCalledTimes(1);

            // 100ms后再次调用应该成功
            setTimeout(() => {
                throttledFn();
                expect(mockFn).toHaveBeenCalledTimes(2);
                done();
            }, 150);
        });
    });

    describe('交互响应时间测量', () => {
        test('应该测量同步函数的执行时间', async () => {
            const mockFn = jest.fn(() => {
                // 模拟一些工作
                for (let i = 0; i < 10000; i++) {
                    Math.random();
                }
                return 'result';
            });

            const result = await performanceUtils.measureInteraction('test-sync', mockFn);

            expect(result).toBe('result');
            expect(performanceUtils.performanceMetrics.interactions).toHaveLength(1);
            expect(performanceUtils.performanceMetrics.interactions[0].type).toBe('test-sync');
            expect(performanceUtils.performanceMetrics.interactions[0].responseTime).toBeGreaterThanOrEqual(0);
        });

        test('应该测量异步函数的执行时间', async () => {
            const mockFn = jest.fn(async () => {
                await new Promise(resolve => setTimeout(resolve, 50));
                return 'async-result';
            });

            const result = await performanceUtils.measureInteraction('test-async', mockFn);

            expect(result).toBe('async-result');
            expect(performanceUtils.performanceMetrics.interactions).toHaveLength(1);
            expect(performanceUtils.performanceMetrics.interactions[0].responseTime).toBeGreaterThanOrEqual(50);
        });

        test('应该记录错误的交互', async () => {
            const mockFn = jest.fn(() => {
                throw new Error('Test error');
            });

            await expect(performanceUtils.measureInteraction('test-error', mockFn))
                .rejects.toThrow('Test error');

            expect(performanceUtils.performanceMetrics.interactions).toHaveLength(1);
            expect(performanceUtils.performanceMetrics.interactions[0].error).toBe('Test error');
        });

        test('应该警告慢交互（超过200ms）', async () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            const slowFn = jest.fn(async () => {
                await new Promise(resolve => setTimeout(resolve, 250));
                return 'slow-result';
            });

            await performanceUtils.measureInteraction('slow-interaction', slowFn);

            expect(consoleSpy).toHaveBeenCalledWith(
                expect.stringContaining('Slow interaction detected: slow-interaction took')
            );

            consoleSpy.mockRestore();
        });
    });

    describe('虚拟滚动计算', () => {
        test('应该正确计算可见项目', () => {
            const items = Array.from({ length: 100 }, (_, i) => ({ id: i, text: `Item ${i}` }));
            const result = performanceUtils.calculateVisibleItems(items, 400, 50, 250);

            expect(result.startIndex).toBe(5); // Math.floor(250 / 50)
            expect(result.endIndex).toBe(14); // startIndex + Math.ceil(400 / 50) + 1
            expect(result.visibleItems).toHaveLength(9);
            expect(result.totalHeight).toBe(5000); // 100 * 50
            expect(result.offsetY).toBe(250); // 5 * 50
        });

        test('应该处理边界情况', () => {
            const items = Array.from({ length: 5 }, (_, i) => ({ id: i, text: `Item ${i}` }));
            const result = performanceUtils.calculateVisibleItems(items, 400, 50, 0);

            expect(result.startIndex).toBe(0);
            expect(result.endIndex).toBe(5);
            expect(result.visibleItems).toHaveLength(5);
        });
    });

    describe('性能报告', () => {
        test('应该生成正确的性能报告', async () => {
            // 添加一些测试数据
            await performanceUtils.measureInteraction('fast', () => 'result');
            await performanceUtils.measureInteraction('slow', async () => {
                await new Promise(resolve => setTimeout(resolve, 250));
                return 'result';
            });

            const report = performanceUtils.getPerformanceReport();

            expect(report.totalInteractions).toBe(2);
            expect(report.slowInteractions).toBe(1);
            expect(report.averageResponseTime).toBeGreaterThan(0);
            expect(['A+', 'A', 'B', 'C', 'D']).toContain(report.performanceGrade);
        });

        test('应该计算正确的性能等级', () => {
            // 测试A+等级
            expect(performanceUtils.calculatePerformanceGrade(30, 0)).toBe('A+');
            
            // 测试A等级
            expect(performanceUtils.calculatePerformanceGrade(80, 1)).toBe('A');
            
            // 测试B等级
            expect(performanceUtils.calculatePerformanceGrade(120, 3)).toBe('B');
            
            // 测试C等级
            expect(performanceUtils.calculatePerformanceGrade(180, 8)).toBe('C');
            
            // 测试D等级
            expect(performanceUtils.calculatePerformanceGrade(250, 15)).toBe('D');
        });
    });

    describe('资源清理', () => {
        test('应该清理所有定时器和资源', () => {
            const mockFn = jest.fn();
            
            // 创建一些定时器
            performanceUtils.debounce(mockFn, 100)();
            performanceUtils.throttle(mockFn, 100)();
            
            // 添加一些性能数据
            performanceUtils.performanceMetrics.interactions.push({ type: 'test', responseTime: 100 });
            
            // 清理
            performanceUtils.cleanup();
            
            // 验证清理结果
            expect(performanceUtils.debounceTimers.size).toBe(0);
            expect(performanceUtils.throttleTimers.size).toBe(0);
            expect(performanceUtils.animationFrames.size).toBe(0);
            expect(performanceUtils.performanceMetrics.interactions).toHaveLength(0);
        });
    });
});

describe('性能要求验证', () => {
    let performanceUtils;

    beforeEach(() => {
        performanceUtils = new PerformanceUtils();
        global.performance = {
            now: jest.fn(() => Date.now())
        };
    });

    afterEach(() => {
        performanceUtils.cleanup();
    });

    test('快速交互应该在200ms内完成', async () => {
        const fastInteraction = jest.fn(() => {
            // 模拟快速操作
            return 'fast-result';
        });

        const startTime = Date.now();
        await performanceUtils.measureInteraction('fast-test', fastInteraction);
        const endTime = Date.now();

        const actualTime = endTime - startTime;
        expect(actualTime).toBeLessThan(200);
    });

    test('批量DOM更新应该优化性能', (done) => {
        const mockUpdateFn = jest.fn();
        
        // 模拟 requestAnimationFrame
        global.requestAnimationFrame = jest.fn((callback) => {
            setTimeout(callback, 16); // 模拟60fps
            return 1;
        });

        performanceUtils.batchDOMUpdates(mockUpdateFn);

        setTimeout(() => {
            expect(mockUpdateFn).toHaveBeenCalledTimes(1);
            expect(global.requestAnimationFrame).toHaveBeenCalledTimes(1);
            done();
        }, 50);
    });

    test('防抖应该减少函数调用频率', (done) => {
        const mockFn = jest.fn();
        const debouncedFn = performanceUtils.debounce(mockFn, 50);

        // 快速连续调用
        for (let i = 0; i < 10; i++) {
            debouncedFn();
        }

        setTimeout(() => {
            expect(mockFn).toHaveBeenCalledTimes(1);
            done();
        }, 100);
    });

    test('节流应该限制函数调用频率', () => {
        const mockFn = jest.fn();
        const throttledFn = performanceUtils.throttle(mockFn, 100);

        // 快速连续调用
        for (let i = 0; i < 10; i++) {
            throttledFn();
        }

        // 应该只被调用一次
        expect(mockFn).toHaveBeenCalledTimes(1);
    });
});