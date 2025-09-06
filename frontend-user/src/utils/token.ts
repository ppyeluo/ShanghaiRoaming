// 封装本地存储数据与读取数据方法
export function GET_TOKEN() {
  return localStorage.getItem('TOKEN')
}
export function SET_TOKEN(token: string) {
  localStorage.setItem('TOKEN', token)
}
export function REMOVE_TOKEN() {
  localStorage.removeItem('TOKEN')
}
