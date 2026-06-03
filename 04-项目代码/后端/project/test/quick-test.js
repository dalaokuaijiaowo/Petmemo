#!/usr/bin/env node

/**
 * 快速API测试脚本
 * 专门测试用户注册、登录和token验证功能
 */

const http = require('http');

// 配置
const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';
const TEST_USER = {
    username: `test_${Date.now()}`,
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

// 全局变量存储token
let authToken = null;

async function main() {
    console.log('🚀 开始快速API测试');
    console.log(`📍 测试服务器: ${BASE_URL}`);
    console.log(`👤 测试用户: ${TEST_USER.username}`);

    const results = [];

    // 1. 测试服务器连接
    results.push(await test('服务器连接测试', async () => {
        const { statusCode } = await makeRequest('GET', '/api/status');
        return statusCode === 200;
    }));

    // 2. 测试用户注册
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

    // 3. 测试重复注册（应该失败）
    results.push(await test('重复注册检查', async () => {
        const { statusCode, body } = await makeRequest('POST', '/api/user/register', TEST_USER);
        if (statusCode === 400 && !body.success) {
            console.log(`   ✅ 正确拒绝重复注册: ${body.message}`);
            return true;
        }
        console.log(`   ❌ 应该拒绝重复注册: ${JSON.stringify(body)}`);
        return false;
    }));

    // 4. 测试用户登录
    results.push(await test('用户登录', async () => {
        const loginData = { username: TEST_USER.username, password: TEST_USER.password };
        const { statusCode, body } = await makeRequest('POST', '/api/user/login', loginData);
        if (statusCode === 200 && body.success && body.data.token) {
            authToken = body.data.token; // 更新token
            console.log(`   🔑 新Token: ${authToken.substring(0, 20)}...`);
            return true;
        }
        console.log(`   ❌ 登录失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 5. 测试错误密码登录（应该失败）
    results.push(await test('错误密码登录检查', async () => {
        const loginData = { username: TEST_USER.username, password: 'wrongpassword' };
        const { statusCode, body } = await makeRequest('POST', '/api/user/login', loginData);
        if (statusCode === 401 && !body.success) {
            console.log(`   ✅ 正确拒绝错误密码: ${body.message}`);
            return true;
        }
        console.log(`   ❌ 应该拒绝错误密码: ${JSON.stringify(body)}`);
        return false;
    }));

    // 6. 测试获取用户信息（需要token）
    results.push(await test('Token验证 - 获取用户信息', async () => {
        if (!authToken) {
            console.log('   ⚠️  没有可用的token');
            return false;
        }
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/user/profile', null, headers);
        if (statusCode === 200 && body.success) {
            console.log(`   👤 用户: ${body.data.user.username}`);
            console.log(`   📧 邮箱: ${body.data.user.email}`);
            return true;
        }
        console.log(`   ❌ 获取用户信息失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 7. 测试无token访问（应该失败）
    results.push(await test('无Token访问检查', async () => {
        const { statusCode, body } = await makeRequest('GET', '/api/user/profile');
        if (statusCode === 401 && !body.success) {
            console.log(`   ✅ 正确拒绝无token访问: ${body.message}`);
            return true;
        }
        console.log(`   ❌ 应该拒绝无token访问: ${JSON.stringify(body)}`);
        return false;
    }));

    // 8. 测试无效token访问（应该失败）
    results.push(await test('无效Token访问检查', async () => {
        const headers = { 'Authorization': 'Bearer invalid-token-123' };
        const { statusCode, body } = await makeRequest('GET', '/api/user/profile', null, headers);
        if (statusCode === 401 && !body.success) {
            console.log(`   ✅ 正确拒绝无效token: ${body.message}`);
            return true;
        }
        console.log(`   ❌ 应该拒绝无效token: ${JSON.stringify(body)}`);
        return false;
    }));

    // 9. 测试添加待办事项（需要token）
    results.push(await test('Token验证 - 添加待办事项', async () => {
        if (!authToken) {
            console.log('   ⚠️  没有可用的token');
            return false;
        }
        const todoData = {
            value: '测试待办事项 - API自动测试',
            priority: 'high',
            category: '测试'
        };
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('POST', '/api/add-todo', todoData, headers);
        if (statusCode === 201 && body.id) {
            console.log(`   📝 待办事项ID: ${body.id}`);
            console.log(`   📄 内容: ${body.value}`);
            return true;
        }
        console.log(`   ❌ 添加待办事项失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 10. 测试获取待办事项列表（需要token）
    results.push(await test('Token验证 - 获取待办事项', async () => {
        if (!authToken) {
            console.log('   ⚠️  没有可用的token');
            return false;
        }
        const headers = { 'Authorization': `Bearer ${authToken}` };
        const { statusCode, body } = await makeRequest('GET', '/api/get-todo', null, headers);
        if (statusCode === 200 && Array.isArray(body)) {
            console.log(`   📊 待办事项数量: ${body.length}`);
            return true;
        }
        console.log(`   ❌ 获取待办事项失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 11. 测试Spark API信息接口（不需要token）
    results.push(await test('Spark API信息', async () => {
        const { statusCode, body } = await makeRequest('GET', '/api/spark/');
        if (statusCode === 200 && body.success) {
            console.log(`   📋 API版本: ${body.version}`);
            console.log(`   🛠️  可用端点: ${Object.keys(body.endpoints).length}个`);
            return true;
        }
        console.log(`   ❌ 获取API信息失败: ${JSON.stringify(body)}`);
        return false;
    }));

    // 打印测试结果
    const passed = results.filter(r => r).length;
    const total = results.length;
    
    console.log('\n📊 测试结果摘要');
    console.log('='.repeat(40));
    console.log(`总测试数: ${total}`);
    console.log(`通过: ${passed}`);
    console.log(`失败: ${total - passed}`);
    console.log(`成功率: ${(passed / total * 100).toFixed(1)}%`);
    
    if (passed === total) {
        console.log('\n🎉 所有测试通过！用户认证系统工作正常。');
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