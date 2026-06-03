# API 测试套件

本目录包含了用于测试用户认证系统和 API 功能的测试脚本。

## 测试内容

### 核心功能测试

- ✅ 用户注册功能
- ✅ 用户登录功能
- ✅ 重复注册检查（应该失败）
- ✅ 错误密码登录检查（应该失败）
- ✅ JWT Token 验证
- ✅ 无 Token 访问检查（应该失败）
- ✅ 无效 Token 访问检查（应该失败）
- ✅ 获取用户信息（需要 Token）
- ✅ 添加待办事项（需要 Token）
- ✅ 获取待办事项列表（需要 Token）
- ✅ Spark AI API 信息接口

## 测试文件说明

### 1. `quick-test.js` - Node.js 快速测试脚本

功能最全面的测试脚本，使用 Node.js 内置的 http 模块。

**使用方法:**

```bash
# 安装依赖（如果需要）
npm install

# 运行测试（默认测试 localhost:3000）
node test/quick-test.js

# 指定服务器地址
node test/quick-test.js http://your-server:3000

# 或使用环境变量
API_BASE_URL=http://your-server:3000 node test/quick-test.js
```

### 2. `auth-test.js` - 完整功能测试套件

包含更详细的测试用例和错误处理。

**使用方法:**

```bash
node test/auth-test.js
```

### 3. `curl-test.sh` - Bash 脚本（使用 curl）

适用于没有 Node.js 环境的场景，或者想要独立测试的情况。

**使用方法:**

```bash
# 给脚本执行权限
chmod +x test/curl-test.sh

# 运行测试
./test/curl-test.sh

# 指定服务器地址
API_BASE_URL=http://your-server:3000 ./test/curl-test.sh
```

**依赖要求:**

- `curl` 命令
- `jq` 命令（可选，用于 JSON 格式化显示）

## 测试前准备

### 1. 启动服务器

确保你的 API 服务器正在运行：

```bash
npm start
# 或
node app.js
```

### 2. 安装必要依赖

确保服务器端已安装所有依赖：

```bash
npm install bcryptjs jsonwebtoken
```

### 3. 检查数据库连接

确保 MongoDB 数据库正在运行并且可以连接。

## 测试结果解读

### 成功的测试输出示例

```
🧪 用户注册...
✅ 用户注册 - 通过
   📝 用户ID: 507f1f77bcf86cd799439011
   🔑 Token: eyJhbGciOiJIUzI1NiI...

🧪 用户登录...
✅ 用户登录 - 通过
   🔑 新Token: eyJhbGciOiJIUzI1NiI...
```

### 最终结果摘要

```
📊 测试结果摘要
========================================
总测试数: 11
通过: 11
失败: 0
成功率: 100.0%

🎉 所有测试通过！用户认证系统工作正常。
```

## 常见问题排查

### 1. 连接失败

如果测试显示连接失败：

- 检查服务器是否运行在正确的端口（默认 3000）
- 检查防火墙设置
- 确认服务器地址是否正确

### 2. 数据库相关错误

如果出现数据库错误：

- 检查 MongoDB 是否正在运行
- 检查数据库连接字符串是否正确
- 确认数据库权限设置

### 3. Token 验证失败

如果 Token 验证失败：

- 检查 JWT_SECRET 配置是否正确
- 确认 Token 是否正确传递
- 检查认证中间件是否正确配置

### 4. 依赖缺失错误

如果出现模块缺失错误：

```bash
# 安装缺失的依赖
npm install bcryptjs jsonwebtoken

# 或安装所有依赖
npm install
```

## 自定义测试

你可以根据需要修改测试脚本：

1. **修改测试用户信息**: 编辑脚本中的`TEST_USER`对象
2. **添加新的测试用例**: 参考现有的测试函数格式
3. **修改服务器地址**: 使用环境变量或直接修改 BASE_URL

## 持续集成

这些测试脚本可以集成到 CI/CD 流程中：

```yaml
# GitHub Actions 示例
- name: Run API Tests
  run: |
    npm start &
    sleep 10
    node test/quick-test.js
```

## 许可证

这些测试脚本遵循与项目相同的许可证。
