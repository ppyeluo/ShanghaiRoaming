const DEFAULT_MESSAGES = {
    200: 'OK',
    400: '请求参数错误',
    401: '未经授权',
    403: '禁止访问',
    404: '资源不存在',
    500: '服务器内部错误',
    501: '功能未实现',
    502: '网关错误',
    503: '服务不可用',
    504: '网关超时',
  };
  
  /**
   * 发送统一格式的响应
   * @param {Object} res 响应对象
   * @param {number} code 状态码
   * @param {string} [message] 自定义消息，可选
   * @param {Object|null} [data=null] 返回的数据，可选
   */
  const sendResponse = (res, code, message = DEFAULT_MESSAGES[code], data = null) => {
    res.status(code).json({ code, message, data });
  };
  
  module.exports = {
    sendResponse,
  };
  