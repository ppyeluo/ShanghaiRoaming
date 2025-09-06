<script setup lang="ts">
import { getUserInfo, updateUserInfo } from '@/api/user'
import { GET_TOKEN } from '@/utils/token'
import { getFullUrl } from '@/utils/url'
import { Notyf } from 'notyf'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import 'notyf/notyf.min.css'

const router = useRouter()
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

// 表单数据
const formData = ref({
  user_id: 0,
  avatar: '', // 前端统一用 avatar，后端用 user_image
  username: '',
  email: '',
  password: '',
})

// 新上传的头像文件
const avatarFile = ref<File | null>(null)

// 编辑状态
const editStates = ref({
  username: false,
  email: false,
  password: false,
})

// 头像预览URL
const avatarPreview = ref('')

// 加载状态
const isLoading = ref(false)
const isSubmitting = ref(false)

// 切换编辑状态
function toggleEdit(field: 'username' | 'email' | 'password') {
  editStates.value[field] = !editStates.value[field]

  // 取消编辑时重置为原始值
  if (!editStates.value[field]) {
    loadUserData()
  }
}

// 处理头像上传
// function handleAvatarChange(e: Event) {
//   const file = (e.target as HTMLInputElement).files?.[0]
//   if (file) {
//     avatarFile.value = file
//     avatarPreview.value = URL.createObjectURL(file)
//   }
// }

// 表单验证状态
const errors = ref({
  username: '',
  email: '',
  password: '',
})

// 验证规则
const validate = {
  username: (value: string) => {
    if (!value)
      return '昵称不能为空'
    if (value.length < 2 || value.length > 12)
      return '长度需在2-12个字符'
    return ''
  },
  email: (value: string) => {
    if (value && !/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(value))
      return '请输入正确的邮箱'
    return ''
  },
  password: (value: string) => {
    if (value && (value.length < 6 || value.length > 18))
      return '长度需在6-18个字符'
    return ''
  },
}

// 加载用户数据
async function loadUserData() {
  try {
    isLoading.value = true
    const res = await getUserInfo()
    formData.value = {
      user_id: res.data.user_id,
      avatar: res.data.user_image || '', // 后端返回 user_image，前端映射为 avatar
      username: res.data.username || '',
      email: res.data.email || '',
      password: '', // 不加载密码
    }
  }
  catch (error) {
    console.error('加载用户信息失败:', error)
  }
  finally {
    isLoading.value = false
  }
}

// 表单提交
async function submitForm() {
  // 验证所有字段
  errors.value = {
    username: validate.username(formData.value.username),
    email: validate.email(formData.value.email),
    password: validate.password(formData.value.password),
  }

  // 如果有错误不提交
  if (Object.values(errors.value).some(e => e)) {
    return
  }

  try {
    isSubmitting.value = true

    // 构建 FormData 对象
    const formDataObj = new FormData()
    formDataObj.append('user_id', formData.value.user_id.toString())
    formDataObj.append('username', formData.value.username)
    formDataObj.append('email', formData.value.email || '')
    if (avatarFile.value) {
      formDataObj.append('user_image', avatarFile.value)
    }
    if (formData.value.password) {
      formDataObj.append('password', formData.value.password)
    }

    // 调用 API 更新用户信息
    await updateUserInfo(formDataObj)

    // 更新成功后重置状态
    Object.keys(editStates.value).forEach((key) => {
      editStates.value[key as keyof typeof editStates.value] = false
    })
    await loadUserData()
    avatarFile.value = null
    avatarPreview.value = ''
    notyf.success('修改成功！')
    router.go(0)
  }
  catch (error) {
    console.error('更新用户信息失败:', error)
  }
  finally {
    isSubmitting.value = false
  }
}

// 取消修改
function cancelEdit() {
  loadUserData()
  Object.keys(editStates.value).forEach((key) => {
    editStates.value[key as keyof typeof editStates.value] = false
  })
  avatarFile.value = null
  avatarPreview.value = ''
}

// 初始化加载用户数据
onMounted(() => {
  if (GET_TOKEN()) {
    loadUserData()
  }
})
</script>

