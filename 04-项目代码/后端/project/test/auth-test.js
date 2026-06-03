const http = require('http');
const https = require('https');

class APITester {
    constructor(baseUrl = 'http://localhost:3000') {
        this.baseUrl = baseUrl;
        this.token = null;
        this.userId = null;
    }

    // 发送HTTP请求的辅助方法
    async makeRequest(method, path, data = null, headers = {}) {
        return new Promise((resolve, reject) => {
            const url = new URL(this.baseUrl + path);
            const options = {
                hostname: url.hostname,
                port: url.port || (url.protocol === 'https:' ? 443 : 80),
                path: url.pathname + url.search,
                method: method.toUpperCase(),
                headers: {
                    'Content-Type': 'application/json',
                    ...headers
                }
            };

            const requestModule = url.protocol === 'https:' ? https : http;
            
            const req = requestModule.request(options, (res) => {
                let responseBody = '';
                res.on('data', (chunk) => {
                    responseBody += chunk;
                });
                res.on('end', () => {
                    try {
                        const parsedBody = JSON.parse(responseBody);
                        resolve({
                            statusCode: res.statusCode,
                            headers: res.headers,
                            body: parsedBody
                        });
                    } catch (error) {
                        resolve({
                            statusCode: res.statusCode,
                            headers: res.headers,
                            body: responseBody
                        });
                    }
                });
            });

            req.on('error', (error) => {
                reject(error);
            });

            if (data) {
                req.write(JSON.stringify(data));
            }
            req.end();
        });
    }

