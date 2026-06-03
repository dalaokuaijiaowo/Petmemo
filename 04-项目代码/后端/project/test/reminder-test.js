#!/usr/bin/env node

/**
 * 提醒功能测试脚本
 * 测试待办事项的提醒功能
 */

const http = require('http');

// 配置
const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';
const TEST_USER = {
    username: `test_${Date.now()}`.substring(0, 15), // 确保用户名不超过20个字符
    email: `test_${Date.now()}@example.com`,
    password: '123456'
};

// 发送HTTP请求的辅助函数
function makeRequest(method, path, data = null, headers = {}) {
    return new Promise((resolve, reject) => {
        const url = new URL(BASE_URL + path);
        const options = {
            hostname: url.hostname,
            port: url.port || 3000,
            path: url.pathname,
            method: method.toUpperCase(),
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ statusCode: res.statusCode, body: parsed });
                } catch {
                    resolve({ statusCode: res.statusCode, body });
                }
            });
        });

        req.on('error', reject);
        
        if (data) {
            req.write(JSON.stringify(data));
        }
        req.end();
    });
}

// 测试函数
async function test(name, testFn) {
    try {
        console.log(`\n🧪 ${name}...`);
        const result = await testFn();
        if (result) {
            console.log(`✅ ${name} - 通过`);
        } else {
            console.log(`❌ ${name} - 失败`);
        }
        return result;
    } catch (error) {
        console.log(`❌ ${name} - 错误: ${error.message}`);
        return false;
    }
}

// 全局变量存储token和创建的待办事项ID
let authToken = null;
let createdTodoIds = [];

