/**
 * CalendarComponent Interaction Tests
 * 测试日历组件的交互功能（任务5.2）
 */

const { JSDOM } = require('jsdom');

// 设置DOM环境
const dom = new JSDOM(`
<!DOCTYPE html>
<html>
<head>
    <title>Test</title>
</head>
<body>
    <div id="calendar-container"></div>
    <div id="test-container"></div>
</body>
</html>
`);

global.window = dom.window;
global.document = dom.window.document;
global.CustomEvent = dom.window.CustomEvent;

// 导入CalendarComponent
const CalendarComponent = require('../renderer/js/CalendarComponent.js');

describe('CalendarComponent - 交互功能', () => {
    let calendar;
    let container;

    beforeEach(() => {
        // 重置DOM
        document.getElementById('calendar-container').innerHTML = '';
        document.getElementById('test-container').innerHTML = '<div id="test-calendar"></div>';
        
        // 创建新的日历实例
        calendar = new CalendarComponent('test-calendar');
        container = document.getElementById('test-calendar');
    });

    afterEach(() => {
        if (calendar) {
            calendar.destroy();
        }
    });

    describe('日期点击事件处理', () => {
        test('应该只处理当月日期的点击', () => {
            const currentMonthDay = container.querySelector('.calendar-day.current-month');
            const prevMonthDay = container.querySelector('.calendar-day.prev-month');
            
            const handleDateClickSpy = jest.spyOn(calendar, 'handleDateClick');
            
            // 点击当月日期
            if (currentMonthDay) {
                calendar.handleDateClick(currentMonthDay);
                expect(currentMonthDay.classList.contains('selected')).toBe(true);
            }
            
            // 点击上月日期（应该被忽略）
            if (prevMonthDay) {
                const initialSelectedCount = container.querySelectorAll('.calendar-day.selected').length;
                calendar.handleDateClick(prevMonthDay);
                expect(prevMonthDay.classList.contains('selected')).toBe(false);
                expect(container.querySelectorAll('.calendar-day.selected').length).toBe(initialSelectedCount);
            }
        });

        test('应该添加点击动画效果', () => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            const addClickAnimationSpy = jest.spyOn(calendar, 'addClickAnimation');
            
            calendar.handleDateClick(dayElement);
            
            expect(addClickAnimationSpy).toHaveBeenCalledWith(dayElement);
            addClickAnimationSpy.mockRestore();
        });

        test('应该提供视觉反馈', () => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            const provideFeedbackSpy = jest.spyOn(calendar, 'provideDateSelectFeedback');
            
            calendar.handleDateClick(dayElement);
            
            expect(provideFeedbackSpy).toHaveBeenCalled();
            provideFeedbackSpy.mockRestore();
        });

        test('点击动画应该正确添加和移除CSS类', (done) => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            
            calendar.addClickAnimation(dayElement);
            
            expect(dayElement.classList.contains('clicking')).toBe(true);
            
            setTimeout(() => {
                expect(dayElement.classList.contains('clicking')).toBe(false);
                done();
            }, 200);
        });
    });

    describe('月份切换功能', () => {
        test('应该触发月份变化事件', () => {
            const eventSpy = jest.fn();
            container.addEventListener('monthChange', eventSpy);
            
            const originalMonth = calendar.currentDate.getMonth();
            calendar.updateMonth('next');
            
            expect(eventSpy).toHaveBeenCalled();
            expect(eventSpy.mock.calls[0][0].detail.oldMonth).toBe(originalMonth);
            expect(eventSpy.mock.calls[0][0].detail.newMonth).toBe((originalMonth + 1) % 12);
        });

        test('应该清除选中状态当切换月份时', () => {
            // 先选中一个日期
            const dayElement = container.querySelector('.calendar-day.current-month');
            calendar.handleDateClick(dayElement);
            expect(calendar.selectedDate).toBeTruthy();
            
            // 切换月份
            calendar.updateMonth('next');
            
            // 选中状态应该被清除
            expect(calendar.selectedDate).toBeNull();
        });

        test('应该添加月份切换动画', () => {
            const addTransitionSpy = jest.spyOn(calendar, 'addMonthTransition');
            
            calendar.updateMonth('next');
            
            expect(addTransitionSpy).toHaveBeenCalledWith('next');
            addTransitionSpy.mockRestore();
        });

        test('月份切换动画应该正确添加和移除CSS类', (done) => {
            const calendarGrid = container.querySelector('.calendar-grid');
            
            calendar.addMonthTransition('next');
            
            expect(calendarGrid.classList.contains('transition-next')).toBe(true);
            
            setTimeout(() => {
                expect(calendarGrid.classList.contains('transition-next')).toBe(false);
                done();
            }, 350);
        });
    });

    describe('增强的键盘导航', () => {
        test('Home键应该跳转到当月第一天', () => {
            const firstDay = calendar.getFirstDayOfMonth();
            const focusSpy = jest.spyOn(firstDay, 'focus').mockImplementation();
            
            const homeEvent = {
                key: 'Home',
                target: container.querySelector('.calendar-day.current-month'),
                preventDefault: jest.fn()
            };
            
            calendar.handleKeyNavigation(homeEvent);
            
            expect(focusSpy).toHaveBeenCalled();
            expect(homeEvent.preventDefault).toHaveBeenCalled();
            focusSpy.mockRestore();
        });

        test('End键应该跳转到当月最后一天', () => {
            const lastDay = calendar.getLastDayOfMonth();
            const focusSpy = jest.spyOn(lastDay, 'focus').mockImplementation();
            
            const endEvent = {
                key: 'End',
                target: container.querySelector('.calendar-day.current-month'),
                preventDefault: jest.fn()
            };
            
            calendar.handleKeyNavigation(endEvent);
            
            expect(focusSpy).toHaveBeenCalled();
            expect(endEvent.preventDefault).toHaveBeenCalled();
            focusSpy.mockRestore();
        });

        test('PageUp键应该切换到上个月', () => {
            const updateMonthSpy = jest.spyOn(calendar, 'updateMonth');
            
            const pageUpEvent = {
                key: 'PageUp',
                target: container.querySelector('.calendar-day.current-month'),
                preventDefault: jest.fn()
            };
            
            calendar.handleKeyNavigation(pageUpEvent);
            
            expect(updateMonthSpy).toHaveBeenCalledWith('prev');
            expect(pageUpEvent.preventDefault).toHaveBeenCalled();
            updateMonthSpy.mockRestore();
        });

        test('PageDown键应该切换到下个月', () => {
            const updateMonthSpy = jest.spyOn(calendar, 'updateMonth');
            
            const pageDownEvent = {
                key: 'PageDown',
                target: container.querySelector('.calendar-day.current-month'),
                preventDefault: jest.fn()
            };
            
            calendar.handleKeyNavigation(pageDownEvent);
            
            expect(updateMonthSpy).toHaveBeenCalledWith('next');
            expect(pageDownEvent.preventDefault).toHaveBeenCalled();
            updateMonthSpy.mockRestore();
        });

        test('应该为键盘导航添加视觉反馈', () => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            const addFeedbackSpy = jest.spyOn(calendar, 'addNavigationFeedback');
            
            const arrowEvent = {
                key: 'ArrowRight',
                target: dayElement,
                preventDefault: jest.fn()
            };
            
            calendar.handleKeyNavigation(arrowEvent);
            
            expect(addFeedbackSpy).toHaveBeenCalled();
            addFeedbackSpy.mockRestore();
        });

        test('导航反馈应该正确添加和移除CSS类', (done) => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            
            calendar.addNavigationFeedback(dayElement);
            
            expect(dayElement.classList.contains('keyboard-focus')).toBe(true);
            
            setTimeout(() => {
                expect(dayElement.classList.contains('keyboard-focus')).toBe(false);
                done();
            }, 250);
        });
    });

    describe('导航目标获取', () => {
        test('应该正确获取左方向的导航目标', () => {
            const dayElements = container.querySelectorAll('.calendar-day.current-month');
            if (dayElements.length > 1) {
                const currentDay = dayElements[1];
                const expectedTarget = dayElements[0];
                
                const target = calendar.getNavigationTarget(currentDay, 'left');
                expect(target).toBe(expectedTarget);
            }
        });

        test('应该正确获取右方向的导航目标', () => {
            const dayElements = container.querySelectorAll('.calendar-day.current-month');
            if (dayElements.length > 1) {
                const currentDay = dayElements[0];
                const expectedTarget = dayElements[1];
                
                const target = calendar.getNavigationTarget(currentDay, 'right');
                expect(target).toBe(expectedTarget);
            }
        });

        test('应该正确获取当月第一天和最后一天', () => {
            const firstDay = calendar.getFirstDayOfMonth();
            const lastDay = calendar.getLastDayOfMonth();
            
            expect(firstDay).toBeTruthy();
            expect(lastDay).toBeTruthy();
            expect(firstDay.classList.contains('current-month')).toBe(true);
            expect(lastDay.classList.contains('current-month')).toBe(true);
            
            // 第一天的日期应该小于最后一天
            const firstDayNum = parseInt(firstDay.dataset.day);
            const lastDayNum = parseInt(lastDay.dataset.day);
            expect(firstDayNum).toBeLessThan(lastDayNum);
        });
    });

    describe('视觉反馈功能', () => {
        test('选择反馈应该记录选中的日期', () => {
            const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
            const dayElement = container.querySelector('.calendar-day.current-month');
            const testDate = new Date(2024, 5, 15);
            
            calendar.provideDateSelectFeedback(dayElement, testDate);
            
            expect(consoleSpy).toHaveBeenCalledWith('日期已选中: 2024年6月15日');
            consoleSpy.mockRestore();
        });

        test('选择动画应该正确添加和移除CSS类', (done) => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            const testDate = new Date();
            
            calendar.provideDateSelectFeedback(dayElement, testDate);
            
            expect(dayElement.classList.contains('select-animation')).toBe(true);
            
            setTimeout(() => {
                expect(dayElement.classList.contains('select-animation')).toBe(false);
                done();
            }, 350);
        });
    });

    describe('事件处理集成', () => {
        test('应该正确处理复合交互场景', () => {
            // 选中一个日期
            const firstDay = container.querySelector('.calendar-day.current-month');
            calendar.handleDateClick(firstDay);
            expect(firstDay.classList.contains('selected')).toBe(true);
            
            // 切换月份
            calendar.updateMonth('next');
            expect(calendar.selectedDate).toBeNull();
            
            // 切换回来
            calendar.updateMonth('prev');
            
            // 选中状态应该已经清除
            const selectedElements = container.querySelectorAll('.calendar-day.selected');
            expect(selectedElements.length).toBe(0);
        });

        test('应该正确处理键盘和鼠标交互的组合', () => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            
            // 键盘选择
            const enterEvent = {
                key: 'Enter',
                target: dayElement,
                preventDefault: jest.fn()
            };
            calendar.handleKeyNavigation(enterEvent);
            expect(dayElement.classList.contains('selected')).toBe(true);
            
            // 鼠标点击另一个日期
            const dayElements = container.querySelectorAll('.calendar-day.current-month');
            if (dayElements.length > 1) {
                const secondDay = dayElements[1];
                calendar.handleDateClick(secondDay);
                
                expect(dayElement.classList.contains('selected')).toBe(false);
                expect(secondDay.classList.contains('selected')).toBe(true);
            }
        });
    });
});