    // 测试用户注册
    async testUserRegistration() {
        console.log('\n🧪 测试用户注册...');
        
        const testUser = {
            username: `testuser`,
            email: `test@example.com`,
            password: '123456',
            avatar: 'https://example.com/avatar.jpg'
        };

        try {
            const response = await this.makeRequest('POST', '/api/user/register', testUser);
            
            if (response.statusCode === 201 && response.body.success) {
                console.log('✅ 用户注册成功');
                console.log(`   用户ID: ${response.body.data.user.id}`);
                console.log(`   用户名: ${response.body.data.user.username}`);
                console.log(`   邮箱: ${response.body.data.user.email}`);
                console.log(`   Token: ${response.body.data.token.substring(0, 20)}...`);
                
                // 保存用户信息和token用于后续测试
                this.token = response.body.data.token;
                this.userId = response.body.data.user.id;
                this.testUser = testUser;
                return true;
            } else {
                console.log('❌ 用户注册失败');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 用户注册请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试重复注册（应该失败）
    async testDuplicateRegistration() {
        console.log('\n🧪 测试重复注册（应该失败）...');
        
        if (!this.testUser) {
            console.log('⚠️  跳过测试：没有之前的注册数据');
            return false;
        }

        try {
            const response = await this.makeRequest('POST', '/api/user/register', this.testUser);
            
            if (response.statusCode === 400 && !response.body.success) {
                console.log('✅ 重复注册正确被拒绝');
                console.log(`   错误信息: ${response.body.message}`);
                return true;
            } else {
                console.log('❌ 重复注册应该被拒绝');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 重复注册测试请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试用户登录
    async testUserLogin() {
        console.log('\n🧪 测试用户登录...');
        
        if (!this.testUser) {
            console.log('⚠️  跳过测试：没有测试用户');
            return false;
        }

        const loginData = {
            username: this.testUser.username,
            password: this.testUser.password
        };

        try {
            const response = await this.makeRequest('POST', '/api/user/login', loginData);
            
            if (response.statusCode === 200 && response.body.success) {
                console.log('✅ 用户登录成功');
                console.log(`   用户ID: ${response.body.data.user.id}`);
                console.log(`   用户名: ${response.body.data.user.username}`);
                console.log(`   Token: ${response.body.data.token.substring(0, 20)}...`);
                
                // 更新token
                this.token = response.body.data.token;
                return true;
            } else {
                console.log('❌ 用户登录失败');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 用户登录请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试错误密码登录（应该失败）
    async testInvalidLogin() {
        console.log('\n🧪 测试错误密码登录（应该失败）...');
        
        if (!this.testUser) {
            console.log('⚠️  跳过测试：没有测试用户');
            return false;
        }

        const loginData = {
            username: this.testUser.username,
            password: 'wrongpassword'
        };

        try {
            const response = await this.makeRequest('POST', '/api/user/login', loginData);
            
            if (response.statusCode === 401 && !response.body.success) {
                console.log('✅ 错误密码登录正确被拒绝');
                console.log(`   错误信息: ${response.body.message}`);
                return true;
            } else {
                console.log('❌ 错误密码登录应该被拒绝');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 错误密码登录测试请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试获取用户信息（需要token）
    async testGetProfile() {
        console.log('\n🧪 测试获取用户信息（需要token）...');
        
        if (!this.token) {
            console.log('⚠️  跳过测试：没有token');
            return false;
        }

        try {
            const response = await this.makeRequest('GET', '/api/user/profile', null, {
                'Authorization': `Bearer ${this.token}`
            });
            
            if (response.statusCode === 200 && response.body.success) {
                console.log('✅ 获取用户信息成功');
                console.log(`   用户ID: ${response.body.data.user.id}`);
                console.log(`   用户名: ${response.body.data.user.username}`);
                console.log(`   邮箱: ${response.body.data.user.email}`);
                return true;
            } else {
                console.log('❌ 获取用户信息失败');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 获取用户信息请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试无token访问需要认证的接口（应该失败）
    async testUnauthorizedAccess() {
        console.log('\n🧪 测试无token访问需要认证的接口（应该失败）...');
        
        try {
            const response = await this.makeRequest('GET', '/api/user/profile');
            
            if (response.statusCode === 401 && !response.body.success) {
                console.log('✅ 无token访问正确被拒绝');
                console.log(`   错误信息: ${response.body.message}`);
                return true;
            } else {
                console.log('❌ 无token访问应该被拒绝');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 无token访问测试请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试无效token访问（应该失败）
    async testInvalidTokenAccess() {
        console.log('\n🧪 测试无效token访问（应该失败）...');
        
        try {
            const response = await this.makeRequest('GET', '/api/user/profile', null, {
                'Authorization': 'Bearer invalidtoken123'
            });
            
            if (response.statusCode === 401 && !response.body.success) {
                console.log('✅ 无效token访问正确被拒绝');
                console.log(`   错误信息: ${response.body.message}`);
                return true;
            } else {
                console.log('❌ 无效token访问应该被拒绝');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 无效token访问测试请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试添加待办事项（需要token）
    async testAddTodo() {
        console.log('\n🧪 测试添加待办事项（需要token）...');
        
        if (!this.token) {
            console.log('⚠️  跳过测试：没有token');
            return false;
        }

        const todoData = {
            value: '测试待办事项',
            priority: 'high',
            category: '测试分类',
            dueDate: '2024-12-31',
            dueTime: '23:59'
        };

        try {
            const response = await this.makeRequest('POST', '/api/add-todo', todoData, {
                'Authorization': `Bearer ${this.token}`
            });
            
            if (response.statusCode === 201) {
                console.log('✅ 添加待办事项成功');
                console.log(`   待办事项ID: ${response.body.id}`);
                console.log(`   内容: ${response.body.value}`);
                console.log(`   优先级: ${response.body.priority}`);
                console.log(`   分类: ${response.body.category}`);
                
                // 保存待办事项ID用于后续测试
                this.todoId = response.body.id;
                return true;
            } else {
                console.log('❌ 添加待办事项失败');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 添加待办事项请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试获取待办事项列表（需要token）
    async testGetTodos() {
        console.log('\n🧪 测试获取待办事项列表（需要token）...');
        
        if (!this.token) {
            console.log('⚠️  跳过测试：没有token');
            return false;
        }

        try {
            const response = await this.makeRequest('GET', '/api/get-todo', null, {
                'Authorization': `Bearer ${this.token}`
            });
            
            if (response.statusCode === 200 && Array.isArray(response.body)) {
                console.log('✅ 获取待办事项列表成功');
                console.log(`   待办事项数量: ${response.body.length}`);
                if (response.body.length > 0) {
                    console.log(`   第一个待办事项: ${response.body[0].value}`);
                }
                return true;
            } else {
                console.log('❌ 获取待办事项列表失败');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 获取待办事项列表请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试AI聊天功能（需要token）
    async testSparkChat() {
        console.log('\n🧪 测试AI聊天功能（需要token）...');
        
        if (!this.token) {
            console.log('⚠️  跳过测试：没有token');
            return false;
        }

        const chatData = {
            question: '你好，这是一个测试消息'
        };

        try {
            const response = await this.makeRequest('POST', '/api/spark/chat', chatData, {
                'Authorization': `Bearer ${this.token}`
            });
            
            if (response.statusCode === 200 && response.body.success) {
                console.log('✅ AI聊天功能成功');
                console.log(`   问题: ${chatData.question}`);
                console.log(`   回答: ${response.body.data.answer.substring(0, 100)}...`);
                return true;
            } else {
                console.log('❌ AI聊天功能失败');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ AI聊天功能请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 测试获取聊天历史（需要token）
    async testGetChatHistory() {
        console.log('\n🧪 测试获取聊天历史（需要token）...');
        
        if (!this.token) {
            console.log('⚠️  跳过测试：没有token');
            return false;
        }

        try {
            const response = await this.makeRequest('GET', '/api/spark/history', null, {
                'Authorization': `Bearer ${this.token}`
            });
            
            if (response.statusCode === 200 && response.body.success) {
                console.log('✅ 获取聊天历史成功');
                console.log(`   聊天记录数量: ${response.body.data.chats.length}`);
                console.log(`   总记录数: ${response.body.data.total}`);
                return true;
            } else {
                console.log('❌ 获取聊天历史失败');
                console.log(`   状态码: ${response.statusCode}`);
                console.log(`   响应: ${JSON.stringify(response.body, null, 2)}`);
                return false;
            }
        } catch (error) {
            console.log('❌ 获取聊天历史请求失败');
            console.log(`   错误: ${error.message}`);
            return false;
        }
    }

    // 运行所有测试
    async runAllTests() {
        console.log('🚀 开始运行API测试套件...');
        console.log(`📍 测试服务器: ${this.baseUrl}`);
        
        const tests = [
            { name: '用户注册', method: 'testUserRegistration' },
            { name: '重复注册', method: 'testDuplicateRegistration' },
            { name: '用户登录', method: 'testUserLogin' },
            { name: '错误密码登录', method: 'testInvalidLogin' },
            { name: '获取用户信息', method: 'testGetProfile' },
            { name: '无token访问', method: 'testUnauthorizedAccess' },
            { name: '无效token访问', method: 'testInvalidTokenAccess' },
            { name: '添加待办事项', method: 'testAddTodo' },
            { name: '获取待办事项', method: 'testGetTodos' },
            { name: 'AI聊天功能', method: 'testSparkChat' },
            { name: '获取聊天历史', method: 'testGetChatHistory' }
        ];

        const results = [];
        
        for (const test of tests) {
            try {
                const result = await this[test.method]();
                results.push({ name: test.name, passed: result });
            } catch (error) {
                console.log(`❌ 测试 "${test.name}" 执行失败: ${error.message}`);
                results.push({ name: test.name, passed: false });
            }
        }

        // 打印测试结果摘要
        console.log('\n📊 测试结果摘要:');
        console.log('================================');
        
        let passed = 0;
        let failed = 0;
        
        results.forEach(result => {
            const status = result.passed ? '✅ 通过' : '❌ 失败';
            console.log(`${status} ${result.name}`);
            
            if (result.passed) {
                passed++;
            } else {
                failed++;
            }
        });
        
        console.log('================================');
        console.log(`总计: ${results.length} 个测试`);
        console.log(`通过: ${passed} 个`);
        console.log(`失败: ${failed} 个`);
        console.log(`成功率: ${((passed / results.length) * 100).toFixed(1)}%`);
        
        if (failed === 0) {
            console.log('\n🎉 所有测试都通过了！');
        } else {
            console.log('\n⚠️  有测试失败，请检查服务器状态和配置');
        }
    }
}

// 主函数
async function main() {
    const args = process.argv.slice(2);
    const baseUrl = args[0] || 'http://localhost:3000';
    
    console.log('🧪 API 功能测试工具');
    console.log('==================');
    
    const tester = new APITester(baseUrl);
    await tester.runAllTests();
}

// 如果直接运行此文件
if (require.main === module) {
    main().catch(error => {
        console.error('测试执行失败:', error);
        process.exit(1);
    });
}

module.exports = APITester; 