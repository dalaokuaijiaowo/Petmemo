const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const todoRoutes = require('./routes/todo');
const sparkRoutes = require('./routes/spark');
const userRoutes = require('./routes/user');

// 创建 Express 应用实例
const app = express();

// 中间件配置
app.use(cors()); // 启用 CORS
app.use(express.json({ limit: '50mb' })); // 解析 JSON 请求体，增加大小限制
app.use(express.urlencoded({ extended: true, limit: '50mb' })); // 解析 URL 编码的请求体

// 数据库连接状态
let isDBConnected = false;

// 数据库连接（可选，仅用于Todo List功能）
const MONGODB_URI = 'mongodb://root:b7dngrsg@test-db-mongodb.ns-kkpn8w33.svc:27017';
const connectDB = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('MongoDB 连接成功');
        isDBConnected = true;
    } catch (err) {
        console.error('MongoDB 连接失败:', err);
        console.log('Todo List 功能将不可用');
        isDBConnected = false;
    }
};

// 尝试连接数据库
connectDB();

// 数据库状态检查中间件
const checkDBConnection = (req, res, next) => {
    if (!isDBConnected) {
        return res.status(503).json({
            success: false,
            message: '数据库连接不可用，Todo List 功能暂时无法使用'
        });
    }
    next();
};

// 用户管理路由（不依赖数据库连接检查）
app.use('/api/user', userRoutes);

// 注册路由（始终注册，但在路由内部检查数据库连接）
app.use('/api', checkDBConnection, todoRoutes);

// 星火大模型路由（不依赖数据库）
app.use('/api/spark', sparkRoutes);

// 添加一个测试路由
app.get('/api/test', (req, res) => {
    res.json({ 
        message: 'API 服务器正常运行',
        database_status: isDBConnected ? '已连接' : '未连接'
    });
});

// 添加数据库状态检查路由
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        server_status: '运行中',
        database_status: isDBConnected ? '已连接' : '未连接',
        available_services: {
            spark_ai: '可用',
            todo_list: isDBConnected ? '可用' : '不可用'
        }
    });
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({ message: '服务器内部错误' });
});

// 404 处理中间件
app.use((req, res) => {
    res.status(404).json({ message: '请求的接口不存在' });
});

// 启动服务器
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
}); 