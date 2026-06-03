const sparkService = require('../services/sparkService');
const Chat = require('../models/chat');

class SparkController {
    // 处理聊天请求
    async chat(req, res) {
        try {
            const { question } = req.body;
            
            if (!question) {
                return res.status(400).json({
                    success: false,
                    message: '问题不能为空'
                });
            }

            const answer = await sparkService.chat(question);
            
            // 保存聊天记录
            await Chat.create({
                userId: req.user._id,
                type: 'chat',
                question,
                answer
            });

            res.json({
                success: true,
                data: {
                    answer
                }
            });
        } catch (error) {
            console.error('聊天请求错误:', error);
            res.status(500).json({
                success: false,
                message: '服务器错误',
                error: error.message
            });
        }
    }

    // 处理图像识别请求
    async imageRecognition(req, res) {
        try {
            const { image, question } = req.body;
            
            if (!image || !question) {
                return res.status(400).json({
                    success: false,
                    message: '图片和问题不能为空'
                });
            }

            const answer = await sparkService.imageRecognition(image, question);
            
            // 保存图像识别记录
            await Chat.create({
                userId: req.user._id,
                type: 'image',
                question,
                answer,
                image
            });

            res.json({
                success: true,
                data: {
                    answer
                }
            });
        } catch (error) {
            console.error('图像识别请求错误:', error);
            res.status(500).json({
                success: false,
                message: '服务器错误',
                error: error.message
            });
        }
    }

    // 获取聊天记录
    async getChatHistory(req, res) {
        try {
            const { type, limit = 20, skip = 0 } = req.query;
            
            const query = { userId: req.user._id };
            if (type) query.type = type;
            
            const chats = await Chat.find(query)
                .sort({ createdAt: -1 })
                .skip(parseInt(skip))
                .limit(parseInt(limit));

            const total = await Chat.countDocuments(query);

            res.json({
                success: true,
                data: {
                    chats,
                    total,
                    hasMore: total > (parseInt(skip) + parseInt(limit))
                }
            });
        } catch (error) {
            console.error('获取聊天记录错误:', error);
            res.status(500).json({
                success: false,
                message: '服务器错误',
                error: error.message
            });
        }
    }

    // 清空聊天记录
    async clearChatHistory(req, res) {
        try {
            const { type } = req.query;
            
            const query = { userId: req.user._id };
            if (type) query.type = type;
            
            await Chat.deleteMany(query);

            res.json({
                success: true,
                message: '清空成功'
            });
        } catch (error) {
            console.error('清空聊天记录错误:', error);
            res.status(500).json({
                success: false,
                message: '服务器错误',
                error: error.message
            });
        }
    }
}

module.exports = new SparkController(); 