const { verifyToken, extractTokenFromHeader } = require('../utils/jwt');
const User = require('../models/user');

// 认证中间件
const authenticate = async (req, res, next) => {
    try {
        // 从请求头中获取token
        const token = extractTokenFromHeader(req.headers.authorization);
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: '请提供认证token'
            });
        }

        // 验证token
        const decoded = verifyToken(token);
        
        // 查找用户
        const user = await User.findById(decoded.userId);
        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: '用户不存在或已被禁用'
            });
        }

        // 将用户信息添加到请求对象中
        req.user = user;
        next();
    } catch (error) {
        res.status(401).json({
            success: false,
            message: '认证失败',
            error: error.message
        });
    }
};

// 可选认证中间件（用于某些不强制要求认证的接口）
const optionalAuthenticate = async (req, res, next) => {
    try {
        const token = extractTokenFromHeader(req.headers.authorization);
        
        if (token) {
            const decoded = verifyToken(token);
            const user = await User.findById(decoded.userId);
            if (user && user.isActive) {
                req.user = user;
            }
        }
        
        next();
    } catch (error) {
        // 可选认证失败时不返回错误，继续执行
        next();
    }
};

module.exports = {
    authenticate,
    optionalAuthenticate
}; 