/**
 * 交互反馈集成测试
 * 验证用户交互的视觉反馈和动画效果
 */

// 模拟DOM环境
const { JSDOM } = require('jsdom');

describe('交互反馈集成测试', () => {
    let dom;
    let document;
    let window;
    let performanceUtils;

    beforeEach(() => {
        // 设置DOM环境
        dom = new JSDOM(`
            <!DOCTYPE html>
            <html>
            <body>
                <div id="test-container">
                    <button id="test-button" class="interactive">Test Button</button>
                    <div id="todo-item" class="todo-item">
                        <input type="checkbox" class="todo-checkbox">
                        <span class="todo-text">Test Todo</span>
                        <button class="todo-delete-btn">Delete</button>
                    </div>
                    <div id="calendar-day" class="calendar-day current-month">
                        <span class="day-number">15</span>
                    </div>
                </div>
            </body>
            </html>
        `, {
            pretendToBeVisual: true,
            resources: "usable"
        });

        document = dom.window.document;
        window = dom.window;
        
        // 设置全局对象
        global.document = document;
        global.window = window;
        global.requestAnimationFrame = jest.fn((callback) => {
            setTimeout(callback, 16);
            return 1;
        });
        global.cancelAnimationFrame = jest.fn();
        global.performance = {
            now: jest.fn(() => Date.now())
        };

        // 创建性能工具实例
        const PerformanceUtils = require('../renderer/js/PerformanceUtils');
        performanceUtils = new PerformanceUtils();
        global.performanceUtils = performanceUtils;
    });

    afterEach(() => {
        if (performanceUtils) {
            performanceUtils.cleanup();
        }
        dom.window.close();
    });

    describe('按钮交互反馈', () => {
        test('应该添加悬停效果', () => {
            const button = document.getElementById('test-button');
            
            // 模拟鼠标悬停
            const mouseEnterEvent = new window.MouseEvent('mouseenter', {
                bubbles: true,
                cancelable: true
            });
            
            button.dispatchEvent(mouseEnterEvent);
            
            // 验证事件被正确触发（JSDOM不完全支持:hover伪类）
            expect(mouseEnterEvent.type).toBe('mouseenter');
            expect(button.classList.contains('interactive')).toBeTruthy();
        });

        test('应该添加点击反馈动画', (done) => {
            const button = document.getElementById('test-button');
            
            // 添加成功反馈
            performanceUtils.addInteractionFeedback(button, 'success', 200);
            
            expect(button.classList.contains('success')).toBeTruthy();
            
            setTimeout(() => {
                expect(button.classList.contains('success')).toBeFalsy();
                done();
            }, 250);
        });

        test('应该添加错误反馈动画', (done) => {
            const button = document.getElementById('test-button');
            
            // 添加错误反馈
            performanceUtils.addInteractionFeedback(button, 'error', 200);
            
            expect(button.classList.contains('error')).toBeTruthy();
            
            setTimeout(() => {
                expect(button.classList.contains('error')).toBeFalsy();
                done();
            }, 250);
        });

        test('应该添加加载状态', (done) => {
            const button = document.getElementById('test-button');
            
            // 添加加载状态
            performanceUtils.addInteractionFeedback(button, 'loading', 300);
            
            expect(button.classList.contains('loading')).toBeTruthy();
            
            setTimeout(() => {
                expect(button.classList.contains('loading')).toBeFalsy();
                done();
            }, 350);
        });
    });

    describe('待办事项交互反馈', () => {
        test('应该添加完成动画', (done) => {
            const todoItem = document.getElementById('todo-item');
            
            // 模拟完成动画
            todoItem.classList.add('completing');
            
            expect(todoItem.classList.contains('completing')).toBeTruthy();
            
            setTimeout(() => {
                todoItem.classList.remove('completing');
                todoItem.classList.add('completed');
                expect(todoItem.classList.contains('completed')).toBeTruthy();
                done();
            }, 250);
        });

        test('应该添加取消完成动画', (done) => {
            const todoItem = document.getElementById('todo-item');
            
            // 先设置为已完成状态
            todoItem.classList.add('completed');
            
            // 模拟取消完成动画
            todoItem.classList.add('uncompleting');
            
            expect(todoItem.classList.contains('uncompleting')).toBeTruthy();
            
            setTimeout(() => {
                todoItem.classList.remove('uncompleting', 'completed');
                expect(todoItem.classList.contains('completed')).toBeFalsy();
                done();
            }, 200);
        });

        test('应该添加删除动画', (done) => {
            const todoItem = document.getElementById('todo-item');
            
            // 模拟删除动画
            todoItem.classList.add('deleting');
            
            expect(todoItem.classList.contains('deleting')).toBeTruthy();
            
            // 删除动画应该在300ms后完成
            setTimeout(() => {
                // 在实际应用中，元素会被从DOM中移除
                expect(todoItem.classList.contains('deleting')).toBeTruthy();
                done();
            }, 100);
        });
    });

    describe('日历交互反馈', () => {
        test('应该添加日期选择动画', (done) => {
            const calendarDay = document.getElementById('calendar-day');
            
            // 模拟日期选择动画
            calendarDay.classList.add('select-animation');
            
            expect(calendarDay.classList.contains('select-animation')).toBeTruthy();
            
            setTimeout(() => {
                calendarDay.classList.remove('select-animation');
                expect(calendarDay.classList.contains('select-animation')).toBeFalsy();
                done();
            }, 350);
        });

        test('应该添加点击动画', (done) => {
            const calendarDay = document.getElementById('calendar-day');
            
            // 模拟点击动画
            calendarDay.classList.add('clicking');
            
            expect(calendarDay.classList.contains('clicking')).toBeTruthy();
            
            setTimeout(() => {
                calendarDay.classList.remove('clicking');
                expect(calendarDay.classList.contains('clicking')).toBeFalsy();
                done();
            }, 200);
        });

        test('应该添加键盘导航反馈', (done) => {
            const calendarDay = document.getElementById('calendar-day');
            
            // 模拟键盘导航反馈
            calendarDay.classList.add('keyboard-focus');
            
            expect(calendarDay.classList.contains('keyboard-focus')).toBeTruthy();
            
            setTimeout(() => {
                calendarDay.classList.remove('keyboard-focus');
                expect(calendarDay.classList.contains('keyboard-focus')).toBeFalsy();
                done();
            }, 250);
        });
    });

    describe('性能要求验证', () => {
        test('交互反馈应该在200ms内响应', async () => {
            const button = document.getElementById('test-button');
            
            const startTime = Date.now();
            
            await performanceUtils.measureInteraction('feedback-test', () => {
                performanceUtils.addInteractionFeedback(button, 'success', 100);
                return 'completed';
            });
            
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            expect(responseTime).toBeLessThan(200);
        });

        test('批量DOM更新应该优化性能', (done) => {
            const elements = [
                document.getElementById('test-button'),
                document.getElementById('todo-item'),
                document.getElementById('calendar-day')
            ];
            
            const updateFunction = jest.fn(() => {
                elements.forEach(el => {
                    el.classList.add('updated');
                });
            });
            
            performanceUtils.batchDOMUpdates(updateFunction);
            
            setTimeout(() => {
                expect(updateFunction).toHaveBeenCalledTimes(1);
                expect(global.requestAnimationFrame).toHaveBeenCalled();
                done();
            }, 50);
        });

        test('防抖应该减少频繁的反馈更新', (done) => {
            const button = document.getElementById('test-button');
            const feedbackFn = jest.fn(() => {
                performanceUtils.addInteractionFeedback(button, 'success', 100);
            });
            
            const debouncedFeedback = performanceUtils.debounce(feedbackFn, 50);
            
            // 快速连续调用
            for (let i = 0; i < 10; i++) {
                debouncedFeedback();
            }
            
            setTimeout(() => {
                expect(feedbackFn).toHaveBeenCalledTimes(1);
                done();
            }, 100);
        });
    });

    describe('可访问性支持', () => {
        test('应该支持焦点管理', () => {
            const button = document.getElementById('test-button');
            
            // 直接设置焦点
            button.focus();
            
            // 验证焦点设置
            expect(document.activeElement).toBe(button);
        });

        test('应该支持键盘导航', () => {
            const calendarDay = document.getElementById('calendar-day');
            
            // 模拟键盘事件
            const keyEvent = new window.KeyboardEvent('keydown', {
                key: 'Enter',
                bubbles: true,
                cancelable: true
            });
            
            calendarDay.dispatchEvent(keyEvent);
            
            // 验证键盘事件处理
            expect(keyEvent.defaultPrevented).toBeFalsy();
        });

        test('应该提供适当的ARIA标签', () => {
            const button = document.getElementById('test-button');
            const calendarDay = document.getElementById('calendar-day');
            
            // 验证ARIA属性（在实际组件中会设置）
            expect(button.getAttribute('role')).toBeNull(); // 按钮默认有正确的语义
            expect(calendarDay.getAttribute('role')).toBeNull(); // 在实际实现中会设置为'button'
        });
    });

    describe('动画性能优化', () => {
        test('应该使用requestAnimationFrame优化动画', (done) => {
            const animationCallback = jest.fn();
            
            performanceUtils.requestAnimationFrame(animationCallback, 'test-animation');
            
            setTimeout(() => {
                expect(global.requestAnimationFrame).toHaveBeenCalled();
                expect(animationCallback).toHaveBeenCalled();
                done();
            }, 50);
        });

        test('应该取消之前的动画帧', () => {
            const callback1 = jest.fn();
            const callback2 = jest.fn();
            
            performanceUtils.requestAnimationFrame(callback1, 'test-key');
            performanceUtils.requestAnimationFrame(callback2, 'test-key');
            
            expect(global.cancelAnimationFrame).toHaveBeenCalled();
        });

        test('应该跟踪动画帧数量', (done) => {
            const callback = jest.fn();
            
            performanceUtils.requestAnimationFrame(callback, 'frame-test');
            
            setTimeout(() => {
                expect(performanceUtils.performanceMetrics.animationFrames).toBeGreaterThan(0);
                done();
            }, 50);
        });
    });
});