<template>
  <div class="modify-container">
    <form @submit.prevent="submitForm">
      <!-- 头像上传 -->
      <!-- <div class="input-group">
        <label for="avatar">头像</label>
        <div class="avatar-upload">
          <label for="avatar-input">
            <img
              v-if="avatarPreview || formData.avatar"
              :src="getFullUrl(avatarPreview || formData.avatar)"
              class="avatar-preview"
            >
            <div v-else class="avatar-placeholder">
              <span>点击上传</span>
            </div>
          </label>
          <input
            id="avatar-input"
            type="file"
            accept="image/*"
            style="display: none;"
            @change="handleAvatarChange"
          >
        </div>
      </div> -->

      <!-- 昵称 -->
      <div class="input-group">
        <label for="username">昵称</label>
        <div class="input-wrapper">
          <input
            id="username"
            v-model="formData.username"
            type="text"
            placeholder="请输入昵称"
            :disabled="!editStates.username"
            @blur="errors.username = validate.username(formData.username)"
          >
          <button
            type="button"
            class="edit-btn"
            @click="toggleEdit('username')"
          >
            {{ editStates.username ? '取消' : '修改' }}
          </button>
        </div>
        <div class="error-message">
          {{ errors.username }}
        </div>
      </div>

      <!-- 邮箱 -->
      <div class="input-group">
        <label for="email">邮箱</label>
        <div class="input-wrapper">
          <input
            id="email"
            v-model="formData.email"
            type="email"
            placeholder="请输入邮箱"
            :disabled="!editStates.email"
            @blur="errors.email = validate.email(formData.email)"
          >
          <button
            type="button"
            class="edit-btn"
            @click="toggleEdit('email')"
          >
            {{ editStates.email ? '取消' : '修改' }}
          </button>
        </div>
        <div class="error-message">
          {{ errors.email }}
        </div>
      </div>

      <!-- 密码 -->
      <div class="input-group">
        <label for="password">密码</label>
        <div class="input-wrapper">
          <input
            id="password"
            v-model="formData.password"
            type="password"
            placeholder="请输入新密码"
            :disabled="!editStates.password"
            @blur="errors.password = validate.password(formData.password)"
          >
          <button
            type="button"
            class="edit-btn"
            @click="toggleEdit('password')"
          >
            {{ editStates.password ? '取消' : '修改' }}
          </button>
        </div>
        <div class="error-message">
          {{ errors.password }}
        </div>
      </div>

      <!-- 提交按钮 -->
      <div class="form-actions">
        <button
          type="submit"
          class="submit-btn"
          :disabled="isSubmitting"
        >
          {{ isSubmitting ? '保存中...' : '保存修改' }}
        </button>
        <button
          type="button"
          class="cancel-btn"
          @click="cancelEdit"
        >
          取消
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped lang="scss">
.modify-container {
  padding: 1rem;

  .input-group {
    margin-bottom: 20px;
    display: flex;
    align-items: center;

    label {
      display: block;
      margin-right: 1rem;
      font-weight: bold;
      color: #333;
      width: 4rem;
      text-align: justify;
    }

    .input-wrapper {
      display: flex;
      align-items: center;
      width: 30rem;

      input {
        flex: 1;
        padding: 0.6rem;
        border: 1px solid #ddd;
        border-radius: 4px;
        font-size: 0.9rem;
        margin-right: 0.5rem;

        &:focus {
          border-color: $primary-color;
          outline: none;
        }

        &:disabled {
          background-color: #f5f5f5;
          cursor: not-allowed;
        }
      }

      .edit-btn {
        padding: 0.5rem 1rem;
        background-color: #f0f0f0;
        border: 1px solid #ddd;
        border-radius: 4px;
        cursor: pointer;
        transition: all 0.3s;

        &:hover {
          background-color: #e0e0e0;
        }
      }
    }

    .error-message {
      color: #f56c6c;
      font-size: 0.7rem;
      margin-left: 5rem;
      margin-top: 0.3rem;
    }
  }

  .avatar-upload {
    cursor: pointer;
    position: relative;

    .avatar-preview {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      object-fit: cover;
      border: 1px solid #ddd;
    }

    .avatar-placeholder {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      background-color: #f5f5f5;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px dashed #ddd;
      color: #999;

      &:hover {
        border-color: $primary-color;
      }
    }
  }

  .form-actions {
    margin-top: 30px;
    display: flex;
    gap: 10px;
    justify-content: flex-start;
    margin-left: 5rem;

    button {
      padding: 10px 20px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.3s;

      &:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }
    }

    .submit-btn {
      background-color: $primary-color;
      color: white;
      border: none;

      &:hover:not(:disabled) {
        background-color: $light-green;
      }
    }

    .cancel-btn {
      background-color: white;
      border: 1px solid #ddd;
      color: #666;

      &:hover {
        border-color: #c0c4cc;
      }
    }
  }
}
</style>
