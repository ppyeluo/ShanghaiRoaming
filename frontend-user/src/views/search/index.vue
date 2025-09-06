<script setup lang="ts">
import { getSearch } from '@/api/search'
import Pagination from '@/components/pagination/index.vue'
import SearchInput from '@/components/search/index.vue'
import { getFullUrl } from '@/utils/url'
import { ref, watch } from 'vue'

import { useRoute, useRouter } from 'vue-router'

interface SearchItem {
  sight_id: number
  cover_image: string
  name: string
  comment_score: number
  comment_count: number
}

// 排序类型定义
type SortType = 'default' | 'score' | 'hot' | 'comments'

const route = useRoute()
const router = useRouter()
const currentPage = ref<number>(1)
const pageSize = ref<number>(16)
const searchList = ref<SearchItem[]>([])
const totalPages = ref<number>(0)
const isLoading = ref<boolean>(false)
const error = ref<string | null>(null)
const activeSort = ref<SortType>('default') // 当前选中的排序方式

// 监听路由参数变化重新获取数据
watch(
  () => route.params.keyword,
  async (newKeyword) => {
    if (newKeyword) {
      currentPage.value = 1 // 重置到第一页
      await fetchSearchData()
    }
  },
  { immediate: true },
)

// 监听页码或排序变化重新获取数据
watch([currentPage, activeSort], fetchSearchData)

async function fetchSearchData() {
  if (!route.params.keyword)
    return

  isLoading.value = true
  error.value = null

  try {
    const res = await getSearch(
      route.params.keyword as string,
      currentPage.value,
      pageSize.value,
      activeSort.value, // 添加排序参数
    )
    searchList.value = res.data.data
    totalPages.value = res.data.totalPages
  }
  catch (err) {
    error.value = '获取数据失败，请稍后重试'
    console.error('搜索失败:', err)
  }
  finally {
    isLoading.value = false
  }
}

// 切换排序方式
function changeSort(sortType: SortType) {
  activeSort.value = sortType
  currentPage.value = 1 // 切换排序时重置到第一页
}
</script>

