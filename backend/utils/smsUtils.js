const redisClient = require('./redisUtils');
const { SMS_CONFIG } = require('../config');

// 模拟发送短信验证码
async function sendSMSCode(phone) {
  // 实际项目中替换为真实短信服务API
  const code = Math.random().toString().slice(2, 8); // 6位随机验证码
  const ttl = 300; // 5分钟有效期
  
  await redisClient.set(`sms:${phone}`, code, ttl);
  
  console.log(`【模拟短信】发送验证码到 ${phone}，验证码：${code}，有效期5分钟`);
  return true;
}

// 验证短信验证码
async function verifySMSCode(phone, code) {
  const storedCode = await redisClient.get(`sms:${phone}`);
  return storedCode === code;
}

module.exports = {
  sendSMSCode,
  verifySMSCode
};