<script setup lang="ts">
import type { History } from '@/api/user/type'
import { getBrowsingHistory } from '@/api/user'
import { getFullUrl } from '@/utils/url'
import { Delete } from '@element-plus/icons-vue'
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// 分页参数
const pageNum = ref(1)
const pageSize = ref(12)
const historyList = ref<History[]>([])

// 加载状态
const loading = ref(false)
const noMore = ref(false)

// 获取历史记录列表
async function getHistoryList() {
  if (loading.value || noMore.value)
    return

  loading.value = true
  try {
    const res = await getBrowsingHistory({
      pageNum: pageNum.value,
      pageSize: pageSize.value,
    })

    const newItems = res.data?.list || []
    if (newItems.length === 0) {
      noMore.value = true
      return
    }

    historyList.value = [...historyList.value, ...newItems]
    pageNum.value++

    if (newItems.length < pageSize.value) {
      noMore.value = true
    }
  }
  catch (error) {
    console.error('加载失败:', error)
  }
  finally {
    loading.value = false
  }
}

// 处理删除
async function handleDelete(sightId: number, e: Event) {
  e.stopPropagation()
  try {
    // 调用删除API
    // await deleteHistory(sightId)
    historyList.value = historyList.value.filter(item => item.sight_id !== sightId)
  }
  catch (error) {
    console.error('删除失败:', error)
  }
}

// 图片加载失败处理
function handleImageError(e: Event) {
  const img = e.target as HTMLImageElement
  img.src = '/default-sight-image.jpg' // 替换为你的默认图片路径
}

// 滚动处理
function checkScroll() {
  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop
  const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight
  const clientHeight = document.documentElement.clientHeight

  if (scrollHeight - (scrollTop + clientHeight) < 500 && !loading.value) {
    getHistoryList()
  }
}

// 添加防抖
let debounceTimer: number
function handleScroll() {
  if (loading.value)
    return
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(checkScroll, 100)
}

// 初始加载
onMounted(async () => {
  await getHistoryList()
  window.addEventListener('scroll', handleScroll)
})

// 清除监听
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <div class="history-container">
    <!-- 空状态 -->
    <div v-if="!loading && historyList.length === 0" class="empty-tip">
      <p>暂无浏览记录</p>
    </div>

    <!-- 历史记录列表 -->
    <div class="list">
      <div
        v-for="i in historyList"
        :key="i.sight_id"
        class="item"
        @click="router.push(`/sight/${i.sight_id}`)"
      >
        <div class="up">
          <img
            :src="getFullUrl(i.cover_image)"
            alt="景点图片"
            class="cover-image"
            @error="handleImageError"
          >
        </div>
        <div class="down">
          <div class="info">
            <div class="name">
              {{ i.name }}
            </div>
            <div class="time">
              {{ i.time }}
            </div>
          </div>
          <button
            class="delete-btn"
            @click.stop="handleDelete(i.sight_id, $event)"
          >
            <Delete class="icon" />
            <span>删除</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="status loading">
      加载中...
    </div>
    <div v-if="noMore" class="status no-more">
      没有更多浏览记录了
    </div>
  </div>
</template>

<style scoped lang="scss">
.history-container {
  padding: 16px;
  max-width: 1200px;
  margin: 0 auto;
  min-height: 60vh;

  .empty-tip {
    text-align: center;
    padding: 60px 0;
    color: #999;

    img {
      width: 120px;
      opacity: 0.6;
      margin-bottom: 16px;
    }

    p {
      font-size: 14px;
      margin-top: 8px;
    }
  }

  .list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 24px;

    .item {
      width: 100%;
      cursor: pointer;
      transition:
        transform 0.2s ease,
        box-shadow 0.2s ease;
      border-radius: 8px;
      overflow: hidden;
      background: #fff;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

        .cover-image {
          transform: scale(1.05);
        }
      }

      &:active {
        transform: scale(0.98);
      }

      .up {
        width: 100%;
        height: 160px;
        overflow: hidden;

        .cover-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }
      }

      .down {
        padding: 12px;
        display: flex;
        justify-content: space-between;
        align-items: center;

        .info {
          flex: 1;
          min-width: 0;

          .name {
            font-size: 14px;
            font-weight: 500;
            color: #333;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .time {
            font-size: 12px;
            color: #999;
            margin-top: 4px;
          }
        }

        .delete-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          background: transparent;
          border: none;
          color: #999;
          cursor: pointer;
          font-size: 12px;
          border-radius: 4px;
          transition: all 0.2s ease;

          &:hover {
            color: #ff4d4f;
            background: rgba(255, 77, 79, 0.1);

            .icon {
              color: inherit;
            }
          }

          &:active {
            transform: scale(0.9);
          }

          .icon {
            width: 16px;
            height: 16px;
            transition: color 0.2s ease;
          }
        }
      }
    }
  }

  .status {
    text-align: center;
    padding: 24px;
    color: #999;
    font-size: 14px;

    &.loading {
      color: #409eff;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;

      &::after {
        content: '';
        display: inline-block;
        width: 16px;
        height: 16px;
        border: 2px solid rgba(64, 158, 255, 0.2);
        border-radius: 50%;
        border-top-color: #409eff;
        animation: spin 1s linear infinite;
      }
    }
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 768px) {
  .history-container {
    padding: 12px;

    .list {
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 12px;

      .item {
        .up {
          height: 120px;
        }

        .down {
          padding: 8px;

          .info .name {
            font-size: 13px;
          }

          .delete-btn {
            padding: 2px;
            background: rgba(0, 0, 0, 0.05) !important;

            span {
              display: none;
            }
          }
        }

        &:active {
          transform: scale(0.96) !important;
        }
      }
    }

    .empty-tip {
      padding: 40px 0;

      img {
        width: 80px;
      }
    }
  }
}
</style>
