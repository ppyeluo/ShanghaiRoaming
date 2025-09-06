<script setup lang='ts'>
import type { UserInfo } from '@/api/user/type'
import { getUserInfo } from '@/api/user'
import { GET_TOKEN } from '@/utils/token'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const userInfo = ref<UserInfo>({
  user_id: 0,
  username: '',
  vip: 0,
  user_image: '',
  phone: '',
  email: '',
})
onMounted(async () => {
  if (GET_TOKEN()) {
    const res = await getUserInfo()
    userInfo.value = res.data
  }
})
</script>

<template>
  <div class="personal-container w">
    <div class="bgc" />
    <div class="header">
      <div class="left">
        <img :src="userInfo.user_image" alt="">
      </div>
      <div class="right">
        <div class="username">
          {{ userInfo.username }}
        </div>
      </div>
    </div>
    <div class="menu">
      <div :class="{ active: route.path === '/personalCenter/history' }" class="item" @click="router.push('/personalCenter/history')">
        浏览历史
      </div>
      <div :class="{ active: route.path === '/personalCenter/collect' }" class="item" @click="router.push('/personalCenter/collect')">
        收藏列表
      </div>
      <div :class="{ active: route.path === '/personalCenter/modify' }" class="item" @click="router.push('/personalCenter/modify')">
        修改资料
      </div>
      <div :class="{ active: route.path === '/personalCenter/comment' }" class="item" @click="router.push('/personalCenter/comment')">
        我的评论
      </div>
      <div :class="{ active: route.path === '/personalCenter/question' }" class="item" @click="router.push('/personalCenter/question')">
        我的问答
      </div>
    </div>
    <div class="content">
      <router-view v-if="route.path === '/personalCenter/modify'" />
      <router-view v-if="route.path === '/personalCenter/history'" />
      <router-view v-if="route.path === '/personalCenter/collect'" />
      <router-view v-if="route.path === '/personalCenter/comment'" />
      <router-view v-if="route.path === '/personalCenter/question'" />
    </div>
  </div>
</template>

<style scoped lang='scss'>
.personal-container {
  .bgc {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 12rem;
    z-index: -1;
    background: linear-gradient(to bottom, transparent -100px, #f6eef0 300px),
      linear-gradient(to right, #d2eef9, #ffd1de);
  }
  margin-top: 4rem;
  .header {
    display: flex;
    margin-bottom: 1rem;
    .left {
      width: 4rem;
      height: 4rem;
      img {
        width: 100%;
        height: 100%;
        border-radius: 50%;
      }
    }
    .right {
      margin-left: 1rem;
      .username {
        margin-top: 1rem;
      }
    }
  }
  .menu {
    display: flex;
    border-bottom: 1px solid #ccc;
    .item {
      cursor: pointer;
      padding: 0.6rem 0.2rem;
      margin: 0 1rem;
      &.active {
        border-bottom: 2px solid $primary-color;
      }
    }
  }
}
</style>
