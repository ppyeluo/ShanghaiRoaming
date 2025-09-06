<script setup lang="ts">
import LoginDialog from '@/components/login/index.vue'
import { useUserStore } from '@/stores/user'
import { GET_TOKEN } from '@/utils/token'
import { getFullUrl } from '@/utils/url'

import { ArrowRight, Edit, Failed, Memo, MessageBox, Pointer, Star, Sunrise, User } from '@element-plus/icons-vue'

import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const userStore = useUserStore()

onMounted(() => {
  userStore.fetchUserInfo()
})
const router = useRouter()
const isCardVisible = ref(false)
const loginDialog = ref<InstanceType<typeof LoginDialog> | null>(null)
function openLoginDialog(type: 'password' | 'sms') {
  loginDialog.value?.openDialog(type)
}

// 显示卡片
function showCard() {
  isCardVisible.value = true
}

// 延迟隐藏卡片，防止鼠标快速移动导致闪烁
let hideTimeout: number | null = null

function hideCard() {
  hideTimeout = window.setTimeout(() => {
    isCardVisible.value = false
  }, 200) // 延迟 200ms 隐藏
}

// 取消延迟隐藏
function cancelHide() {
  if (hideTimeout) {
    clearTimeout(hideTimeout)
    hideTimeout = null
  }
}
function goLogout() {
  userStore.logout()
  // 检查当前路由是否需要认证
  const requiresAuth = router.currentRoute.value.meta.requiresAuth || true
  if (requiresAuth) {
    router.push('/')
  }
}
</script>

