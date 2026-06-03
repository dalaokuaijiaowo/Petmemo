const express = require('express');
const router = express.Router();
const Todo = require('../models/todo');
const { authenticate } = require('../middleware/auth');
const { validateTodoData, buildTodoQuery, buildDateRangeQuery, getTodayQuery, getOverdueQuery } = require('../utils/validators');

// 数据转换函数
const transformTodoData = (data) => {
    if (Array.isArray(data)) {
        return data.map(item => {
            const transformed = { ...item };
            if (transformed._id) {
                transformed.id = transformed._id;
                delete transformed._id;
            }
            delete transformed.__v;
            return transformed;
        });
    } else {
        const transformed = { ...data };
        if (transformed._id) {
            transformed.id = transformed._id;
            delete transformed._id;
        }
        delete transformed.__v;
        return transformed;
    }
};

// 获取所有待办事项
router.get('/get-todo', authenticate, async (req, res) => {
    try {
        // 构建查询条件，只查询当前用户的数据
        const query = { userId: req.user._id, ...buildTodoQuery(req.query) };
        
        // 执行查询并排序
        const todos = await Todo.aggregate([
            { $match: query },
            {
                $addFields: {
                    priorityOrder: {
                        $switch: {
                            branches: [
                                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                                { case: { $eq: ['$priority', 'low'] }, then: 1 }
                            ],
                            default: 2
                        }
                    },
                    isOverdue: {
                        $and: [
                            { $eq: ['$isCompleted', false] },
                            { $lt: ['$dueDate', new Date()] }
                        ]
                    }
                }
            },
            {
                $sort: {
                    isCompleted: 1,      // 未完成的在前
                    priorityOrder: -1,   // 高优先级在前
                    dueDate: 1,         // 截止日期近的在前
                    createdAt: -1       // 最新创建的在前
                }
            }
        ]);
        
        // 转换数据格式
        const transformedTodos = transformTodoData(todos);
        res.json(transformedTodos);
    } catch (error) {
        console.error('获取待办事项失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 按日期范围获取待办事项
router.get('/get-todo/range', authenticate, async (req, res) => {
    try {
        const { start, end } = req.query;
        
        if (!start && !end) {
            return res.status(400).json({ message: '请提供开始日期或结束日期' });
        }
        
        const query = { userId: req.user._id, ...buildDateRangeQuery(start, end) };
        
        // 使用聚合查询来统一排序逻辑
        const todos = await Todo.aggregate([
            { $match: query },
            {
                $addFields: {
                    priorityOrder: {
                        $switch: {
                            branches: [
                                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                                { case: { $eq: ['$priority', 'low'] }, then: 1 }
                            ],
                            default: 2
                        }
                    },
                    isOverdue: {
                        $and: [
                            { $eq: ['$isCompleted', false] },
                            { $lt: ['$dueDate', new Date()] }
                        ]
                    }
                }
            },
            {
                $sort: {
                    isCompleted: 1,      // 未完成的在前
                    priorityOrder: -1,   // 高优先级在前
                    dueDate: 1,         // 截止日期近的在前
                    createdAt: -1       // 最新创建的在前
                }
            }
        ]);
        
        // 转换数据格式
        const transformedTodos = transformTodoData(todos);
        res.json(transformedTodos);
    } catch (error) {
        console.error('获取日期范围待办事项失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 获取今日待办事项
router.get('/get-todo/today', authenticate, async (req, res) => {
    try {
        const query = { userId: req.user._id, ...getTodayQuery() };
        
        // 使用聚合查询来统一排序逻辑
        const todos = await Todo.aggregate([
            { $match: query },
            {
                $addFields: {
                    priorityOrder: {
                        $switch: {
                            branches: [
                                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                                { case: { $eq: ['$priority', 'low'] }, then: 1 }
                            ],
                            default: 2
                        }
                    }
                }
            },
            {
                $sort: {
                    isCompleted: 1,      // 未完成的在前
                    priorityOrder: -1,   // 高优先级在前
                    dueTime: 1,         // 时间早的在前
                    createdAt: -1       // 最新创建的在前
                }
            }
        ]);
        
        // 转换数据格式
        const transformedTodos = transformTodoData(todos);
        res.json(transformedTodos);
    } catch (error) {
        console.error('获取今日待办事项失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 添加新的待办事项
router.post('/add-todo', authenticate, async (req, res) => {
    try {
        const { 
            value, 
            isCompleted = false, 
            dueDate, 
            dueTime, 
            reminder, 
            reminderType = 'once',
            reminderTime,
            repeatDays,
            priority = 'medium', 
            category = '默认' 
        } = req.body;
        
        // 数据验证
        const validation = validateTodoData(req.body);
        if (!validation.isValid) {
            return res.status(400).json({ 
                message: '数据验证失败', 
                errors: validation.errors 
            });
        }

        // 创建新的待办事项
        const todoData = {
            userId: req.user._id,
            value,
            isCompleted,
            priority,
            category
        };

        // 只有在提供了有效值时才添加可选字段
        if (dueDate) todoData.dueDate = new Date(dueDate);
        if (dueTime) todoData.dueTime = dueTime;
        if (reminder) todoData.reminder = new Date(reminder);
        if (reminderType) todoData.reminderType = reminderType;
        if (reminderTime) todoData.reminderTime = reminderTime;
        if (repeatDays && Array.isArray(repeatDays)) todoData.repeatDays = repeatDays;

        const newTodo = new Todo(todoData);
        const savedTodo = await newTodo.save();
        
        res.status(201).json(savedTodo);
    } catch (error) {
        console.error('添加待办事项失败:', error);
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            res.status(400).json({ message: '数据验证失败', errors });
        } else {
            res.status(500).json({ message: '服务器错误' });
        }
    }
});

// 更新待办事项
router.post('/update-todo/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;
        
        // 查找待办事项（只能操作自己的数据）
        const todo = await Todo.findOne({ _id: id, userId: req.user._id });
        if (!todo) {
            return res.status(404).json({ message: '待办事项不存在或无权限操作' });
        }

        // 如果只是切换完成状态（兼容旧版本）
        if (Object.keys(updateData).length === 0) {
            todo.isCompleted = !todo.isCompleted;
        } else {
            // 验证更新数据
            const validation = validateTodoData({ ...todo.toObject(), ...updateData });
            if (!validation.isValid) {
                return res.status(400).json({ 
                    message: '数据验证失败', 
                    errors: validation.errors 
                });
            }

            // 更新字段
            Object.keys(updateData).forEach(key => {
                if (key === 'dueDate' && updateData[key]) {
                    todo[key] = new Date(updateData[key]);
                } else if (key === 'reminder' && updateData[key]) {
                    todo[key] = new Date(updateData[key]);
                } else if (updateData[key] !== undefined) {
                    todo[key] = updateData[key];
                }
            });
        }

        const updatedTodo = await todo.save();
        res.json(updatedTodo);
    } catch (error) {
        console.error('更新待办事项失败:', error);
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            res.status(400).json({ message: '数据验证失败', errors });
        } else {
            res.status(500).json({ message: '服务器错误' });
        }
    }
});

// 删除待办事项
router.post('/del-todo/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        
        const deletedTodo = await Todo.findOneAndDelete({ _id: id, userId: req.user._id });
        if (!deletedTodo) {
            return res.status(404).json({ message: '待办事项不存在或无权限操作' });
        }

        res.json({ message: '删除成功', deletedTodo });
    } catch (error) {
        console.error('删除待办事项失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 获取统计信息
router.get('/stats', authenticate, async (req, res) => {
    try {
        const now = new Date();
        const userId = req.user._id;
        const today = { userId, ...getTodayQuery() };
        const overdue = { userId, ...getOverdueQuery() };
        
        const [total, completed, pending, todayCount, overdueCount, categoryStats] = await Promise.all([
            Todo.countDocuments({ userId }),
            Todo.countDocuments({ userId, isCompleted: true }),
            Todo.countDocuments({ userId, isCompleted: false }),
            Todo.countDocuments(today),
            Todo.countDocuments(overdue),
            Todo.aggregate([
                { $match: { userId } },
                { $group: { _id: '$category', count: { $sum: 1 } } },
                { $sort: { count: -1 } }
            ])
        ]);
        
        res.json({
            total,
            completed,
            pending,
            today: todayCount,
            overdue: overdueCount,
            categories: categoryStats
        });
    } catch (error) {
        console.error('获取统计信息失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 获取提醒统计信息
router.get('/reminder-stats', authenticate, async (req, res) => {
    try {
        const userId = req.user._id;
        
        const [totalReminders, onceReminders, dailyReminders, weeklyReminders, todayReminders] = await Promise.all([
            Todo.countDocuments({ userId, reminder: { $exists: true, $ne: null } }),
            Todo.countDocuments({ userId, reminderType: 'once', isCompleted: false }),
            Todo.countDocuments({ userId, reminderType: 'daily', isCompleted: false }),
            Todo.countDocuments({ userId, reminderType: 'weekly', isCompleted: false }),
            Todo.countDocuments({ 
                userId, 
                reminder: { $exists: true, $ne: null },
                isCompleted: false,
                $or: [
                    { reminderType: 'once', reminder: { $lte: new Date() } },
                    { reminderType: 'daily' },
                    { reminderType: 'weekly' }
                ]
            })
        ]);
        
        res.json({
            total: totalReminders,
            once: onceReminders,
            daily: dailyReminders,
            weekly: weeklyReminders,
            today: todayReminders
        });
    } catch (error) {
        console.error('获取提醒统计失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 获取需要提醒的待办事项
router.get('/reminders', authenticate, async (req, res) => {
    try {
        const { type, limit = 20, skip = 0 } = req.query;
        
        const query = { userId: req.user._id, isCompleted: false };
        
        // 根据类型过滤
        if (type) {
            query.reminderType = type;
        }
        
        // 只查询有提醒的待办事项
        query.reminder = { $exists: true, $ne: null };
        
        const todos = await Todo.find(query)
            .sort({ reminder: 1, priority: -1, createdAt: -1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit));

        const total = await Todo.countDocuments(query);

        // 转换数据格式并添加虚拟字段
        const transformedTodos = transformTodoData(todos.map(todo => {
            const todoObj = todo.toObject();
            todoObj.nextReminderTime = todo.nextReminderTime;
            todoObj.shouldSendReminder = todo.shouldSendReminder();
            return todoObj;
        }));

        res.json({
            todos: transformedTodos,
            total,
            hasMore: total > (parseInt(skip) + parseInt(limit))
        });
    } catch (error) {
        console.error('获取提醒列表失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 更新提醒状态（标记为已发送）
router.post('/reminder-sent/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        
        const todo = await Todo.findOne({ _id: id, userId: req.user._id });
        if (!todo) {
            return res.status(404).json({ message: '待办事项不存在或无权限操作' });
        }

        if (!todo.reminder) {
            return res.status(400).json({ message: '该待办事项没有设置提醒' });
        }

        // 更新最后提醒发送时间
        await todo.updateLastReminderSent();

        res.json({
            success: true,
            message: '提醒状态已更新',
            lastReminderSent: todo.lastReminderSent
        });
    } catch (error) {
        console.error('更新提醒状态失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 批量更新提醒状态
router.post('/reminder-sent-batch', authenticate, async (req, res) => {
    try {
        const { ids } = req.body;
        
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请提供有效的待办事项ID列表' });
        }

        const todos = await Todo.find({ 
            _id: { $in: ids }, 
            userId: req.user._id,
            reminder: { $exists: true, $ne: null }
        });

        if (todos.length === 0) {
            return res.status(404).json({ message: '没有找到有效的待办事项' });
        }

        // 批量更新最后提醒发送时间
        const updatePromises = todos.map(todo => todo.updateLastReminderSent());
        await Promise.all(updatePromises);

        res.json({
            success: true,
            message: `已更新 ${todos.length} 个待办事项的提醒状态`,
            updatedCount: todos.length
        });
    } catch (error) {
        console.error('批量更新提醒状态失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 获取提醒配置选项
router.get('/reminder-options', authenticate, async (req, res) => {
    try {
        const options = {
            reminderTypes: [
                { value: 'once', label: '一次性提醒' },
                { value: 'daily', label: '每日提醒' },
                { value: 'weekly', label: '每周提醒' }
            ],
            weekDays: [
                { value: 0, label: '周日' },
                { value: 1, label: '周一' },
                { value: 2, label: '周二' },
                { value: 3, label: '周三' },
                { value: 4, label: '周四' },
                { value: 5, label: '周五' },
                { value: 6, label: '周六' }
            ],
            defaultReminderTime: '09:00',
            timeIntervals: [
                { value: '08:00', label: '08:00' },
                { value: '09:00', label: '09:00' },
                { value: '10:00', label: '10:00' },
                { value: '12:00', label: '12:00' },
                { value: '14:00', label: '14:00' },
                { value: '16:00', label: '16:00' },
                { value: '18:00', label: '18:00' },
                { value: '20:00', label: '20:00' }
            ]
        };

        res.json(options);
    } catch (error) {
        console.error('获取提醒配置选项失败:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

module.exports = router; 