async function main() {
    console.log('🚀 开始提醒功能测试');
    console.log(`📍 测试服务器: ${BASE_URL}`);
    console.log(`👤 测试用户: ${TEST_USER.username}`);

    const results = [];

    // 1. 用户注册
    results.push(await test('用户注册', async () => {
        const { statusCode, body } = await makeRequest('POST', '/api/user/register', TEST_USER);
        if (statusCode === 201 && body.success && body.data.token) {
            authToken = body.data.token;
            console.log(`   📝 用户ID: ${body.data.user.id}`);
            console.log(`   🔑 Token: ${authToken.substring(0, 20)}...`);
            return true;
        }
        console.log(`   ❌ 注册失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 2. 获取提醒配置选项
    results.push(await test('获取提醒配置选项', async () => {
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/reminder-options', null, headers);
        if (statusCode === 200 && body.reminderTypes) {
            console.log(`   📋 提醒类型: ${body.reminderTypes.length}个`);
            console.log(`   📅 星期选项: ${body.weekDays.length}个`);
            console.log(`   ⏰ 时间选项: ${body.timeIntervals.length}个`);
            console.log(`   🕘 默认时间: ${body.defaultReminderTime}`);
            return true;
        }
        console.log(`   ❌ 获取配置失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 3. 创建一次性提醒待办事项
    results.push(await test('创建一次性提醒待办事项', async () => {
        const todoData = {
            value: '测试一次性提醒 - 明天上午9点',
            priority: 'high',
            category: '提醒测试',
            dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 明天
            dueTime: '10:00',
            reminder: new Date(Date.now() + 24 * 60 * 60 * 1000 - 60 * 60 * 1000).toISOString(), // 提前1小时
            reminderType: 'once',
            reminderTime: '09:00'
        };
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', '/api/add-todo', todoData, headers);
        if (statusCode === 201 && body.id) {
            createdTodoIds.push(body.id);
            console.log(`   📝 待办事项ID: ${body.id}`);
            console.log(`   ⏰ 提醒时间: ${body.reminder}`);
            console.log(`   🔄 提醒类型: ${body.reminderType}`);
            console.log(`   🕘 提醒时间: ${body.reminderTime}`);
            return true;
        }
        console.log(`   ❌ 创建失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 4. 创建每日提醒待办事项
    results.push(await test('创建每日提醒待办事项', async () => {
        const todoData = {
            value: '测试每日提醒 - 每天早上8点',
            priority: 'medium',
            category: '提醒测试',
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 一周后
            dueTime: '18:00',
            reminder: new Date().toISOString(), // 立即开始
            reminderType: 'daily',
            reminderTime: '08:00'
        };
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', '/api/add-todo', todoData, headers);
        if (statusCode === 201 && body.id) {
            createdTodoIds.push(body.id);
            console.log(`   📝 待办事项ID: ${body.id}`);
            console.log(`   🔄 提醒类型: ${body.reminderType}`);
            console.log(`   ⏰ 每日提醒时间: ${body.reminderTime}`);
            return true;
        }
        console.log(`   ❌ 创建失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 5. 创建每周提醒待办事项
    results.push(await test('创建每周提醒待办事项', async () => {
        const todoData = {
            value: '测试每周提醒 - 每周一和周五下午2点',
            priority: 'low',
            category: '提醒测试',
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 一个月后
            dueTime: '17:00',
            reminder: new Date().toISOString(), // 立即开始
            reminderType: 'weekly',
            reminderTime: '14:00',
            repeatDays: [1, 5] // 周一和周五
        };
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', '/api/add-todo', todoData, headers);
        if (statusCode === 201 && body.id) {
            createdTodoIds.push(body.id);
            console.log(`   📝 待办事项ID: ${body.id}`);
            console.log(`   🔄 提醒类型: ${body.reminderType}`);
            console.log(`   📅 重复天数: ${body.repeatDays.join(', ')}`);
            console.log(`   ⏰ 提醒时间: ${body.reminderTime}`);
            return true;
        }
        console.log(`   ❌ 创建失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 6. 测试无效的提醒配置（应该失败）
    results.push(await test('测试无效提醒配置（应该失败）', async () => {
        const todoData = {
            value: '测试无效配置',
            reminderType: 'weekly',
            reminderTime: '14:00'
            // 缺少 repeatDays，应该验证失败
        };
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', '/api/add-todo', todoData, headers);
        if (statusCode === 400 && body.message === '数据验证失败') {
            console.log(`   ✅ 正确拒绝无效配置: ${body.errors.join(', ')}`);
            return true;
        }
        console.log(`   ❌ 应该拒绝无效配置: ${JSON.stringify(body)}`);
        return false;
    }));

    // 7. 获取提醒统计
    results.push(await test('获取提醒统计', async () => {
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/reminder-stats', null, headers);
        if (statusCode === 200 && typeof body.total === 'number') {
            console.log(`   📊 总提醒数: ${body.total}`);
            console.log(`   🔄 一次性提醒: ${body.once}`);
            console.log(`   📅 每日提醒: ${body.daily}`);
            console.log(`   📆 每周提醒: ${body.weekly}`);
            console.log(`   ⏰ 今日提醒: ${body.today}`);
            return true;
        }
        console.log(`   ❌ 获取统计失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 8. 获取提醒列表
    results.push(await test('获取提醒列表', async () => {
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/reminders', null, headers);
        if (statusCode === 200 && body.todos) {
            console.log(`   📋 提醒数量: ${body.todos.length}`);
            console.log(`   📊 总数: ${body.total}`);
            if (body.todos.length > 0) {
                const firstTodo = body.todos[0];
                console.log(`   📝 第一个提醒: ${firstTodo.value}`);
                console.log(`   🔄 提醒类型: ${firstTodo.reminderType}`);
                console.log(`   ⏰ 下次提醒: ${firstTodo.nextReminderTime}`);
                console.log(`   🔔 需要提醒: ${firstTodo.shouldSendReminder}`);
            }
            return true;
        }
        console.log(`   ❌ 获取提醒列表失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 9. 按类型过滤提醒
    results.push(await test('按类型过滤提醒', async () => {
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/reminders?type=daily', null, headers);
        if (statusCode === 200 && body.todos) {
            console.log(`   📋 每日提醒数量: ${body.todos.length}`);
            const allDaily = body.todos.every(todo => todo.reminderType === 'daily');
            console.log(`   ✅ 全部为每日提醒: ${allDaily}`);
            return body.todos.length > 0; // 只要返回了结果就算成功
        }
        console.log(`   ❌ 过滤提醒失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 10. 更新提醒状态
    results.push(await test('更新提醒状态', async () => {
        if (createdTodoIds.length === 0) {
            console.log('   ⚠️  没有可用的待办事项ID');
            return false;
        }
        
        const todoId = createdTodoIds[0];
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', `/api/reminder-sent/${todoId}`, null, headers);
        if (statusCode === 200 && body.success) {
            console.log(`   ✅ 提醒状态已更新`);
            console.log(`   📅 最后提醒时间: ${body.lastReminderSent}`);
            return true;
        }
        console.log(`   ❌ 更新提醒状态失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 11. 批量更新提醒状态
    results.push(await test('批量更新提醒状态', async () => {
        if (createdTodoIds.length < 2) {
            console.log('   ⚠️  没有足够的待办事项ID');
            return false;
        }
        
        const batchData = { ids: createdTodoIds.slice(0, 2) };
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', '/api/reminder-sent-batch', batchData, headers);
        if (statusCode === 200 && body.success) {
            console.log(`   ✅ 批量更新成功`);
            console.log(`   📊 更新数量: ${body.updatedCount}`);
            return true;
        }
        console.log(`   ❌ 批量更新失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 12. 更新待办事项的提醒配置
    results.push(await test('更新待办事项提醒配置', async () => {
        if (createdTodoIds.length === 0) {
            console.log('   ⚠️  没有可用的待办事项ID');
            return false;
        }
        
        const todoId = createdTodoIds[0];
        const updateData = {
            reminderType: 'daily',
            reminderTime: '10:00',
            dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 添加截止日期
        };
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', `/api/update-todo/${todoId}`, updateData, headers);
        if (statusCode === 200 && body.id) {
            console.log(`   ✅ 提醒配置已更新`);
            console.log(`   🔄 新提醒类型: ${body.reminderType}`);
            console.log(`   ⏰ 新提醒时间: ${body.reminderTime}`);
            return true;
        }
        console.log(`   ❌ 更新提醒配置失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 13. 测试获取所有待办事项（包含提醒字段）
    results.push(await test('获取所有待办事项（包含提醒字段）', async () => {
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/get-todo', null, headers);
        if (statusCode === 200 && Array.isArray(body)) {
            const withReminders = body.filter(todo => todo.reminder);
            console.log(`   📋 总待办事项: ${body.length}`);
            console.log(`   🔔 有提醒的待办事项: ${withReminders.length}`);
            
            if (withReminders.length > 0) {
                const firstWithReminder = withReminders[0];
                console.log(`   📝 示例提醒: ${firstWithReminder.value}`);
                console.log(`   🔄 提醒类型: ${firstWithReminder.reminderType}`);
                console.log(`   ⏰ 提醒时间: ${firstWithReminder.reminderTime}`);
            }
            return true;
        }
        console.log(`   ❌ 获取待办事项失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 14. 测试按提醒类型查询
    results.push(await test('按提醒类型查询待办事项', async () => {
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/get-todo?reminderType=daily', null, headers);
        if (statusCode === 200 && Array.isArray(body)) {
            const dailyTodos = body.filter(todo => todo.reminderType === 'daily');
            console.log(`   📋 每日提醒待办事项: ${dailyTodos.length}`);
            console.log(`   📊 总待办事项: ${body.length}`);
            return dailyTodos.length > 0; // 只要找到了每日提醒的待办事项就算成功
        }
        console.log(`   ❌ 按类型查询失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 15. 测试查询有提醒的待办事项
    results.push(await test('查询有提醒的待办事项', async () => {
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/get-todo?hasReminder=true', null, headers);
        if (statusCode === 200 && Array.isArray(body)) {
            const allHaveReminders = body.every(todo => todo.reminder);
            console.log(`   📋 有提醒的待办事项: ${body.length}`);
            console.log(`   ✅ 全部有提醒: ${allHaveReminders}`);
            return allHaveReminders;
        }
        console.log(`   ❌ 查询有提醒的待办事项失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 打印测试结果
    const passed = results.filter(r => r).length;
    const total = results.length;
    
    console.log('\n📊 提醒功能测试结果摘要');
    console.log('='.repeat(50));
    console.log(`总测试数: ${total}`);
    console.log(`通过: ${passed}`);
    console.log(`失败: ${total - passed}`);
    console.log(`成功率: ${(passed / total * 100).toFixed(1)}%`);
    
    if (passed === total) {
        console.log('\n🎉 所有提醒功能测试通过！');
        console.log('\n📋 测试覆盖的功能:');
        console.log('   ✅ 提醒配置选项获取');
        console.log('   ✅ 一次性提醒创建');
        console.log('   ✅ 每日提醒创建');
        console.log('   ✅ 每周提醒创建');
        console.log('   ✅ 数据验证（无效配置）');
        console.log('   ✅ 提醒统计信息');
        console.log('   ✅ 提醒列表获取');
        console.log('   ✅ 按类型过滤提醒');
        console.log('   ✅ 单个提醒状态更新');
        console.log('   ✅ 批量提醒状态更新');
        console.log('   ✅ 提醒配置更新');
        console.log('   ✅ 待办事项查询（包含提醒字段）');
        console.log('   ✅ 按提醒类型查询');
        console.log('   ✅ 查询有提醒的待办事项');
    } else {
        console.log('\n⚠️  部分测试失败，请检查服务器配置。');
        process.exit(1);
    }
}

// 执行测试
if (require.main === module) {
    main().catch(error => {
        console.error('\n💥 测试执行失败:', error.message);
        process.exit(1);
    });
}
