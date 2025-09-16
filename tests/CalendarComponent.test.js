/**
 * CalendarComponent Unit Tests
 * 测试日历组件的核心功能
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

describe('CalendarComponent', () => {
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

    describe('初始化', () => {
        test('应该正确初始化日历组件', () => {
            expect(calendar).toBeDefined();
            expect(calendar.containerId).toBe('test-calendar');
            expect(calendar.container).toBe(container);
            expect(calendar.currentDate).toBeInstanceOf(Date);
            expect(calendar.today).toBeInstanceOf(Date);
        });

        test('应该设置正确的月份和星期名称', () => {
            expect(calendar.monthNames).toHaveLength(12);
            expect(calendar.monthNames[0]).toBe('一月');
            expect(calendar.monthNames[11]).toBe('十二月');
            
            expect(calendar.dayNames).toHaveLength(7);
            expect(calendar.dayNames[0]).toBe('日');
            expect(calendar.dayNames[6]).toBe('六');
        });

        test('容器不存在时应该处理错误', () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            const invalidCalendar = new CalendarComponent('non-existent');
            
            expect(consoleSpy).toHaveBeenCalledWith(
                'Calendar container with id "non-existent" not found'
            );
            
            consoleSpy.mockRestore();
        });
    });

    describe('渲染功能', () => {
        test('应该渲染完整的日历结构', () => {
            expect(container.querySelector('.calendar')).toBeTruthy();
            expect(container.querySelector('.calendar-header')).toBeTruthy();
            expect(container.querySelector('.calendar-title')).toBeTruthy();
            expect(container.querySelector('.calendar-grid')).toBeTruthy();
            expect(container.querySelector('.calendar-week-header')).toBeTruthy();
        });

        test('应该显示正确的月份和年份', () => {
            const monthElement = container.querySelector('.calendar-month');
            const yearElement = container.querySelector('.calendar-year');
            
            expect(monthElement).toBeTruthy();
            expect(yearElement).toBeTruthy();
            
            const currentMonth = calendar.currentDate.getMonth();
            const currentYear = calendar.currentDate.getFullYear();
            
            expect(monthElement.textContent).toBe(calendar.monthNames[currentMonth]);
            expect(yearElement.textContent).toBe(currentYear.toString());
        });

        test('应该渲染星期标题', () => {
            const dayNames = container.querySelectorAll('.calendar-day-name');
            expect(dayNames).toHaveLength(7);
            
            dayNames.forEach((dayName, index) => {
                expect(dayName.textContent).toBe(calendar.dayNames[index]);
            });
        });

        test('应该渲染当月的所有日期', () => {
            const currentMonthDays = container.querySelectorAll('.calendar-day.current-month');
            const year = calendar.currentDate.getFullYear();
            const month = calendar.currentDate.getMonth();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            
            expect(currentMonthDays.length).toBe(daysInMonth);
        });

        test('应该包含导航按钮', () => {
            const prevBtn = container.querySelector('#prev-month');
            const nextBtn = container.querySelector('#next-month');
            
            expect(prevBtn).toBeTruthy();
            expect(nextBtn).toBeTruthy();
            expect(prevBtn.getAttribute('aria-label')).toBe('上个月');
            expect(nextBtn.getAttribute('aria-label')).toBe('下个月');
        });
    });

    describe('日期计算', () => {
        test('应该正确识别今天的日期', () => {
            const today = new Date();
            const year = today.getFullYear();
            const month = today.getMonth();
            const day = today.getDate();
            
            // 设置日历到当前月份
            calendar.currentDate = new Date(year, month, 1);
            calendar.render();
            
            const result = calendar.isToday(year, month, day);
            expect(result).toBe(true);
            
            const notToday = calendar.isToday(year, month, day + 1);
            expect(notToday).toBe(false);
        });

        test('应该正确识别选中的日期', () => {
            const testDate = new Date(2024, 5, 15); // 2024年6月15日
            calendar.selectedDate = testDate;
            
            const result = calendar.isSelected(2024, 5, 15);
            expect(result).toBe(true);
            
            const notSelected = calendar.isSelected(2024, 5, 16);
            expect(notSelected).toBe(false);
        });

        test('没有选中日期时应该返回false', () => {
            calendar.selectedDate = null;
            const result = calendar.isSelected(2024, 5, 15);
            expect(result).toBe(false);
        });
    });

    describe('月份导航', () => {
        test('应该能够切换到上个月', () => {
            const originalMonth = calendar.currentDate.getMonth();
            const originalYear = calendar.currentDate.getFullYear();
            
            calendar.updateMonth('prev');
            
            const newMonth = calendar.currentDate.getMonth();
            const newYear = calendar.currentDate.getFullYear();
            
            if (originalMonth === 0) {
                expect(newMonth).toBe(11);
                expect(newYear).toBe(originalYear - 1);
            } else {
                expect(newMonth).toBe(originalMonth - 1);
                expect(newYear).toBe(originalYear);
            }
        });

        test('应该能够切换到下个月', () => {
            const originalMonth = calendar.currentDate.getMonth();
            const originalYear = calendar.currentDate.getFullYear();
            
            calendar.updateMonth('next');
            
            const newMonth = calendar.currentDate.getMonth();
            const newYear = calendar.currentDate.getFullYear();
            
            if (originalMonth === 11) {
                expect(newMonth).toBe(0);
                expect(newYear).toBe(originalYear + 1);
            } else {
                expect(newMonth).toBe(originalMonth + 1);
                expect(newYear).toBe(originalYear);
            }
        });

        test('导航按钮点击应该触发月份切换', () => {
            const updateMonthSpy = jest.spyOn(calendar, 'updateMonth');
            
            const prevBtn = container.querySelector('#prev-month');
            const nextBtn = container.querySelector('#next-month');
            
            prevBtn.click();
            expect(updateMonthSpy).toHaveBeenCalledWith('prev');
            
            nextBtn.click();
            expect(updateMonthSpy).toHaveBeenCalledWith('next');
            
            updateMonthSpy.mockRestore();
        });
    });

    describe('日期选择', () => {
        test('点击日期应该选中该日期', () => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            const dayNumber = parseInt(dayElement.dataset.day);
            
            dayElement.click();
            
            expect(dayElement.classList.contains('selected')).toBe(true);
            expect(calendar.selectedDate).toBeTruthy();
            expect(calendar.selectedDate.getDate()).toBe(dayNumber);
        });

        test('选中新日期应该取消之前的选中状态', () => {
            const dayElements = container.querySelectorAll('.calendar-day.current-month');
            expect(dayElements.length).toBeGreaterThan(1); // 确保有足够的日期元素
            
            const firstDay = dayElements[0];
            const secondDay = dayElements[1];
            
            // 确保这是不同的元素
            expect(firstDay).not.toBe(secondDay);
            
            // 选中第一个日期
            calendar.handleDateClick(firstDay);
            expect(firstDay.classList.contains('selected')).toBe(true);
            
            // 验证只有一个元素被选中
            let selectedElements = container.querySelectorAll('.calendar-day.selected');
            expect(selectedElements.length).toBe(1);
            expect(selectedElements[0]).toBe(firstDay);
            
            // 选中第二个日期
            calendar.handleDateClick(secondDay);
            
            // 验证选中状态已经转移
            selectedElements = container.querySelectorAll('.calendar-day.selected');
            expect(selectedElements.length).toBe(1);
            expect(selectedElements[0]).toBe(secondDay);
            
            expect(firstDay.classList.contains('selected')).toBe(false);
            expect(secondDay.classList.contains('selected')).toBe(true);
        });

        test('日期选择应该触发自定义事件', () => {
            const eventSpy = jest.fn();
            container.addEventListener('dateSelect', eventSpy);
            
            const dayElement = container.querySelector('.calendar-day.current-month');
            dayElement.click();
            
            expect(eventSpy).toHaveBeenCalled();
            expect(eventSpy.mock.calls[0][0].detail.date).toBeInstanceOf(Date);
        });
    });

    describe('键盘导航', () => {
        test('Enter键应该选中日期', () => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            const handleDateClickSpy = jest.spyOn(calendar, 'handleDateClick');
            
            // 模拟键盘事件
            const enterEvent = {
                key: 'Enter',
                target: dayElement,
                preventDefault: jest.fn()
            };
            
            // 直接调用键盘导航处理函数
            calendar.handleKeyNavigation(enterEvent);
            
            expect(handleDateClickSpy).toHaveBeenCalledWith(dayElement);
            expect(enterEvent.preventDefault).toHaveBeenCalled();
            handleDateClickSpy.mockRestore();
        });

        test('空格键应该选中日期', () => {
            const dayElement = container.querySelector('.calendar-day.current-month');
            const handleDateClickSpy = jest.spyOn(calendar, 'handleDateClick');
            
            // 模拟键盘事件
            const spaceEvent = {
                key: ' ',
                target: dayElement,
                preventDefault: jest.fn()
            };
            
            // 直接调用键盘导航处理函数
            calendar.handleKeyNavigation(spaceEvent);
            
            expect(handleDateClickSpy).toHaveBeenCalledWith(dayElement);
            expect(spaceEvent.preventDefault).toHaveBeenCalled();
            handleDateClickSpy.mockRestore();
        });
    });

    describe('公共方法', () => {
        test('getCurrentMonth应该返回当前月份信息', () => {
            const monthInfo = calendar.getCurrentMonth();
            
            expect(monthInfo).toHaveProperty('year');
            expect(monthInfo).toHaveProperty('month');
            expect(monthInfo).toHaveProperty('monthName');
            
            expect(monthInfo.year).toBe(calendar.currentDate.getFullYear());
            expect(monthInfo.month).toBe(calendar.currentDate.getMonth());
            expect(monthInfo.monthName).toBe(calendar.monthNames[calendar.currentDate.getMonth()]);
        });

        test('getSelectedDate应该返回选中的日期', () => {
            const testDate = new Date(2024, 5, 15);
            calendar.selectedDate = testDate;
            
            expect(calendar.getSelectedDate()).toBe(testDate);
        });

        test('setSelectedDate应该设置选中日期并重新渲染', () => {
            const renderSpy = jest.spyOn(calendar, 'render');
            const testDate = new Date(2024, 5, 15);
            
            calendar.setSelectedDate(testDate);
            
            expect(calendar.selectedDate).toBe(testDate);
            expect(renderSpy).toHaveBeenCalled();
            
            renderSpy.mockRestore();
        });

        test('goToMonth应该跳转到指定月份', () => {
            const renderSpy = jest.spyOn(calendar, 'render');
            
            calendar.goToMonth(2024, 5); // 2024年6月
            
            expect(calendar.currentDate.getFullYear()).toBe(2024);
            expect(calendar.currentDate.getMonth()).toBe(5);
            expect(renderSpy).toHaveBeenCalled();
            
            renderSpy.mockRestore();
        });

        test('goToToday应该跳转到今天', () => {
            const renderSpy = jest.spyOn(calendar, 'render');
            const today = new Date();
            
            // 先设置到其他月份
            calendar.goToMonth(2020, 0);
            
            // 跳转到今天
            calendar.goToToday();
            
            expect(calendar.currentDate.getFullYear()).toBe(today.getFullYear());
            expect(calendar.currentDate.getMonth()).toBe(today.getMonth());
            expect(calendar.selectedDate).toBeTruthy();
            expect(renderSpy).toHaveBeenCalled();
            
            renderSpy.mockRestore();
        });
    });

    describe('今天高亮功能', () => {
        test('应该高亮今天的日期', () => {
            // 设置日历到当前月份
            const today = new Date();
            calendar.currentDate = new Date(today.getFullYear(), today.getMonth(), 1);
            calendar.render();
            
            const todayElements = container.querySelectorAll('.calendar-day.today');
            expect(todayElements.length).toBeGreaterThan(0);
            
            // 检查是否有高亮类
            const highlightedElements = container.querySelectorAll('.calendar-day.today.highlighted');
            expect(highlightedElements.length).toBeGreaterThan(0);
        });
    });

    describe('销毁功能', () => {
        test('destroy应该清空容器内容', () => {
            expect(container.innerHTML).not.toBe('');
            
            calendar.destroy();
            
            expect(container.innerHTML).toBe('');
        });
    });

    describe('无障碍功能', () => {
        test('日期元素应该有正确的ARIA属性', () => {
            const dayElements = container.querySelectorAll('.calendar-day.current-month');
            
            dayElements.forEach(dayElement => {
                expect(dayElement.getAttribute('role')).toBe('button');
                expect(dayElement.getAttribute('tabindex')).toBe('0');
                expect(dayElement.getAttribute('aria-label')).toMatch(/\d+年\d+月\d+日/);
            });
        });

        test('导航按钮应该有正确的ARIA标签', () => {
            const prevBtn = container.querySelector('#prev-month');
            const nextBtn = container.querySelector('#next-month');
            
            expect(prevBtn.getAttribute('aria-label')).toBe('上个月');
            expect(nextBtn.getAttribute('aria-label')).toBe('下个月');
        });
    });
});