export interface Result<T = any> {
  code: number
  message: string
  data: T
}
export interface UserInfo {
  user_id: number
  username: string
  vip: number
  user_image: string
  phone: string
  email: string
  password?: string
}
export interface History {
  user_id: number
  sight_id: number
  cover_image: string
  name: string
  time: string
}
