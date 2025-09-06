import { GET_TOKEN } from '@/utils/token'
import { Notyf } from 'notyf'
import { createRouter, createWebHistory } from 'vue-router'
import 'notyf/notyf.min.css'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // 管理路由
  routes: [
    {
      path: '/',
      component: () => import('@/views/home/index.vue'),
      meta: { requiresAuth: false }, // 不需要登录
    },
    {
      path: '/personalCenter',
      component: () => import('@/views/personalCenter/index.vue'),
      meta: { requiresAuth: true }, // 需要登录
      children: [
        {
          path: 'collect',
          component: () => import('@/views/personalCenter/collect/index.vue'),
        },
        {
          path: 'history',
          component: () => import('@/views/personalCenter/history/index.vue'),
        },
        {
          path: 'modify',
          component: () => import('@/views/personalCenter/modify/index.vue'),
        },
        {
          path: 'comment',
          component: () => import('@/views/personalCenter/comment/index.vue'),
        },
        {
          path: 'question',
          component: () => import('@/views/personalCenter/question/index.vue'),
        },
      ],
    },
    {
      path: '/sight/:sight_id',
      component: () => import('@/views/sight/index.vue'),
      meta: { requiresAuth: false },
    },
    {
      path: '/photo/:sight_id',
      component: () => import('@/views/photo/index.vue'),
      meta: { requiresAuth: false },
    },
    {
      path: '/community',
      component: () => import('@/views/community/index.vue'),
      meta: { requiresAuth: false },
      children: [
        {
          path: 'question',
          component: () => import('@/views/community/question/index.vue'),
        },
        {
          path: 'questionDetail/:question_id',
          component: () => import('@/views/community/questionDetail/index.vue'),
        },
        {
          path: 'search',
          component: () => import('@/views/community/search/index.vue'),
        },
      ],
    },
    {
      path: '/search/:keyword',
      component: () => import('@/views/search/index.vue'),
      meta: { requiresAuth: false },
    },
    {
      path: '/temp',
      component: () => import('@/views/temp/index.vue'),
      meta: { requiresAuth: false },
    },
  ],
  // 滚动行为：控制滚动条位置
  scrollBehavior() {
    return {
      left: 0,
      top: 0,
    }
  },
})

// 配置 Notyf
const notyf = new Notyf({
  duration: 4000,
  position: { x: 'right', y: 'top' },
  types: [
    {
      type: 'auth-warning',
      background: '#FF9800',
      icon: false,
      dismissible: true,
    },
  ],
})
// 添加全局前置守卫
router.beforeEach(async (to, _from, next) => {
  // 检查路由是否需要认证
  if (to.meta.requiresAuth) {
    // 检查登录状态
    const isAuthenticated = GET_TOKEN()

    if (!isAuthenticated) {
      // 显示警告通知
      notyf.open({
        type: 'auth-warning',
        message: '请先登录',
        duration: 5000,
      })
      // 阻止导航，不跳转页面
      return next(false)
    }
  }

  // 其他情况直接放行
  next()
})
export default router
