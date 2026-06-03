const mongoose = require('mongoose');

// 定义聊天记录模型
const chatSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    type: {
        type: String,
        enum: ['chat', 'image'],
        required: true
    },
    question: {
        type: String,
        required: true
    },
    answer: {
        type: String,
        required: true
    },
    // 如果是图片识别，存储图片的base64
    image: {
        type: String,
        required: function() {
            return this.type === 'image';
        }
    },
    // 添加时间戳
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// 配置 JSON 输出格式
chatSchema.set('toJSON', {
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
chatSchema.set('toObject', {
    virtuals: true,
    versionKey: false,
    transform: function(doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        return ret;
    }
});

module.exports = mongoose.model('Chat', chatSchema); 