<template>
  <div class="manager-container">
    <div class="manager-header">
      <div class="manager-header-left">
        <img src="@/assets/imgs/logo.png" alt="">
        <!-- <div class="title">魔都漫游</div> -->
      </div>
      <div class="manager-header-center">
        <el-breadcrumb separator="/">
          <el-breadcrumb-item :to="{ path: '/manager/home' }">首页</el-breadcrumb-item>
          <el-breadcrumb-item>{{ router.currentRoute.value.meta.name }}</el-breadcrumb-item>
        </el-breadcrumb>
      </div>
      <div class="manager-header-right">
        <el-dropdown class="user-dropdown">
          <div class="user-info">
            <img class="user-avatar" :src="data.user.avatar" alt="">
            <span class="user-name">{{ data.user.name }}</span>
            <el-icon class="dropdown-icon"><arrow-down /></el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
    
    <div class="manager-main">
      <div class="manager-main-left">
        <el-menu 
          class="sidebar-menu"
          :default-active="router.currentRoute.value.path"
          :default-openeds="['1', '2']"
          router
        >
          <el-menu-item index="/manager/home">
            <el-icon><House /></el-icon>
            <span>系统首页</span>
          </el-menu-item>
          <el-menu-item index="/dataAnalysis">
            <el-icon><DataLine /></el-icon>
            <span>数据统计</span>
          </el-menu-item>
          <el-menu-item index="/manager/sight">
            <el-icon><MoonNight /></el-icon>
            <span>景区管理</span>
          </el-menu-item>
          <el-menu-item index="/manager/comment">
            <el-icon><Tickets /></el-icon>
            <span>评论管理</span>
          </el-menu-item>
          <el-menu-item index="/manager/question">
            <el-icon><MagicStick /></el-icon>
            <span>问答管理</span>
          </el-menu-item>
          <el-sub-menu index="2" v-if="data.user.role === 'SUPERADMIN'">
            <template #title>
              <el-icon><Menu /></el-icon>
              <span>用户管理</span>
            </template>
            <el-menu-item index="/manager/admin">管理员信息</el-menu-item>
            <el-menu-item index="/manager/user">用户信息</el-menu-item>
          </el-sub-menu>
          <el-menu-item index="/manager/user" v-else>
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
        </el-menu>
      </div>
      <div class="manager-main-right">
        <RouterView @updateUser="updateUser" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive } from "vue";
import router from "@/router/index.js";
import {ElMessage} from "element-plus";

const data = reactive({
  user: JSON.parse(localStorage.getItem('admin') || '{}')
})

const logout = () => {
  localStorage.removeItem('admin')
  router.push('/login')
}

const updateUser = () => {
  data.user = JSON.parse(localStorage.getItem('admin') || '{}')
}

if (!data.user.admin_id) {
  logout()
  ElMessage.error('请登录！')
}
</script>


<style lang="scss" scoped>
.manager-container {
  background-color: #f8f8ff;
  min-height: 100vh;

  .manager-header {
    height: 60px;
    background-color: #fff;
    display: flex;
    align-items: center;
    box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);

    &-left {
      background-color: #9cd36b;
      width: 200px;
      height: 100%;
      padding-left: 10px;
      display: flex;
      align-items: center;

      img {
        width: 90%;
        padding: 15px;
      }

      // .title {
      //   font-weight: bold;
      //   font-size: 16px;
      //   margin-left: 5px;
      //   color: #000;
      // }
    }

    &-center {
      flex: 1;
      padding-left: 20px;
    }

    &-right {
      .el-dropdown {
        cursor: pointer;

        > div {
          padding-right: 20px;
          display: flex;
          align-items: center;

          img {
            width: 40px;
            height: 40px;
            border-radius: 50%;
          }

          span {
            margin-left: 5px;
            color: #333;
          }

          .el-icon {
            color: #fff;
          }
        }
      }
    }
  }

  .manager-main {
    display: flex;

    &-left {
      width: 200px;
      min-height: calc(100vh - 60px);

      .el-menu {
        width: 100%;
        height: 100%;
        background-color: #9cd36b;
        border: none;

        :deep(.el-sub-menu__title),
        .el-menu-item {
          color: #000;
          height: 50px;
          line-height: 50px;
          background-color: #9cd36b !important;

          &:hover {
            background-color: #84c341 !important;
            color: #fff;
          }
        }

        .el-menu--inline .el-menu-item {
          padding-left: 50px !important;
        }

        .is-active {
          color: #fff !important;
          background-color: #5bae23 !important;
        }
      }
    }

    &-right {
      flex: 1;
      width: 0;
      background-color: #f8f8ff;
      padding: 10px;
    }
  }
}

// ElementUI 样式覆盖
:deep(.el-breadcrumb__inner),
:deep(.el-breadcrumb__separator) {
  color: #333 !important;
}

:deep(th.el-table__cell) {
  background-color: #f8f8f8 !important;
  color: #666;
}
</style>