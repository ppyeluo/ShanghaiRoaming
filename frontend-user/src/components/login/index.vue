<script setup lang="ts">
import { userLogin, userRegister } from '@/api/user'
import { useUserStore } from '@/stores/user'
import { SET_TOKEN } from '@/utils/token'
import { Notyf } from 'notyf'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import 'notyf/notyf.min.css'

// 初始化 Notyf 通知
const notyf = new Notyf({
  duration: 3000,
  position: {
    x: 'right',
    y: 'top',
  },
  types: [
    {
      type: 'success',
      background: '#4caf50',
    },
    {
      type: 'error',
      background: '#f44336',
    },
  ],
})

const router = useRouter()
const userStore = useUserStore()
const visible = ref(false)
const loginType = ref<'password' | 'sms'>('password')
// const countdown = ref(0)
const showPassword = ref(false)
// const rememberPassword = ref(false)
// const REMEMBER_KEY = 'remembered_account'

interface FormData {
  account: string
  password?: string
  code?: string
}
const formData = ref<FormData>({ account: '', password: '', code: '' })

const errors = ref({
  account: '',
  password: '',
  code: '',
})

// // 获取记住的账号密码
// function getRememberedAccount() {
//   const data = localStorage.getItem(REMEMBER_KEY)
//   return data ? JSON.parse(data) : null
// }

// 处理记住密码状态变化
// function handleRememberChange() {
//   if (rememberPassword.value && formData.value.account && formData.value.password) {
//     localStorage.setItem(
//       REMEMBER_KEY,
//       JSON.stringify({
//         account: formData.value.account,
//         password: formData.value.password,
//       }),
//     )
//   }
//   else {
//     localStorage.removeItem(REMEMBER_KEY)
//   }
// }

// // 初始化记住的账号
// onMounted(() => {
//   const remembered = getRememberedAccount()
//   if (remembered) {
//     formData.value = {
//       account: remembered.account,
//       password: remembered.password,
//       code: '',
//     }
//     rememberPassword.value = true
//   }
// })

// 验证规则
const validateRules = {
  account: (value: string) => {
    if (!value)
      return '请输入账号'
    if (loginType.value === 'sms' && !/^1[3-9]\d{9}$/.test(value))
      return '请输入正确的手机号'
    return ''
  },
  password: (value: string) => {
    if (!value && loginType.value === 'password')
      return '请输入密码'
    if (value && !/^(?=.*[a-z])(?=.*[A-Z]).{8,20}$/.test(value))
      return '密码需8-20位且包含大小写字母'
    return ''
  },
  code: (value: string) => {
    if (!value && loginType.value === 'sms')
      return '请输入验证码'
    if (value && !/^\d{6}$/.test(value))
      return '验证码为6位数字'
    return ''
  },
}

// 验证表单字段
function validateField(field: keyof typeof errors.value) {
  const value = formData.value[field] || ''
  errors.value[field] = validateRules[field](value)
}

// 验证整个表单
function validateForm() {
  Object.keys(errors.value).forEach((field) => {
    validateField(field as keyof typeof errors.value)
  })
  return !Object.values(errors.value).some(error => error)
}

// 打开关闭弹窗
function openDialog(t: 'password' | 'sms') {
  loginType.value = t
  visible.value = true
}
const closeDialog = () => (visible.value = false)

// 切换登录方式
function setLoginType(type: 'password' | 'sms') {
  loginType.value = type
  errors.value = { account: '', password: '', code: '' }
}

// 发送验证码
// function sendCode() {
//   validateField('account')
//   if (errors.value.account)
//     return

//   countdown.value = 60
//   const timer = setInterval(() => {
//     countdown.value--
//     if (countdown.value <= 0)
//       clearInterval(timer)
//   }, 1000)
// }

// 登录逻辑
async function handleSubmit() {
  if (!validateForm())
    return

  try {
    const res = await userLogin({
      account: formData.value.account,
      password: formData.value.password!,
    })
    SET_TOKEN(res.data)
    await userStore.fetchUserInfo()

    // 登录成功后处理记住密码
    // handleRememberChange()

    notyf.success('登录成功')
    closeDialog()
    router.go(0)
  }
  catch (error) {
    console.error('登录失败:', error)
    notyf.error('登录失败，请检查账号密码')
  }
}

// 注册逻辑
async function handleRegister() {
  if (validateForm()) {
    notyf.error('请检查账号密码格式是否正确！')
    return
  }
  const res = await userRegister({ phone: formData.value.account, password: formData.value.password! })
  SET_TOKEN(res.data.token)
  await userStore.fetchUserInfo()

  notyf.success('注册成功！')
  closeDialog()
  router.go(0)
}

