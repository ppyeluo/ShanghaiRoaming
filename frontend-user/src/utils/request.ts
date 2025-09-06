import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { GET_TOKEN } from '@/utils/token'
import axios from 'axios'
// import { REMOVE_TOKEN } from './token'

// 获取用户状态
// const userStore = useUserStore()

// 创建 axios 实例
const request: AxiosInstance = axios.create({
  // baseURL: 'http://localhost:8083/api/',
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 判断是否有 token，带上请求头
    if (GET_TOKEN()) {
      config.headers.Authorization = `Bearer ${GET_TOKEN()}`
    }
    return config
  },
  (error: AxiosError) => {
    console.error('请求错误:', error.message)
    return Promise.reject(error)
  },
)

// // ✅ 响应拦截器
request.interceptors.response.use(
  (response: AxiosResponse) => {
    // const { code, message } = response.data

    // 判断业务状态码
    // if (code !== 200) {
    //   MyMessage({ type: 'error', message: message || '请求失败' })
    //   return Promise.reject(response.data)
    // }

    return response.data
  },
  // (error: AxiosError) => {
  //   const code = error.response?.status

  //   // 针对常见状态码做提示处理
  //   switch (code) {
  //     case 400:
  //       MyMessage({ type: 'error', message: '请求参数错误' })
  //       break
  //     case 401:
  //       REMOVE_TOKEN()
  //       userStore.token = null
  //       MyMessage({ type: 'warning', message: '登录已过期，请重新登录' })
  //       break
  //     case 403:
  //       MyMessage({ type: 'error', message: '您没有权限访问该资源' })
  //       break
  //     case 404:
  //       MyMessage({ type: 'error', message: '请求地址不存在' })
  //       break
  //     case 500:
  //       MyMessage({ type: 'error', message: '服务器内部错误' })
  //       break
  //     default:
  //       MyMessage({ type: 'error', message: error.message || '网络异常，请稍后重试' })
  //   }

  //   return Promise.reject(error)
  // },
)

export default request
