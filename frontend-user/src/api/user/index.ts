import request from '@/utils/request'

// 用户登录
export function userLogin(data: { account: string, password: string }) {
  return request.post('/user/login', data)
}

// 获取用户信息
export function getUserInfo() {
  return request.get('/user/userInfo')
}
// 获取浏览历史
export function getBrowsingHistory(data: { pageSize: number, pageNum: number }) {
  return request.get('/user/browsingHistory', { params: data })
}
// 获取收藏记录
export function getUserCollect(data: { pageSize: number, pageNum: number }) {
  return request.get('/user/userCollect', { params: data })
}
// 用户更新信息
export function updateUserInfo(formData: FormData) {
  return request.put('/user/update-user', formData)
}
// 用户注册
export function userRegister(data: { phone: string, password: string }) {
  return request.post('/user/register', data)
}

// 发送短信验证码
export function sendCode(data: { phone: string }) {
  return request.post('/api/sendCode', data)
}

// 短信验证码登录
export function smsLogin(data: { phone: string, code: string }) {
  return request.post('/api/smsLogin', data)
}

// 退出登录
export function logout() {
  return request.post('/api/logout')
}
// 获取用户是否收藏了某景点
export function checkCollectStatus(data: { sight_id: number }) {
  return request.get('/user/checkCollectStatus', { params: data })
}
// 用户收藏/取消收藏景点
export function toggleCollect(data: { sight_id: number }) {
  return request.post('/user/toggleCollect', data)
}
