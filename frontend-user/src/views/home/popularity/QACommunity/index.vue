<script setup lang='ts'>
import type { question } from '@/api/QACommunity/type'
import { getTopQuestions } from '@/api/QACommunity'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import { useRouter } from 'vue-router'

const router = useRouter()
const topQuestionsList = ref<question[]>([])
const startIndex = ref(0) // 当前滚动索引
const intervalTime = 50 // 控制滚动速度 (每帧移动)
const itemHeight = 2.4 // 每条item的高度，保持和CSS一致
const visibleCount = 8 // 显示8条数据
const totalItems = ref(0) // 数据总数
onMounted(async () => {
  const res = await getTopQuestions()
  topQuestionsList.value = res.data
  totalItems.value = topQuestionsList.value.length
})
//
// **关键逻辑**：生成 "复制头尾" 数据，确保无缝衔接
const renderData = computed(() => {
  return [...topQuestionsList.value, ...topQuestionsList.value.slice(0, visibleCount)]
})
// **核心滚动逻辑**：动态改变滚动位置
const listStyle = computed(() => ({
  transform: `translateY(-${startIndex.value}rem)`,
  transition: 'transform 0.1s linear',
}))

let scrollInterval: number | undefined
// **开启滚动**
// **启动滚动**
function startScroll() {
  if (scrollInterval === undefined) {
    scrollInterval = setInterval(() => {
      startIndex.value += 0.1
      const totalHeight = itemHeight * topQuestionsList.value.length

      // 滚动到末尾时无缝重置
      if (startIndex.value >= totalHeight) {
        startIndex.value = 0
      }
    }, intervalTime)
  }
}

// **暂停滚动**
function pauseScroll() {
  if (scrollInterval !== undefined) {
    clearInterval(scrollInterval)
    scrollInterval = undefined
  }
}

// **页面加载启动滚动**
onMounted(startScroll)

// **页面卸载清理定时器**
onUnmounted(() => {
  if (scrollInterval !== undefined) {
    clearInterval(scrollInterval)
  }
})
// 按钮操作
function goToCommunity() {
  router.push('/community/question')
}
function askQuestion() {
  router.push({
    path: '/community/question',
    query: { openModal: 'true' },
  })
}
</script>

<template>
  <div class="qa-container">
    <h2 class="qa-title">
      问答社区
    </h2>
    <!-- 滚动区域 -->
    <div class="qa-scroll">
      <div class="list-wrapper">
        <div class="list" :style="listStyle">
          <div
            v-for="i in renderData" :key="i.question_id" class="list-item"
            @mouseenter="pauseScroll"
            @mouseleave="startScroll"
            @click="router.push(`/community/questionDetail/${i.question_id}`)"
          >
            <div class="ellipsis-text">
              {{ i.content }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部按钮 -->
    <div class="qa-footer">
      <button class="btn" @click="askQuestion">
        我要提问
      </button>
      <button class="btn" @click="goToCommunity">
        进入社区
      </button>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.qa-container {
  width: 25rem;
  height: 28rem;
  display: flex;
  flex-direction: column;

  /* 标题样式 */
  .qa-title {
    font-weight: 900;
    font-size: 1.5rem;
    height: 3rem;
    padding-top: 0.7rem;
    text-align: center;
  }

  /* 滚动区域 */
  .qa-scroll {
    width: 100%;
    flex: 1;
    height: 19.2rem;
    overflow: hidden;
    .list-wrapper {
      height: 100%;
      overflow: hidden;
      position: relative;
      cursor: pointer;
      .list {
        display: flex;
        flex-direction: column;
        .list-item {
          height: 2.4rem;
          padding: 10px;
          width: 100%;
          width: 100%;
          font-size: 1rem;
          padding: 0.7rem 1rem;
          color: rgba($color: $purple, $alpha: 0.6);
          font-weight: 800;
          background-color: rgba($color: $light-green, $alpha: 0.8);
          &:nth-child(2n) {
            background-color: rgba($color: $yellow-green, $alpha: 0.8);
          }
          .ellipsis-text {
            width: 100%; /* 设置宽度 */
            white-space: nowrap; /* 禁止换行 */
            overflow: hidden; /* 超出部分隐藏 */
            text-overflow: ellipsis; /* 超出的文字用省略号显示 */
          }
        }
      }
    }
  }
  /* 底部按钮 */
  .qa-footer {
    height: 5rem;
    display: flex;
    justify-content: space-around;
    align-items: center;

    .btn {
      background-color: rgba($color: $orange, $alpha: 0.7);
      color: rgba($color: $primary-color, $alpha: 0.8);
      border: none;
      font-size: 1rem;
      border-radius: 5px;
      padding: 0.5rem 0.7rem;
      cursor: pointer;
      transition: background 0.3s ease;
    }

    .btn:hover {
      background-color: rgba($color: $orange, $alpha: 0.5);
    }
  }
}
</style>
