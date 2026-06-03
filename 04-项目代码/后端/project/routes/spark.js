const express = require('express');
const router = express.Router();
const sparkController = require('../controllers/sparkController');
const { authenticate } = require('../middleware/auth');

// API 信息
router.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Spark API 服务正在运行',
        version: '1.0.0',
        endpoints: {
            chat: {
                method: 'POST',
                path: '/api/spark/chat',
                description: '发送聊天消息'
            },
            image: {
                method: 'POST',
                path: '/api/spark/image',
                description: '图像识别'
            },
            history: {
                method: 'GET',
                path: '/api/spark/history',
                description: '获取聊天历史'
            },
            clearHistory: {
                method: 'DELETE',
                path: '/api/spark/history',
                description: '清空聊天历史'
            }
        }
    });
});

// 聊天接口
router.post('/chat', authenticate, sparkController.chat);

// 图像识别接口
router.post('/image', authenticate, sparkController.imageRecognition);

// 获取聊天记录
router.get('/history', authenticate, sparkController.getChatHistory);

// 清空聊天记录
router.delete('/history', authenticate, sparkController.clearChatHistory);

module.exports = router; 