<template>
  <div class="w">
    <SearchInput />
  </div>
  <div class="search-result-container">
    <div class="sort-menu">
      <div
        class="li"
        :class="{ active: activeSort === 'default' }"
        @click="changeSort('default')"
      >
        综合排序
      </div>
      <div
        class="li"
        :class="{ active: activeSort === 'score' }"
        @click="changeSort('score')"
      >
        评分最高
      </div>
      <div
        class="li"
        :class="{ active: activeSort === 'hot' }"
        @click="changeSort('hot')"
      >
        热度最高
      </div>
      <div
        class="li"
        :class="{ active: activeSort === 'comments' }"
        @click="changeSort('comments')"
      >
        最多评论
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="error">
      {{ error }}
    </div>

    <!-- 搜索结果 -->
    <div v-if="!error">
      <!-- 骨架屏加载状态 -->
      <div v-if="isLoading" class="skeleton-container">
        <div v-for="i in 8" :key="i" class="skeleton-item">
          <div class="skeleton-photo" />
          <div class="skeleton-info">
            <div class="skeleton-title" />
            <div class="skeleton-meta">
              <div class="skeleton-score" />
              <div class="skeleton-comments" />
            </div>
          </div>
        </div>
      </div>

      <div v-if="!isLoading">
        <div v-if="searchList.length > 0" class="search-list">
          <div
            v-for="item in searchList" :key="item.sight_id" class="search-item"
            @click="router.push(`/sight/${item.sight_id}`)"
          >
            <div class="item-photo">
              <img :src="getFullUrl(item.cover_image)" :alt="item.name" loading="lazy">
            </div>
            <div class="item-info">
              <h3 class="item-name">
                {{ item.name }}
              </h3>
              <div class="item-meta">
                <span class="item-score">{{ item.comment_score }}分</span>
                <span class="item-comments">{{ item.comment_count }}条评论</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 无结果提示 -->
        <div v-else class="no-results">
          没有找到相关结果
        </div>

        <!-- 分页控件 -->
        <Pagination
          v-if="totalPages > 1"
          :current-page="currentPage"
          :total-pages="totalPages"
          :is-loading="isLoading"
          @page-change="(newPage) => currentPage = newPage"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.search-result-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 0;

  .error,
  .no-results {
    text-align: center;
    padding: 40px;
    font-size: 18px;
  }

  .error {
    color: #ff4d4f;
  }

  .sort-menu {
    display: flex;
    align-items: center;
    justify-content: start;
    margin-bottom: 1em;
    font-family: 'Helvetica Neue', Arial, sans-serif;
    color: #323232;
    padding-bottom: 1em;
    border-bottom: 1px solid #e1dcdc;
    .li {
      padding: 0.5rem 1.5rem;
      border-radius: 0.5rem;
      margin-right: 0.5rem;
      cursor: pointer;
      &:hover {
        color: $primary-color;
      }
      &.active {
        background-color: rgba($color: $primary-color, $alpha: 0.2);
        color: $primary-color;
      }
    }
  }

  /* 骨架屏样式 */
  .skeleton-container {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    margin-bottom: 30px;
    justify-content: flex-start;

    .skeleton-item {
      flex: 1 1 calc(25% - 20px);
      min-width: 250px;
      max-width: 300px;
      background: #fff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      margin-bottom: 20px;

      .skeleton-photo {
        width: 100%;
        height: 160px;
        background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
        background-size: 200% 100%;
        animation: shimmer 1.5s infinite;
      }

      .skeleton-info {
        padding: 16px;

        .skeleton-title {
          height: 20px;
          width: 80%;
          background: #f0f0f0;
          margin-bottom: 12px;
          border-radius: 4px;
          animation: shimmer 1.5s infinite;
        }

        .skeleton-meta {
          display: flex;
          align-items: center;

          .skeleton-score {
            height: 16px;
            width: 40px;
            background: #f0f0f0;
            margin-right: 12px;
            border-radius: 4px;
            animation: shimmer 1.5s infinite;
          }

          .skeleton-comments {
            height: 16px;
            width: 80px;
            background: #f0f0f0;
            border-radius: 4px;
            animation: shimmer 1.5s infinite;
          }
        }
      }
    }
  }

  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }
    100% {
      background-position: -200% 0;
    }
  }

  .search-list {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    margin-bottom: 30px;
    justify-content: flex-start;

    .search-item {
      flex: 1 1 calc(25% - 20px); /* 默认每行4个，减去gap */
      min-width: 250px; /* 卡片最小宽度 */
      max-width: 300px; /* 卡片最大宽度 */
      background: #fff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      transition: transform 0.2s;
      margin-bottom: 20px;
      cursor: pointer;

      &:hover {
        transform: translateY(-1px);
      }

      .item-photo {
        width: 100%;
        height: 160px;
        overflow: hidden;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s;
        }
      }

      &:hover .item-photo img {
        transform: scale(1.05);
      }

      .item-info {
        padding: 16px;

        .item-name {
          margin: 0 0 8px;
          font-size: 16px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .item-meta {
          display: flex;
          align-items: center;
          font-size: 14px;
          color: #666;

          .item-score {
            color: #ffb800;
            font-weight: 500;
            margin-right: 12px;
          }

          .item-comments {
            color: #666;
          }
        }
      }
    }
  }
}

@media (max-width: 1200px) {
  .search-result-container {
    .skeleton-container .skeleton-item,
    .search-list .search-item {
      flex: 1 1 calc(33.333% - 20px); /* 中等屏幕每行3个 */
    }
  }
}

@media (max-width: 900px) {
  .search-result-container {
    .skeleton-container .skeleton-item,
    .search-list .search-item {
      flex: 1 1 calc(50% - 20px); /* 小屏幕每行2个 */
    }
  }
}

@media (max-width: 600px) {
  .search-result-container {
    padding: 10px;

    .skeleton-container,
    .search-list {
      gap: 15px;

      .skeleton-item,
      .search-item {
        flex: 1 1 100%; /* 手机屏幕每行1个 */
        min-width: auto;
        max-width: 100%;
      }
    }

    .pagination {
      gap: 4px;

      .pagination-button {
        min-width: 30px;
        height: 30px;
        padding: 0 8px;
        font-size: 14px;
      }
    }
  }
}
</style>
