/**
 * CalendarComponent - 日历组件
 * 实现日历显示、日期计算和基本交互功能
 */
class CalendarComponent {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.currentDate = new Date();
        this.selectedDate = null;
        this.today = new Date();
        
        // 月份和星期的本地化名称
        this.monthNames = [
            '一月', '二月', '三月', '四月', '五月', '六月',
            '七月', '八月', '九月', '十月', '十一月', '十二月'
        ];
        
        this.dayNames = ['日', '一', '二', '三', '四', '五', '六'];
        
        this.init();
    }

    /**
     * 初始化日历组件
     */
    init() {
        if (!this.container) {
            console.error(`Calendar container with id "${this.containerId}" not found`);
            return;
        }
        
        this.render();
        this.setupEventListeners();
    }

    /**
     * 渲染日历界面
     */
    render() {
        const calendarHTML = this.generateCalendarHTML();
        this.container.innerHTML = calendarHTML;
        this.highlightToday();
    }

    /**
     * 生成日历HTML结构
     */
    generateCalendarHTML() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        return `
            <div class="calendar">
                <div class="calendar-header">
                    <button class="calendar-nav-btn" id="prev-month" aria-label="上个月">
                        <span class="nav-icon">‹</span>
                    </button>
                    <div class="calendar-title">
                        <span class="calendar-month">${this.monthNames[month]}</span>
                        <span class="calendar-year">${year}</span>
                    </div>
                    <button class="calendar-nav-btn" id="next-month" aria-label="下个月">
                        <span class="nav-icon">›</span>
                    </button>
                </div>
                <div class="calendar-grid">
                    ${this.generateWeekHeader()}
                    ${this.generateCalendarDays()}
                </div>
            </div>
        `;
    }

    /**
     * 生成星期标题行
     */
    generateWeekHeader() {
        return `
            <div class="calendar-week-header">
                ${this.dayNames.map(day => 
                    `<div class="calendar-day-name">${day}</div>`
                ).join('')}
            </div>
        `;
    }

    /**
     * 生成日历日期网格
     */
    generateCalendarDays() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        // 获取当月第一天和最后一天
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        
        // 获取当月第一天是星期几（0=周日）
        const firstDayOfWeek = firstDay.getDay();
        
        // 获取当月天数
        const daysInMonth = lastDay.getDate();
        
        // 获取上个月的最后几天
        const prevMonth = new Date(year, month - 1, 0);
        const daysInPrevMonth = prevMonth.getDate();
        
        let daysHTML = '';
        let dayCount = 1;
        let nextMonthDay = 1;
        
        // 生成6周的日历网格
        for (let week = 0; week < 6; week++) {
            daysHTML += '<div class="calendar-week">';
            
            for (let day = 0; day < 7; day++) {
                const cellIndex = week * 7 + day;
                
                if (cellIndex < firstDayOfWeek) {
                    // 上个月的日期
                    const prevMonthDate = daysInPrevMonth - firstDayOfWeek + cellIndex + 1;
                    daysHTML += `
                        <div class="calendar-day prev-month" data-date="${year}-${month}-${prevMonthDate}">
                            <span class="day-number">${prevMonthDate}</span>
                        </div>
                    `;
                } else if (dayCount <= daysInMonth) {
                    // 当月的日期
                    const dateStr = `${year}-${month + 1}-${dayCount}`;
                    const isToday = this.isToday(year, month, dayCount);
                    const isSelected = this.isSelected(year, month, dayCount);
                    
                    daysHTML += `
                        <div class="calendar-day current-month ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" 
                             data-date="${dateStr}" 
                             data-day="${dayCount}"
                             tabindex="0"
                             role="button"
                             aria-label="${year}年${month + 1}月${dayCount}日">
                            <span class="day-number">${dayCount}</span>
                        </div>
                    `;
                    dayCount++;
                } else {
                    // 下个月的日期
                    const nextMonth = month + 1 > 11 ? 0 : month + 1;
                    const nextYear = month + 1 > 11 ? year + 1 : year;
                    daysHTML += `
                        <div class="calendar-day next-month" data-date="${nextYear}-${nextMonth + 1}-${nextMonthDay}">
                            <span class="day-number">${nextMonthDay}</span>
                        </div>
                    `;
                    nextMonthDay++;
                }
            }
            
            daysHTML += '</div>';
            
            // 如果已经显示完所有当月日期且下个月日期超过7天，停止生成
            if (dayCount > daysInMonth && nextMonthDay > 7) {
                break;
            }
        }
        
        return daysHTML;
    }

    /**
     * 检查是否为今天
     */
    isToday(year, month, day) {
        return year === this.today.getFullYear() && 
               month === this.today.getMonth() && 
               day === this.today.getDate();
    }

    /**
     * 检查是否为选中日期
     */
    isSelected(year, month, day) {
        if (!this.selectedDate) return false;
        return year === this.selectedDate.getFullYear() && 
               month === this.selectedDate.getMonth() && 
               day === this.selectedDate.getDate();
    }

    /**
     * 高亮今天的日期
     */
    highlightToday() {
        const todayElements = this.container.querySelectorAll('.calendar-day.today');
        todayElements.forEach(element => {
            element.classList.add('highlighted');
        });
    }

    /**
     * 更新月份显示
     */
    async updateMonth(direction) {
        try {
            await performanceUtils.measureInteraction('month-change', async () => {
                const oldMonth = this.currentDate.getMonth();
                const oldYear = this.currentDate.getFullYear();
                
                if (direction === 'prev') {
                    this.currentDate.setMonth(this.currentDate.getMonth() - 1);
                } else if (direction === 'next') {
                    this.currentDate.setMonth(this.currentDate.getMonth() + 1);
                }
                
                // 添加月份切换动画
                this.addMonthTransition(direction);
                
                // 使用批量DOM更新优化渲染
                performanceUtils.batchDOMUpdates(() => {
                    this.render();
                });
                
                // 触发月份变化事件
                this.dispatchMonthChangeEvent(oldMonth, oldYear, this.currentDate.getMonth(), this.currentDate.getFullYear());
                
                // 清除之前的选中状态（因为切换到了新月份）
                this.selectedDate = null;
            });
        } catch (error) {
            console.error('Month update failed:', error);
        }
    }

    /**
     * 添加月份切换动画
     */
    addMonthTransition(direction) {
        const calendarGrid = this.container.querySelector('.calendar-grid');
        if (calendarGrid) {
            calendarGrid.classList.add(`transition-${direction}`);
            setTimeout(() => {
                calendarGrid.classList.remove(`transition-${direction}`);
            }, 300);
        }
    }

    /**
     * 触发月份变化事件
     */
    dispatchMonthChangeEvent(oldMonth, oldYear, newMonth, newYear) {
        const event = new CustomEvent('monthChange', {
            detail: { 
                oldMonth, 
                oldYear, 
                newMonth, 
                newYear,
                monthName: this.monthNames[newMonth]
            },
            bubbles: true
        });
        this.container.dispatchEvent(event);
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 月份导航按钮
        const prevBtn = this.container.querySelector('#prev-month');
        const nextBtn = this.container.querySelector('#next-month');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => this.updateMonth('prev'));
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => this.updateMonth('next'));
        }

        // 日期点击事件（将在5.2任务中实现）
        this.container.addEventListener('click', (event) => {
            const dayElement = event.target.closest('.calendar-day.current-month');
            if (dayElement) {
                this.handleDateClick(dayElement);
            }
        });

        // 键盘导航支持 - 使用事件委托
        this.container.addEventListener('keydown', (event) => {
            const dayElement = event.target.closest('.calendar-day');
            if (dayElement) {
                this.handleKeyNavigation(event);
            }
        });
    }

    /**
     * 处理日期点击事件
     */
    async handleDateClick(dayElement) {
        if (!dayElement || !dayElement.classList) return;
        
        // 只处理当月的日期
        if (!dayElement.classList.contains('current-month')) return;
        
        try {
            await performanceUtils.measureInteraction('date-select', async () => {
                // 添加点击动画效果
                this.addClickAnimation(dayElement);
                
                // 批量更新DOM以提高性能
                performanceUtils.batchDOMUpdates(() => {
                    // 移除所有之前的选中状态
                    const prevSelected = this.container.querySelectorAll('.calendar-day.selected');
                    prevSelected.forEach(element => {
                        element.classList.remove('selected');
                    });

                    // 添加选中状态
                    dayElement.classList.add('selected');
                });
                
                // 更新选中日期
                const day = parseInt(dayElement.dataset.day);
                this.selectedDate = new Date(
                    this.currentDate.getFullYear(),
                    this.currentDate.getMonth(),
                    day
                );

                // 触发自定义事件
                this.dispatchDateSelectEvent(this.selectedDate);
                
                // 提供视觉反馈
                this.provideDateSelectFeedback(dayElement, this.selectedDate);
            });
        } catch (error) {
            console.error('Date selection failed:', error);
        }
    }

    /**
     * 添加点击动画效果
     */
    addClickAnimation(element) {
        element.classList.add('clicking');
        setTimeout(() => {
            element.classList.remove('clicking');
        }, 150);
    }

    /**
     * 提供日期选择的视觉反馈
     */
    provideDateSelectFeedback(dayElement, selectedDate) {
        // 添加选中动画
        dayElement.classList.add('select-animation');
        setTimeout(() => {
            dayElement.classList.remove('select-animation');
        }, 300);
        
        // 可以在这里添加其他反馈，如声音、震动等
        }年${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日`);
    }

    /**
     * 处理键盘导航
     */
    handleKeyNavigation(event) {
        const currentDay = event.target || event.currentTarget;
        if (!currentDay) return;
        
        let targetDay = null;

        switch (event.key) {
            case 'Enter':
            case ' ':
                if (event.preventDefault) event.preventDefault();
                if (currentDay.classList && currentDay.classList.contains('current-month')) {
                    this.handleDateClick(currentDay);
                }
                break;
            case 'ArrowLeft':
                if (event.preventDefault) event.preventDefault();
                targetDay = this.getNavigationTarget(currentDay, 'left');
                break;
            case 'ArrowRight':
                if (event.preventDefault) event.preventDefault();
                targetDay = this.getNavigationTarget(currentDay, 'right');
                break;
            case 'ArrowUp':
                if (event.preventDefault) event.preventDefault();
                targetDay = this.getNavigationTarget(currentDay, 'up');
                break;
            case 'ArrowDown':
                if (event.preventDefault) event.preventDefault();
                targetDay = this.getNavigationTarget(currentDay, 'down');
                break;
            case 'Home':
                if (event.preventDefault) event.preventDefault();
                targetDay = this.getFirstDayOfMonth();
                break;
            case 'End':
                if (event.preventDefault) event.preventDefault();
                targetDay = this.getLastDayOfMonth();
                break;
            case 'PageUp':
                if (event.preventDefault) event.preventDefault();
                this.updateMonth('prev');
                return;
            case 'PageDown':
                if (event.preventDefault) event.preventDefault();
                this.updateMonth('next');
                return;
        }

        if (targetDay && targetDay.classList && targetDay.classList.contains('current-month')) {
            if (targetDay.focus) targetDay.focus();
            // 添加导航视觉反馈
            this.addNavigationFeedback(targetDay);
        }
    }

    /**
     * 获取导航目标元素
     */
    getNavigationTarget(currentDay, direction) {
        switch (direction) {
            case 'left':
                return currentDay.previousElementSibling;
            case 'right':
                return currentDay.nextElementSibling;
            case 'up':
                return this.getDayInPreviousWeek(currentDay);
            case 'down':
                return this.getDayInNextWeek(currentDay);
            default:
                return null;
        }
    }

    /**
     * 获取当月第一天
     */
    getFirstDayOfMonth() {
        return this.container.querySelector('.calendar-day.current-month');
    }

    /**
     * 获取当月最后一天
     */
    getLastDayOfMonth() {
        const currentMonthDays = this.container.querySelectorAll('.calendar-day.current-month');
        return currentMonthDays[currentMonthDays.length - 1];
    }

    /**
     * 添加导航视觉反馈
     */
    addNavigationFeedback(element) {
        element.classList.add('keyboard-focus');
        setTimeout(() => {
            element.classList.remove('keyboard-focus');
        }, 200);
    }

    /**
     * 获取上一周的对应日期
     */
    getDayInPreviousWeek(currentDay) {
        const week = currentDay.parentElement;
        const prevWeek = week.previousElementSibling;
        if (prevWeek && prevWeek.classList.contains('calendar-week')) {
            const dayIndex = Array.from(week.children).indexOf(currentDay);
            return prevWeek.children[dayIndex];
        }
        return null;
    }

    /**
     * 获取下一周的对应日期
     */
    getDayInNextWeek(currentDay) {
        const week = currentDay.parentElement;
        const nextWeek = week.nextElementSibling;
        if (nextWeek && nextWeek.classList.contains('calendar-week')) {
            const dayIndex = Array.from(week.children).indexOf(currentDay);
            return nextWeek.children[dayIndex];
        }
        return null;
    }

    /**
     * 触发日期选择事件
     */
    dispatchDateSelectEvent(date) {
        const event = new CustomEvent('dateSelect', {
            detail: { date: date },
            bubbles: true
        });
        this.container.dispatchEvent(event);
    }

    /**
     * 获取当前显示的月份
     */
    getCurrentMonth() {
        return {
            year: this.currentDate.getFullYear(),
            month: this.currentDate.getMonth(),
            monthName: this.monthNames[this.currentDate.getMonth()]
        };
    }

    /**
     * 获取选中的日期
     */
    getSelectedDate() {
        return this.selectedDate;
    }

    /**
     * 设置选中的日期
     */
    setSelectedDate(date) {
        this.selectedDate = date;
        this.render();
    }

    /**
     * 跳转到指定月份
     */
    goToMonth(year, month) {
        this.currentDate = new Date(year, month, 1);
        this.render();
    }

    /**
     * 跳转到今天
     */
    goToToday() {
        this.currentDate = new Date();
        this.selectedDate = new Date();
        this.render();
    }

    /**
     * 销毁组件
     */
    destroy() {
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}

// 导出组件类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CalendarComponent;
}