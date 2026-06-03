const mongoose = require('mongoose');

// 定义 Todo 模型的 Schema
const todoSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    value: {
        type: String,
        required: [true, '待办事项内容不能为空'],
        trim: true
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    // 新增时间相关字段
    dueDate: {
        type: Date,
        required: false
    },
    dueTime: {
        type: String,
        required: false,
        validate: {
            validator: function(v) {
                if (!v) return true; // 允许为空
                return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
            },
            message: '时间格式必须为 HH:MM (24小时制)'
        }
    },
    // 提醒相关字段
    reminder: {
        type: Date,
        required: false
    },
    reminderType: {
        type: String,
        enum: ['once', 'daily', 'weekly'],
        default: 'once',
        required: function() {
            return this.reminder !== undefined;
        }
    },
    reminderTime: {
        type: String,
        required: false,
        validate: {
            validator: function(v) {
                if (!v) return true; // 允许为空
                return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
            },
            message: '提醒时间格式必须为 HH:MM (24小时制)'
        }
    },
    // 重复提醒相关字段
    repeatDays: {
        type: [Number], // 0-6 表示周日到周六
        required: false,
        validate: {
            validator: function(v) {
                if (!v || v.length === 0) return true;
                return v.every(day => day >= 0 && day <= 6);
            },
            message: '重复天数必须是0-6之间的数字'
        }
    },
    lastReminderSent: {
        type: Date,
        required: false
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    category: {
        type: String,
        required: false,
        trim: true,
        default: '默认'
    }
}, {
    // 添加时间戳字段：createdAt 和 updatedAt
    timestamps: true
});

// 添加索引以提高查询性能
todoSchema.index({ userId: 1, dueDate: 1, priority: -1 });
todoSchema.index({ userId: 1, category: 1 });
todoSchema.index({ userId: 1, isCompleted: 1, priority: -1, dueDate: 1 });
todoSchema.index({ userId: 1, reminder: 1, isCompleted: 1 }); // 提醒索引
todoSchema.index({ reminderType: 1, isCompleted: 1 }); // 提醒类型索引

// 添加虚拟字段：是否逾期
todoSchema.virtual('isOverdue').get(function() {
    if (!this.dueDate) return false;
    const now = new Date();
    const dueDateTime = new Date(this.dueDate);
    
    if (this.dueTime) {
        const [hours, minutes] = this.dueTime.split(':');
        dueDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    } else {
        dueDateTime.setHours(23, 59, 59, 999); // 如果没有设置时间，默认为当天结束
    }
    
    return !this.isCompleted && now > dueDateTime;
});

// 添加虚拟字段：下次提醒时间
todoSchema.virtual('nextReminderTime').get(function() {
    if (!this.reminder || this.isCompleted) return null;
    
    const now = new Date();
    const reminderTime = new Date(this.reminder);
    
    switch (this.reminderType) {
        case 'once':
            return reminderTime > now ? reminderTime : null;
        case 'daily':
            if (this.reminderTime) {
                const [hours, minutes] = this.reminderTime.split(':');
                const nextReminder = new Date();
                nextReminder.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                
                // 如果今天的时间已过，设置为明天
                if (nextReminder <= now) {
                    nextReminder.setDate(nextReminder.getDate() + 1);
                }
                return nextReminder;
            }
            return null;
        case 'weekly':
            if (this.repeatDays && this.repeatDays.length > 0 && this.reminderTime) {
                const [hours, minutes] = this.reminderTime.split(':');
                const today = now.getDay();
                
                // 找到下一个重复的日期
                const sortedDays = [...this.repeatDays].sort((a, b) => a - b);
                let nextDay = sortedDays.find(day => day > today);
                
                if (!nextDay) {
                    nextDay = sortedDays[0]; // 如果本周没有，取下周第一个
                }
                
                const nextReminder = new Date();
                const daysToAdd = nextDay > today ? nextDay - today : 7 - today + nextDay;
                nextReminder.setDate(nextReminder.getDate() + daysToAdd);
                nextReminder.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                
                return nextReminder;
            }
            return null;
        default:
            return null;
    }
});

// 添加实例方法：格式化截止时间
todoSchema.methods.getFormattedDueDateTime = function() {
    if (!this.dueDate) return null;
    
    const date = this.dueDate.toISOString().split('T')[0];
    const time = this.dueTime || '23:59';
    
    return {
        date,
        time,
        datetime: new Date(`${date}T${time}:00`)
    };
};

// 添加实例方法：格式化提醒时间
todoSchema.methods.getFormattedReminderTime = function() {
    if (!this.reminder) return null;
    
    const date = this.reminder.toISOString().split('T')[0];
    const time = this.reminderTime || '09:00';
    
    return {
        date,
        time,
        datetime: new Date(`${date}T${time}:00`)
    };
};

// 添加实例方法：检查是否需要发送提醒
todoSchema.methods.shouldSendReminder = function() {
    if (!this.reminder || this.isCompleted) return false;
    
    const now = new Date();
    
    switch (this.reminderType) {
        case 'once':
            return this.reminder <= now && (!this.lastReminderSent || this.lastReminderSent < this.reminder);
        case 'daily':
            if (!this.reminderTime) return false;
            const [hours, minutes] = this.reminderTime.split(':');
            const todayReminder = new Date();
            todayReminder.setHours(parseInt(hours), parseInt(minutes), 0, 0);
            
            // 检查今天是否已经发送过提醒
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const lastReminderToday = this.lastReminderSent && 
                this.lastReminderSent >= today && 
                this.lastReminderSent < new Date(today.getTime() + 24 * 60 * 60 * 1000);
            
            return now >= todayReminder && !lastReminderToday;
        case 'weekly':
            if (!this.repeatDays || !this.reminderTime) return false;
            const todayDay = now.getDay();
            if (!this.repeatDays.includes(todayDay)) return false;
            
            const [weekHours, weekMinutes] = this.reminderTime.split(':');
            const weekReminder = new Date();
            weekReminder.setHours(parseInt(weekHours), parseInt(weekMinutes), 0, 0);
            
            // 检查本周是否已经发送过提醒
            const weekStart = new Date();
            weekStart.setDate(weekStart.getDate() - weekStart.getDay());
            weekStart.setHours(0, 0, 0, 0);
            const lastReminderThisWeek = this.lastReminderSent && 
                this.lastReminderSent >= weekStart;
            
            return now >= weekReminder && !lastReminderThisWeek;
        default:
            return false;
    }
};

// 添加实例方法：更新最后提醒时间
todoSchema.methods.updateLastReminderSent = function() {
    this.lastReminderSent = new Date();
    return this.save();
};

// 添加静态方法：自定义排序
todoSchema.statics.getSortedTodos = function(query = {}) {
    return this.find(query).sort({
        isCompleted: 1,        // 未完成的在前
        priority: -1,          // 高优先级在前 (需要转换为数字)
        dueDate: 1,           // 截止日期近的在前
        createdAt: -1         // 最新创建的在前
    });
};

// 配置 JSON 输出格式
todoSchema.set('toJSON', {
    virtuals: true,    // 包含虚拟字段
    versionKey: false, // 不包含 __v 字段
    transform: function(doc, ret) {
        // 将 _id 重命名为 id，并删除原来的 _id
        ret.id = ret._id;
        delete ret._id;
        return ret;
    }
});

// 配置 toObject 格式（用于内部处理）
todoSchema.set('toObject', {
    virtuals: true,
    versionKey: false,
    transform: function(doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        return ret;
    }
});

// 创建并导出 Todo 模型
module.exports = mongoose.model('Todo', todoSchema); 