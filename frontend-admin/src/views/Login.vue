<template>
  <div class="login-container" @keyup.enter="login">
    <div class="login-box">
      <div style="font-weight: bold; font-size: 24px; text-align: center; margin-bottom: 30px; color: #5bae23">魔都漫游</div>
      <el-form ref="formRef" :model="data.form" :rules="data.rules">
        <el-form-item prop="username">
          <el-input :prefix-icon="User" size="large" v-model="data.form.username" placeholder="请输入账号"></el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input show-password :prefix-icon="Lock" size="large" v-model="data.form.password" placeholder="请输入密码"></el-input>
        </el-form-item>
        <el-form-item prop="role">
          <el-select size="large" v-model="data.form.role">
            <el-option value="ADMIN" label="普通管理员"></el-option>
            <el-option value="SUPERADMIN" label="超级管理员"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button size="large" type="primary" style="width: 100%;" @click="login">登 录</el-button>
        </el-form-item>
        <!-- <div style="text-align: right">
          还没有账号？请 <a style="color: #377a5b" href="/register">注册</a>
        </div> -->
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { User, Lock } from "@element-plus/icons-vue";
import request from "@/utils/request.js";
import {ElMessage} from "element-plus";
import router from "@/router/index.js";

const data = reactive({
  dialogVisible: true,
  form: { role: 'ADMIN' },
  rules: {
    username: [
      { required: true, message: '请输入账号', trigger: 'blur' }
    ],
    password: [
      { required: true, message: '请输入密码', trigger: 'blur' }
    ]
  }
})

const formRef = ref()

const login = async () => {
  try {
    // 1. 表单验证
    const valid = await new Promise((resolve) => {
      formRef.value.validate(resolve)
    })
    
    if (!valid) return // 表单验证不通过

    // 2. 发送登录请求
    const res = await request.post('/api/manage/admin/login', data.form)
      .catch(error => {
        // 拦截401错误，返回响应数据
        if (error.response && error.response.status === 401) {
          return error.response
        }
        // 其他错误继续抛出
        return Promise.reject(error)
      })

    // 3. 处理登录结果
    if (res.status === 200 || res.code === 200) {
      ElMessage.success('登录成功')
      localStorage.setItem('admin', JSON.stringify(res.data))
      await router.push('/manager/home')
    } else {
      const errorMsg = res.data?.message || '登录失败，请检查账号密码'
      ElMessage.error(errorMsg)
    }
  } catch (error) {
    console.error('登录出错:', error)
    const errorMsg = error.response?.data?.message || '登录失败，请稍后重试'
    ElMessage.error(errorMsg)
  }
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(to bottom, transparent -100px, #8e42f7 300px), 
    linear-gradient(to right, #5bae23, orange,red,pink,#9cd36b, #84c341);
  /* background-image: url("@/assets/imgs/bg.jpg");
  background-size: cover; */
}
.login-box {
  width: 350px;
  padding: 30px;
  border-radius: 5px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  background-color: rgba(255, 255, 255, 0.7);
}
</style>