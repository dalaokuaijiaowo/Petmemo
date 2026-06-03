// 数据验证工具函数

// 验证日期格式 (YYYY-MM-DD)
const isValidDate = (dateString) => {
    if (!dateString) return true; // 允许为空
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateString)) return false;
    
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date) && dateString === date.toISOString().split('T')[0];
};

// 验证时间格式 (HH:MM)
const isValidTime = (timeString) => {
    if (!timeString) return true; // 允许为空
    const regex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return regex.test(timeString);
};

// 验证优先级
const isValidPriority = (priority) => {
    const validPriorities = ['low', 'medium', 'high'];
    return validPriorities.includes(priority);
};

// 验证提醒类型
const isValidReminderType = (reminderType) => {
    const validTypes = ['once', 'daily', 'weekly'];
    return validTypes.includes(reminderType);
};

// 验证重复天数
const isValidRepeatDays = (repeatDays) => {
    if (!repeatDays || !Array.isArray(repeatDays)) return true; // 允许为空
    return repeatDays.every(day => Number.isInteger(day) && day >= 0 && day <= 6);
};

// 验证提醒时间不能晚于截止时间
const isValidReminder = (reminder, dueDate, dueTime) => {
    if (!reminder) return true; // 允许为空
    
    if (!dueDate) return false; // 如果没有截止日期，不能设置提醒
    
    const reminderTime = new Date(reminder);
    const dueDateTime = new Date(dueDate);
    
    if (dueTime) {
        const [hours, minutes] = dueTime.split(':');
        dueDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    } else {
        dueDateTime.setHours(23, 59, 59, 999);
    }
    
    return reminderTime <= dueDateTime;
};

// 验证提醒配置的一致性
const validateReminderConsistency = (reminderType, reminderTime, repeatDays) => {
    if (!reminderType) return true; // 如果没有设置提醒类型，跳过验证
    
    switch (reminderType) {
        case 'once':
            // 一次性提醒不需要特殊验证
            return true;
        case 'daily':
            // 每日提醒需要设置提醒时间
            if (!reminderTime) {
                return false;
            }
            return true;
        case 'weekly':
            // 每周提醒需要设置提醒时间和重复天数
            if (!reminderTime || !repeatDays || repeatDays.length === 0) {
                return false;
            }
            return true;
        default:
            return false;
    }
};

// 验证如果设置了时间，必须设置日期
const validateDateTimeConsistency = (dueDate, dueTime) => {
    if (dueTime && !dueDate) {
        return false; // 如果设置了时间但没有日期，返回false
    }
    return true;
};

// 综合验证待办事项数据
const validateTodoData = (data) => {
    const errors = [];
    
    // 验证必填字段
    if (!data.value || data.value.trim() === '') {
        errors.push('待办事项内容不能为空');
    }
    
    // 验证日期格式
    if (data.dueDate && !isValidDate(data.dueDate)) {
        errors.push('截止日期格式错误，请使用 YYYY-MM-DD 格式');
    }
    
    // 验证时间格式
    if (data.dueTime && !isValidTime(data.dueTime)) {
        errors.push('截止时间格式错误，请使用 HH:MM 格式');
    }
    
    // 验证优先级
    if (data.priority && !isValidPriority(data.priority)) {
        errors.push('优先级必须是 low、medium 或 high 之一');
    }
    
    // 验证提醒类型
    if (data.reminderType && !isValidReminderType(data.reminderType)) {
        errors.push('提醒类型必须是 once、daily 或 weekly 之一');
    }
    
    // 验证提醒时间格式
    if (data.reminderTime && !isValidTime(data.reminderTime)) {
        errors.push('提醒时间格式错误，请使用 HH:MM 格式');
    }
    
    // 验证重复天数
    if (data.repeatDays && !isValidRepeatDays(data.repeatDays)) {
        errors.push('重复天数必须是0-6之间的整数数组');
    }
    
    // 验证日期时间一致性
    if (!validateDateTimeConsistency(data.dueDate, data.dueTime)) {
        errors.push('如果设置了截止时间，必须同时设置截止日期');
    }
    
    // 验证提醒时间
    if (data.reminder && !isValidReminder(data.reminder, data.dueDate, data.dueTime)) {
        errors.push('提醒时间不能晚于截止时间，且必须在设置截止日期后才能设置提醒');
    }
    
    // 验证提醒配置一致性
    if (!validateReminderConsistency(data.reminderType, data.reminderTime, data.repeatDays)) {
        if (data.reminderType === 'daily') {
            errors.push('每日提醒必须设置提醒时间');
        } else if (data.reminderType === 'weekly') {
            errors.push('每周提醒必须设置提醒时间和重复天数');
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
};

// 构建查询条件
const buildTodoQuery = (params) => {
    const query = {};
    
    // 按日期查询
    if (params.date) {
        const startDate = new Date(params.date);
        const endDate = new Date(params.date);
        endDate.setDate(endDate.getDate() + 1);
        query.dueDate = { $gte: startDate, $lt: endDate };
    }
    
    // 按分类查询
    if (params.category) {
        query.category = new RegExp(params.category, 'i');
    }
    
    // 按优先级查询
    if (params.priority) {
        query.priority = params.priority;
    }
    
    // 按完成状态查询
    if (params.completed !== undefined) {
        query.isCompleted = params.completed === 'true';
    }
    
    // 查询逾期任务
    if (params.overdue === 'true') {
        const now = new Date();
        query.dueDate = { $lt: now };
        query.isCompleted = false;
    }
    
    // 按提醒类型查询
    if (params.reminderType) {
        query.reminderType = params.reminderType;
    }
    
    // 查询有提醒的任务
    if (params.hasReminder === 'true') {
        query.reminder = { $exists: true, $ne: null };
    }
    
    return query;
};

// 构建日期范围查询
const buildDateRangeQuery = (startDate, endDate) => {
    const query = {};
    
    if (startDate || endDate) {
        query.dueDate = {};
        
        if (startDate) {
            query.dueDate.$gte = new Date(startDate);
        }
        
        if (endDate) {
            const end = new Date(endDate);
            end.setDate(end.getDate() + 1); // 包含结束日期
            query.dueDate.$lt = end;
        }
    }
    
    return query;
};

// 获取今日查询条件
const getTodayQuery = () => {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    
    return {
        dueDate: {
            $gte: startOfDay,
            $lt: endOfDay
        }
    };
};

// 获取逾期查询条件
const getOverdueQuery = () => {
    const now = new Date();
    return {
        dueDate: { $lt: now },
        isCompleted: false
    };
};

// 获取需要提醒的查询条件
const getReminderQuery = () => {
    const now = new Date();
    return {
        isCompleted: false,
        reminder: { $exists: true, $ne: null }
    };
};

module.exports = {
    isValidDate,
    isValidTime,
    isValidPriority,
    isValidReminderType,
    isValidRepeatDays,
    isValidReminder,
    validateReminderConsistency,
    validateDateTimeConsistency,
    validateTodoData,
    buildTodoQuery,
    buildDateRangeQuery,
    getTodayQuery,
    getOverdueQuery,
    getReminderQuery
}; 