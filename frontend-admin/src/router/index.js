import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/manager/home' },
    { path: '/dataAnalysis', meta: { name: '数据统计' }, component: () => import('@/views/DataAnalysis.vue'), },
    {
      path: '/manager',
      component: () => import('@/views/Manager.vue'),
      children: [
        { path: 'home', meta: { name: '系统首页' }, component: () => import('@/views/manager/Home.vue'),  },
        { path: 'sight', meta: { name: '景区管理' }, component: () => import('@/views/manager/Sight.vue'), },
        { path: 'comment', meta: { name: '评论管理' }, component: () => import('@/views/manager/Comment.vue'), },
        { path: 'question', meta: { name: '问题管理' }, component: () => import('@/views/manager/Question.vue'), },
        { path: 'answer', meta: { name: '答案管理' }, component: () => import('@/views/manager/Answer.vue'), },
        { path: 'admin', meta: { name: '管理员信息' }, component: () => import('@/views/manager/Admin.vue'), },
        { path: 'user', meta: { name: '用户信息' }, component: () => import('@/views/manager/User.vue'), },
      ]
    },
    { path: '/login', component: () => import('@/views/Login.vue') },
    // { path: '/register', component: () => import('@/views/Register.vue') },
    { path: '/404', component: () => import('@/views/404.vue') },
    { path: '/:pathMatch(.*)', redirect: '/404' },
    { path: '/temp', component: () => import('@/views/temp.vue') },
  ]
})

export default router
