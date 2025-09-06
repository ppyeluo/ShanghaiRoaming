const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const SECRET_KEY = 'ppyeluo'; // 替换为你的实际密钥
const SALT_ROUNDS = 10; // 加密盐的轮数

/**
 * 异步生成密码哈希
 * @param {string} password 明文密码
 * @returns {Promise<string>} 返回哈希后的密码
 */
const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

/**
 * 异步比较明文密码和哈希密码
 * @param {string} password 明文密码
 * @param {string} hashedPassword 哈希密码
 * @returns {Promise<boolean>} 返回密码是否匹配
 */
const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

/**
 * 生成 JWT
 * @param {Object} payload 负载数据
 * @param {string} [expiresIn='7d'] 过期时间，默认7天
 * @returns {string} 返回生成的 JWT
 */
const generateToken = (payload, expiresIn = '7d') => {
  return jwt.sign(payload, SECRET_KEY, { expiresIn });
};

/**
 * 验证 JWT
 * @param {string} token JWT 字符串
 * @returns {Object|null} 返回解码后的数据或 null（验证失败）
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, SECRET_KEY);
  } catch (err) {
    return null;
  }
};

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
};
