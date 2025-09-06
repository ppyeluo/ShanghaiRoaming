import { getUserInfo } from '@/api/user'
import { GET_TOKEN, REMOVE_TOKEN } from '@/utils/token'
import { Notyf } from 'notyf'
import { defineStore } from 'pinia'
import 'notyf/notyf.min.css'

const notyf = new Notyf({
  duration: 3000,
  position: { x: 'right', y: 'top' },
  types: [
    { type: 'success', dismissible: true, background: '#4caf50' },
    { type: 'error', background: '#f44336' },
  ],
})

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: {
      user_id: 0,
      username: '',
      vip: 0,
      user_image: '',
      phone: '',
      email: '',
    },
    isLoggedIn: false,
  }),
  actions: {
    async fetchUserInfo() {
      if (GET_TOKEN()) {
        try {
          const res = await getUserInfo()
          this.userInfo = res.data
          this.isLoggedIn = true
        }
        // eslint-disable-next-line unused-imports/no-unused-vars
        catch (error) {
          REMOVE_TOKEN() // 如果 token 失效，清除
          this.isLoggedIn = false
        }
      }
    },
    logout() {
      REMOVE_TOKEN()
      this.isLoggedIn = false
      this.userInfo = {
        user_id: 0,
        username: '',
        vip: 0,
        user_image: '',
        phone: '',
        email: '',
      }
      notyf.success('退出登录成功！')
    },
  },
})
