const User = require('../models/user');
const { generateToken } = require('../utils/jwt');

class UserController {
    // 用户注册
    async register(req, res) {
        try {
            const { username, email, password, avatar } = req.body;

            // 检查用户名和邮箱是否已存在
            const existingUser = await User.findOne({
                $or: [{ username }, { email }]
            });

            if (existingUser) {
                const field = existingUser.username === username ? '用户名' : '邮箱';
                return res.status(400).json({
                    success: false,
                    message: `${field}已被使用`
                });
            }

            // 创建新用户
            const userData = { username, email, password };
            if (avatar) userData.avatar = avatar;

            const user = new User(userData);
            await user.save();

            // 生成token
            const token = generateToken(user._id);

            res.status(201).json({
                success: true,
                message: '注册成功',
                data: {
                    user,
                    token
                }
            });
        } catch (error) {
            console.error('注册失败:', error);
            
            // 处理MongoDB验证错误
            if (error.name === 'ValidationError') {
                const errors = Object.values(error.errors).map(err => err.message);
                return res.status(400).json({
                    success: false,
                    message: '数据验证失败',
                    errors
                });
            }

            res.status(500).json({
                success: false,
                message: '注册失败，请稍后重试'
            });
        }
    }

    // 用户登录
    async login(req, res) {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                return res.status(400).json({
                    success: false,
                    message: '用户名和密码不能为空'
                });
            }

            // 查找用户（可以用用户名或邮箱登录）
            const user = await User.findOne({
                $or: [{ username }, { email: username }],
                isActive: true
            });

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: '用户名或密码错误'
                });
            }

            // 验证密码
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: '用户名或密码错误'
                });
            }

            // 生成token
            const token = generateToken(user._id);

            res.json({
                success: true,
                message: '登录成功',
                data: {
                    user,
                    token
                }
            });
        } catch (error) {
            console.error('登录失败:', error);
            res.status(500).json({
                success: false,
                message: '登录失败，请稍后重试'
            });
        }
    }

    // 获取当前用户信息
    async getProfile(req, res) {
        try {
            res.json({
                success: true,
                data: {
                    user: req.user
                }
            });
        } catch (error) {
            console.error('获取用户信息失败:', error);
            res.status(500).json({
                success: false,
                message: '获取用户信息失败'
            });
        }
    }

    // 更新用户信息
    async updateProfile(req, res) {
        try {
            const { username, email, avatar } = req.body;
            const userId = req.user._id;

            // 检查用户名和邮箱是否被其他用户使用
            if (username || email) {
                const query = {
                    _id: { $ne: userId },
                    $or: []
                };

                if (username) query.$or.push({ username });
                if (email) query.$or.push({ email });

                const existingUser = await User.findOne(query);
                if (existingUser) {
                    const field = existingUser.username === username ? '用户名' : '邮箱';
                    return res.status(400).json({
                        success: false,
                        message: `${field}已被其他用户使用`
                    });
                }
            }

            // 更新用户信息
            const updateData = {};
            if (username) updateData.username = username;
            if (email) updateData.email = email;
            if (avatar !== undefined) updateData.avatar = avatar;

            const user = await User.findByIdAndUpdate(
                userId,
                updateData,
                { new: true, runValidators: true }
            );

            res.json({
                success: true,
                message: '更新成功',
                data: {
                    user
                }
            });
        } catch (error) {
            console.error('更新用户信息失败:', error);
            
            if (error.name === 'ValidationError') {
                const errors = Object.values(error.errors).map(err => err.message);
                return res.status(400).json({
                    success: false,
                    message: '数据验证失败',
                    errors
                });
            }

            res.status(500).json({
                success: false,
                message: '更新失败，请稍后重试'
            });
        }
    }

    // 修改密码
    async changePassword(req, res) {
        try {
            const { currentPassword, newPassword } = req.body;

            if (!currentPassword || !newPassword) {
                return res.status(400).json({
                    success: false,
                    message: '当前密码和新密码不能为空'
                });
            }

            // 验证当前密码
            const user = await User.findById(req.user._id);
            const isCurrentPasswordValid = await user.comparePassword(currentPassword);
            
            if (!isCurrentPasswordValid) {
                return res.status(400).json({
                    success: false,
                    message: '当前密码错误'
                });
            }

            // 更新密码
            user.password = newPassword;
            await user.save();

            res.json({
                success: true,
                message: '密码修改成功'
            });
        } catch (error) {
            console.error('修改密码失败:', error);
            
            if (error.name === 'ValidationError') {
                const errors = Object.values(error.errors).map(err => err.message);
                return res.status(400).json({
                    success: false,
                    message: '密码格式不正确',
                    errors
                });
            }

            res.status(500).json({
                success: false,
                message: '修改密码失败，请稍后重试'
            });
        }
    }
}

module.exports = new UserController(); 