<template>
  <div class="avatar-container">
    <LoginDialog ref="loginDialog" />
    <!-- 登录状态 -->
    <div
      v-if="GET_TOKEN()"
      class="avatar"
      @mouseenter="showCard"
      @mouseleave="hideCard"
    >
      <img :src="getFullUrl(userStore.userInfo.user_image)" alt="avatar">
    </div>
    <!-- 未登录状态 -->
    <div
      v-else
      class="avatar"
      @mouseenter="showCard"
      @mouseleave="hideCard"
    >
      <img src="@/assets/images/notLoggedIn.jpg" alt="avatar">
    </div>
    <!-- 卡片上方小箭头 -->
    <div
      v-show="isCardVisible"
      class="arrow"
      @mouseenter="cancelHide"
      @mouseleave="hideCard"
    />
    <!-- 卡片显示 -->
    <div
      v-show="isCardVisible"
      class="avatar-card"
      @mouseenter="cancelHide"
      @mouseleave="hideCard"
    >
      <div v-if="GET_TOKEN()" class="logged-in">
        <div class="info">
          <div class="info-avatar">
            <img :src="userStore.userInfo.user_image" alt="avatar">
          </div>
          <div class="user">
            <div class="username">
              {{ userStore.userInfo.username }}
            </div>
            <div class="vip">
              <div v-if="userStore.userInfo.vip" class="yes">
                VIP
              </div>
              <div v-else class="no">
                普通用户
              </div>
            </div>
          </div>
        </div>
        <div class="line" />
        <div class="menu">
          <li class="list" @click="router.push('/personalCenter/modify')">
            <div class="text">
              <User class="icon-inner" />
              <span>修改资料</span>
            </div>
            <ArrowRight class="icon" />
          </li>
          <li class="list" @click="router.push('/personalCenter/comment')">
            <div class="text">
              <Edit class="icon-inner" />
              <span>我的评论</span>
            </div>
            <ArrowRight class="icon" />
          </li>
          <li class="list" @click="router.push('/personalCenter/question')">
            <div class="text">
              <Pointer class="icon-inner" />
              <span>我的问答</span>
            </div>
            <ArrowRight class="icon" />
          </li>
        </div>
        <div class="line" />
        <div class="logout" @click="goLogout">
          <div class="text">
            <Failed class="icon-inner" />
            <span>退出登录</span>
          </div>
        </div>
      </div>
      <div v-else class="logged-out">
        <div class="top">
          登录后你可以：
        </div>
        <div class="content">
          <div class="li">
            <Star class="icon" /><div>收藏心仪景区</div>
          </div>
          <div class="li">
            <Memo class="icon" /><div>发表景区评论</div>
          </div>
          <div class="li">
            <MessageBox class="icon" /><div>获取个性化推荐</div>
          </div>
          <div class="li">
            <Sunrise class="icon" /><div>参与问答社区</div>
          </div>
        </div>
        <button class="login" @click="openLoginDialog('password')">
          立即登录
        </button>
        <div class="register">
          首次使用？<span class="key" @click="openLoginDialog('sms')">点我注册</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.avatar-container {
  position: relative;
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;

  .avatar {
    width: 100%;
    height: 2.5rem;
    cursor: pointer;
    display: flex;
    align-items: center;

    img {
      width: 2.5rem;
      height: 2.5rem;
      border-radius: 50%;
      overflow: hidden;
      flex-shrink: 0;
      object-fit: cover; /* 确保图片按比例填充头像圆形 */
    }
    // .username {
    //   margin-left: 0.3rem;
    //   font-size: 0.85rem;
    //   flex: 1;
    //   white-space: nowrap; /* 禁止换行 */
    //   overflow: hidden; /* 超出部分隐藏 */
    //   text-overflow: ellipsis; /* 超出部分显示省略号 */
    // }
  }
  .arrow {
    position: absolute;
    top: 3.7rem;
    right: 0.7rem;
    z-index: 100;
    width: 0.7rem;
    height: 0.7rem;
    display: flex; /* 为了居中内容 */
    align-items: center; /* 垂直居中 */
    justify-content: center; /* 水平居中 */
    background-color: #fff;
    transform: rotate(45deg);
    transform-origin: center;
  }
  .avatar-card {
    z-index: 99;
    position: absolute;
    top: 4rem;
    right: -7rem;
    width: fit-content;
    background-color: #fff;
    border-radius: 0.5rem;
    box-shadow:
      0 12px 20px rgba(0, 0, 0, 0.15),
      0 2px 6px rgba(0, 0, 0, 0.1);
    overflow: hidden;
    padding: 1rem;

    .logged-in {
      .info {
        display: flex;
        height: 3rem;
        align-items: center;

        .info-avatar {
          img {
            width: 3rem;
            height: 3rem;
            border-radius: 50%;
            object-fit: cover;
          }
        }
        .user {
          margin: 0 0.5rem;
          .username {
            font-weight: 800;
            cursor: default;
          }
          .vip {
            width: fit-content;
            font-size: 0.8rem;
            margin-top: 0.2rem;
            cursor: pointer;
            .yes {
              background-color: rgba($color: $orange, $alpha: 0.7);
              color: $primary-color;
              font-style: italic;
              padding: 0.1rem 0.3rem;
              border-radius: 0.4rem;
              font-weight: bold;
            }
            .no {
              padding: 0.1rem 0.3rem;
              border-radius: 0.4rem;
              font-weight: bold;
              white-space: nowrap;
              background-color: rgba($color: #cad0d3, $alpha: 0.4);
              color: #71727a;
            }
          }
        }
      }
      .menu {
        font-size: 0.9rem;
        .list {
          display: flex;
          justify-content: space-between;
          align-items: center;
          cursor: pointer;
          padding: 0.5rem;
          white-space: nowrap;
          border-radius: 0.5rem;
          transition: 0.3s;
          &:hover {
            background-color: rgba($color: $primary-color, $alpha: 0.4);
          }
          .text {
            display: flex;
            align-items: center;
            margin-right: 1rem;
            .icon-inner {
              width: 1.3em;
              height: 1.3em;
              margin-right: 0.3rem;
            }
          }
          .icon {
            width: 1em;
            height: 1em;
          }
        }
      }
      .logout {
        display: flex;
        justify-content: space-between;
        align-items: center;
        cursor: pointer;
        padding: 0.5rem;
        white-space: nowrap;
        border-radius: 0.5rem;
        transition: 0.3s;
        transition: 0.3s;
        &:hover {
          background-color: rgba($color: $primary-color, $alpha: 0.4);
        }
        .text {
          display: flex;
          align-items: center;
          margin-right: 1rem;
          .icon-inner {
            width: 1.3em;
            height: 1.3em;
            margin-right: 0.3rem;
          }
        }
      }
      .line {
        width: 95%;
        height: 0.07rem;
        background-color: #999;
        margin: 0.7rem auto;
      }
    }
    .logged-out {
      font-size: 1rem;
      padding: 0.7rem 0;
      width: 21rem;
      .top {
        font-weight: 600;
      }
      .content {
        display: flex;
        flex-wrap: wrap;
        margin: 0 auto;
        padding-left: 1rem;
        .li {
          flex: 1 1 50%; /* 让每个box占据容器的50%宽度 */
          box-sizing: border-box; /* 确保padding和border不会影响盒模型的宽度 */
          display: flex;
          align-items: center;
          cursor: pointer;
          margin-top: 1rem;
          .icon {
            width: 1.1em;
            height: 1.1em;
            color: $primary-color;
            margin-right: 0.2rem;
          }
        }
      }
      .login {
        width: 100%;
        margin-top: 0.7rem;
        padding: 0.5rem;
        font-size: 0.9rem;
        color: #fff;
        border-radius: 0.3rem;
        background-color: $primary-color;
        cursor: pointer;
      }
      .register {
        margin-top: 0.7rem;
        display: flex;
        justify-content: center;

        .key {
          color: $primary-color;
          cursor: pointer;
        }
      }
    }
  }
}
</style>
