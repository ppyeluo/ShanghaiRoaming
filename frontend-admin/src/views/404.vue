<template>
  <div @keyup.esc="goHome">
    <div style="height: 100vh; display: flex; justify-content: center; align-items: center">
      <div style="width: 30%">
        <img src="@/assets/imgs/404.jpg" alt="" style="width: 100%">
        <div style="font-size: 30px; text-align: center">找不到页面啦！<router-link to="/" style="color: #8e42f7;">返回主页</router-link></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// 返回主页方法
const goHome = () => {
  router.push('/')
}

// 监听键盘事件
const handleKeyUp = (e) => {
  if (e.key === 'Escape') {
    goHome()
  }
}

// 添加全局键盘事件监听
onMounted(() => {
  window.addEventListener('keyup', handleKeyUp)
})

// 移除事件监听
onBeforeUnmount(() => {
  window.removeEventListener('keyup', handleKeyUp)
})
</script>