defineExpose({ openDialog })
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-overlay" @click="closeDialog">
      <div class="modal-content" @click.stop>
        <div class="main">
          <div class="left">
            <div class="logo">
              <img src="@/assets/logo.png" alt="">
            </div>
          </div>
          <div class="right">
            <div class="modal-header">
              <button
                :class="{ active: loginType === 'password' }"
                @click="setLoginType('password')"
              >
                登录
              </button>
              <button
                :class="{ active: loginType === 'sms' }"
                @click="setLoginType('sms')"
              >
                注册
              </button>
            </div>

            <form class="modal-body" @submit.prevent="handleSubmit">
              <template v-if="loginType === 'password'">
                <div class="input-group" :class="{ error: errors.account }">
                  <label for="account">账号</label>
                  <input
                    id="account"
                    v-model="formData.account"
                    type="tel"
                    placeholder="请输入手机号或邮箱"
                    @blur="validateField('account')"
                  >
                  <span class="error-message">{{ errors.account }}</span>
                </div>
                <div class="input-group" :class="{ error: errors.password }">
                  <label for="password">密码</label>
                  <div class="password-input">
                    <input
                      id="password"
                      v-model="formData.password"
                      :type="showPassword ? 'text' : 'password'"
                      placeholder="请输入密码"
                      @blur="validateField('password')"
                    >
                  </div>
                  <button
                    type="button"
                    class="toggle-password"
                    @click="showPassword = !showPassword"
                  >
                    <Hide v-if="showPassword" style="width: 1rem; height: 1rem" />
                    <View v-else style="width: 1rem; height: 1rem" />
                  </button>
                  <span class="error-message">{{ errors.password }}</span>
                  <!-- <div class="forgot-password">
                    <a href="#">忘记密码</a>
                  </div> -->
                </div>

                <!-- <div class="remember-me">
                  <input
                    id="remember"
                    v-model="rememberPassword"
                    type="checkbox"
                    @change="handleRememberChange"
                  >
                  <label for="remember">记住密码</label>
                </div> -->

                <div class="btn-group">
                  <button type="button" class="register-btn" @click="handleRegister">
                    注册
                  </button>
                  <button type="submit" class="submit-btn">
                    登录
                  </button>
                </div>
              </template>

              <template v-else>
                <div class="input-group2" :class="{ error: errors.account }">
                  <div class="form-row">
                    <div class="phone-input-group">
                      <div class="phone-prefix">
                        +86
                      </div>
                      <input
                        v-model="formData.account"
                        class="phone-number"
                        type="tel"
                        placeholder="手机号"
                        @blur="validateField('account')"
                      >
                      <!-- <button
                        type="button"
                        class="get-code-btn"
                        :disabled="countdown > 0"
                        @click="sendCode"
                      >
                        {{ countdown > 0 ? `${countdown}s后再次发送` : "发送验证码" }}
                      </button> -->
                    </div>
                  </div>
                  <span class="error-message">{{ errors.account }}</span>
                </div>
                <div class="input-group2 code-group" :class="{ error: errors.password }">
                  <div class="form-row">
                    <div class="form-label">
                      密码
                    </div>
                    <input
                      v-model="formData.password"
                      class="code-input"
                      type="text"
                      placeholder="密码"
                      @blur="validateField('password')"
                    >
                  </div>
                  <span class="error-message">{{ errors.password }}</span>
                </div>

                <div class="btn-group">
                  <button type="button" class="register-btn2" @click="handleRegister">
                    注册 / 登录
                  </button>
                </div>
              </template>
            </form>
          </div>
        </div>
        <p class="notice-text">
          未注册过魔都漫游的手机号，我们将自动帮你注册账号<br>
          登录或完成注册即代表你同意<span>用户协议</span>和<span>隐私政策</span>。
        </p>

        <button class="close-btn" @click="closeDialog">
          ×
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;

  .modal-content {
    background: #fff;
    padding: 5rem 5rem 3rem 3rem;
    border-radius: 10px;
    width: 50rem;
    height: 25rem;
    text-align: center;
    position: relative;
    .main {
      display: flex;

      .left {
        width: 20rem;
        display: flex;
        align-items: center;
        border-right: 1px solid #ccc;
        .logo {
          width: 14.5rem;
          height: 4.5rem;
          img {
            width: 100%;
            height: 100%;
          }
        }
      }
      .right {
        width: 30rem;
        padding-left: 4rem;
        .modal-header {
          display: flex;
          justify-content: space-around;
          margin-bottom: 1rem;

          button {
            flex: 1;
            border: none;
            background: none;
            padding: 10px;
            font-size: 16px;
            cursor: pointer;
            transition: 0.3s ease;
            font-weight: 700;

            &.active {
              color: $primary-color;
            }
            &:first-child {
              border-right: 1px solid #ccc;
            }
          }
        }

        .modal-body {
          .input-group,
          .input-group2 {
            position: relative;
            margin-bottom: 1rem;
            &.error {
              border-color: #ff4d4f;
              .error-message {
                display: block;
              }
            }
            .error-message {
              display: none;
              position: absolute;
              bottom: -18px;
              left: 60px;
              color: #ff4d4f;
              font-size: 12px;
            }
          }

          .input-group {
            display: flex;
            align-items: center;
            padding: 0.6rem;
            border-radius: 4px;
            border: 1px solid #ccc;
            label {
              width: 50px;
              padding-right: 10px;
              text-align: right;
              font-size: 0.9rem;
            }
            input {
              font-size: 0.9rem;
              flex: 1;
              border: none;
              outline: none;
            }

            .password-input {
              flex: 1;
              display: flex;
              align-items: center;
              position: relative;
              // padding-right: 5rem;
              input {
                width: 100%;
              }
            }

            .toggle-password {
              position: absolute;
              right: 1rem;
              background: none;
              border: none;
              color: #666;
              cursor: pointer;
              font-size: 12px;
              padding: 0 5px;
              display: flex;
              align-items: center;
              &:hover {
                color: $primary-color;
              }
            }
            .forgot-password {
              position: absolute;
              right: 0.5rem;
              a {
                color: #666;
                text-decoration: none;
                font-size: 0.9rem;
                color: $primary-color;
              }
            }
          }

          .remember-me {
            display: flex;
            align-items: center;
            font-size: 0.9rem;
            color: #666;
            margin-top: 0.5rem;

            input[type='checkbox'] {
              margin-right: 0.5rem;
            }
          }

          .input-group2 {
            border-radius: 4px;
            border: 1px solid #ccc;
            padding: 0.6rem;
            font-size: 0.9rem;
            &.code-group {
              display: flex;
              gap: 5px;
            }
            .form-row {
              display: flex;
              align-items: center;
              width: 100%;
              .code-input {
                flex: 1;
                font-size: 0.9rem;
                border: none;
                outline: none;
              }
              .form-label {
                width: 50px;
                display: flex;
                text-align: center;
                justify-content: baseline;
                font-size: 0.9rem;
              }
              .phone-input-group {
                display: flex;
                align-items: center;
                flex: 1;
                .phone-prefix {
                  width: 50px;
                  display: flex;
                  text-align: center;
                  justify-content: baseline;
                }
                .phone-number {
                  flex: 1;
                  border: none;
                  font-size: 0.9rem;
                  outline: none;
                }
                .get-code-btn {
                  padding: 0 15px;
                  color: $primary-color;
                  font-size: 0.9rem;
                  cursor: pointer;
                  white-space: nowrap;
                  border-left: 1px solid #ccc;
                  background: none;
                  border: none;
                  &:disabled {
                    color: #ccc;
                    cursor: not-allowed;
                  }
                }
              }
            }
          }

          .btn-group {
            display: flex;
            justify-content: space-between;
            font-size: 0.9rem;
            margin-top: 1rem;
            .register-btn {
              flex: 1;
              background-color: transparent;
              border: 1px solid #ccc;
              border-radius: 5px;
              padding: 0.5rem;
              cursor: pointer;
              margin-right: 1rem;
              transition: all 0.3s;
              &:hover {
                border-color: $primary-color;
                color: $primary-color;
              }
            }
            .register-btn2 {
              width: 100%;
              background-color: $primary-color;
              color: white;
              padding: 0.5rem;
              border-radius: 5px;
              cursor: pointer;
              border: none;
              transition: all 0.3s;
              margin-top: 1rem;
              margin-bottom: 0.88rem;
              &:hover {
                opacity: 0.9;
              }
            }
            .submit-btn {
              flex: 1;
              background: $primary-color;
              color: #fff;
              border: none;
              cursor: pointer;
              border-radius: 5px;
              padding: 0.5rem;
              transition: all 0.3s;
              &:hover {
                opacity: 0.9;
              }
            }
          }
        }
      }
    }

    .notice-text {
      font-size: 0.8rem;
      color: #666;
      margin-top: 1.5rem;
      line-height: 1.3;
      span {
        color: $primary-color;
        text-decoration: none;
        cursor: pointer;
        &:hover {
          text-decoration: underline;
        }
      }
    }

    .close-btn {
      position: absolute;
      top: 10px;
      right: 10px;
      border: none;
      background: transparent;
      font-size: 24px;
      cursor: pointer;
      color: #666;
      &:hover {
        color: #333;
      }
    }
  }
}
</style>
