<script setup lang="ts">
import type { searchRecommendType } from '@/api/search/type'
import { searchRecommend } from '@/api/search'
import { debounce } from 'lodash-es'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const keyword = ref('')
const isFocused = ref(false)
const searchResults = ref<searchRecommendType[]>([])
const isLoading = ref(false)
let blurTimer: number | null = null

// 从本地存储获取历史记录
const searchHistory = ref<string[]>([])

onMounted(() => {
  const history = localStorage.getItem('searchHistory')
  if (history) {
    searchHistory.value = JSON.parse(history)
  }
})

// 保存历史记录到本地存储
function saveHistory() {
  if (!keyword.value.trim())
    return

  // 避免重复
  if (!searchHistory.value.includes(keyword.value)) {
    searchHistory.value.unshift(keyword.value)
    // 限制历史记录数量
    if (searchHistory.value.length > 10) {
      searchHistory.value = searchHistory.value.slice(0, 10)
    }
    localStorage.setItem('searchHistory', JSON.stringify(searchHistory.value))
  }
}

// 清除历史记录
function clearHistory() {
  searchHistory.value = []
  localStorage.removeItem('searchHistory')
}

// 模拟后端请求
const fetchSearchResults = debounce(async (query: string) => {
  if (!query.trim()) {
    searchResults.value = []
    return
  }

  isLoading.value = true
  try {
    // 模拟API响应
    const res = await searchRecommend(keyword.value)
    searchResults.value = res.data
  }
  catch (error) {
    console.error('搜索失败:', error)
    searchResults.value = []
  }
  finally {
    isLoading.value = false
  }
}, 500)

// 监听输入变化
watch(keyword, (newVal) => {
  fetchSearchResults(newVal)
})

// 跳转到搜索结果页
function navigateToSearch(query: string) {
  keyword.value = query
  saveHistory()
  router.push(`/search/${query}`)
}

// 处理失焦事件
function handleBlur() {
  blurTimer = setTimeout(() => {
    isFocused.value = false
  }, 200)
}

// 处理聚焦事件
function handleFocus() {
  if (blurTimer) {
    clearTimeout(blurTimer)
    blurTimer = null
  }
  isFocused.value = true
}

// 显示下拉框的条件
const showDropdown = computed(() => {
  return isFocused.value
    && (searchHistory.value.length > 0
      || keyword.value.trim()
      || searchResults.value.length > 0)
})

// 显示历史记录的条件
const showHistory = computed(() => {
  return isFocused.value
    && searchHistory.value.length > 0
    && !keyword.value.trim()
})
</script>

<template>
  <div class="search-container">
    <input
      v-model="keyword"
      type="text"
      class="search-input"
      placeholder="输入关键字解锁更多美景"
      @focus="handleFocus"
      @blur="handleBlur"
      @keyup.enter="navigateToSearch(keyword)"
    >
    <button class="search-button" @click="navigateToSearch(keyword)">
      搜索
    </button>
    <div v-if="showDropdown" class="drop-down-card">
      <!-- 历史记录 -->
      <div v-if="showHistory" class="search-history">
        <div class="title">
          历史搜索：
        </div>
        <div class="search-list">
          <li
            v-for="(item, index) in searchHistory"
            :key="index"
            @click="navigateToSearch(item)"
            @mousedown.prevent
          >
            {{ item }}
          </li>
        </div>
        <div class="clean" @click="clearHistory">
          清除历史搜索记录
        </div>
      </div>

      <!-- 搜索结果 -->
      <div v-if="keyword.trim()" class="immediate-feedback">
        <div v-if="isLoading" class="loading">
          搜索中...
        </div>
        <div
          v-for="(result, index) in searchResults"
          v-else
          :key="index"
          class="feedback-list"
          @click="router.push(`/sight/${result.sight_id}`)"
          @mousedown.prevent
        >
          {{ result.name }}
        </div>
        <div v-if="!isLoading && searchResults.length === 0" class="no-results">
          无搜索结果
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.search-container {
  position: relative;
  margin-top: 2rem;
  margin-left: 5rem;

  .search-input {
    width: 80%;
    height: 2.5rem;
    padding: 0.6rem 1rem;
    font-size: 0.9rem;
    border: 1px solid $primary-color;
    border-right: none;
    background-color: #eee;
    border-radius: 0.5rem 0 0 0.5rem;
    &:hover {
      background-color: #ddd;
    }
    &:focus {
      outline: none;
      background-color: #fff;
    }
  }

  .search-button {
    height: 2.5rem;
    padding: 0 20px;
    font-size: 0.9rem;
    background-color: $primary-color;
    color: #fff;
    border: none;
    border-radius: 0 0.5rem 0.5rem 0;
    cursor: pointer;
  }

  .drop-down-card {
    z-index: 99;
    position: absolute;
    top: 2.3rem;
    left: 0.3rem;
    width: 20rem;
    max-height: 20rem;
    background-color: #fff;
    border-radius: 0.5rem;
    box-shadow:
      0 12px 20px rgba(0, 0, 0, 0.15),
      0 2px 6px rgba(0, 0, 0, 0.1);
    overflow-y: auto;

    .search-history {
      padding: 0.5rem;
      .title {
        font-size: 0.8rem;
        color: #999;
        margin-bottom: 0.25rem;
        cursor: default;
      }
      .clean {
        font-size: 0.8rem;
        color: #999;
        margin-top: 0.25rem;
        cursor: pointer;
        &:hover {
          color: red;
          transition: 0.3s;
        }
      }
      .search-list {
        li {
          padding: 0.25rem 0;
          font-size: 0.9rem;
          cursor: pointer;
          &:hover {
            color: $primary-color;
            background-color: #f5f5f5;
          }
        }
      }
    }

    .immediate-feedback {
      padding: 0.5rem;
      .loading,
      .no-results {
        padding: 0.5rem;
        color: #999;
        font-size: 0.9rem;
        text-align: center;
      }
      .feedback-list {
        padding: 0.5rem;
        font-size: 0.9rem;
        cursor: pointer;
        &:hover {
          color: $primary-color;
          background-color: #f5f5f5;
        }
      }
    }
  }
}
</style>
