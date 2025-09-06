<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps({
  currentPage: {
    type: Number,
    required: true,
    default: 1,
  },
  totalPages: {
    type: Number,
    required: true,
    default: 0,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['page-change'])

// 计算显示的页码（最终修复版）
const visiblePages = computed<(number | string)[]>(() => {
  const pages: (number | string)[] = []
  const current = props.currentPage
  const total = props.totalPages
  const maxVisible = 7 // 最多显示7个元素（包括省略号）

  if (total <= maxVisible) {
    // 全部显示
    for (let i = 1; i <= total; i++) {
      pages.push(i)
    }
    return pages
  }

  // 总是显示第一页
  pages.push(1)

  // 计算左侧显示逻辑
  if (current > 4) {
    pages.push('...')
    // 显示当前页附近的2页
    pages.push(current - 1, current)
  }
  else {
    // 显示前几页
    for (let i = 2; i <= current + 1; i++) {
      if (i < total)
        pages.push(i)
    }
  }

  // 计算右侧显示逻辑
  if (current < total - 3) {
    if (current > 4) {
      // 显示下一页
      pages.push(current + 1)
    }
    // 添加右侧省略号
    if (current < total - 4) {
      pages.push('...')
    }
    // 显示最后两页
    pages.push(total - 1, total)
  }
  else {
    // 显示末尾几页
    for (let i = current + 1; i <= total; i++) {
      pages.push(i)
    }
  }

  // 去重处理并确保顺序正确
  const uniquePages = []
  const seen = new Set()

  for (const page of pages) {
    if (!seen.has(page)) {
      seen.add(page)
      uniquePages.push(page)
    }
  }

  // 确保页码连续（修复69后直接跳到71的问题）
  const finalPages = []
  for (let i = 0; i < uniquePages.length; i++) {
    finalPages.push(uniquePages[i])
    if (i < uniquePages.length - 1) {
      const current = uniquePages[i]
      const next = uniquePages[i + 1]
      if (typeof current === 'number' && typeof next === 'number' && next > current + 1) {
        finalPages.push('...')
      }
    }
  }

  return finalPages
})

// 切换页码
function changePage(newPage: number | string) {
  if (typeof newPage === 'number' && newPage >= 1 && newPage <= props.totalPages) {
    // eslint-disable-next-line vue/custom-event-name-casing
    emit('page-change', newPage)
  }
}
</script>

<template>
  <div v-if="props.totalPages > 1" class="pagination">
    <button
      class="pagination-button"
      :disabled="props.currentPage === 1 || props.isLoading"
      @click="changePage(props.currentPage - 1)"
    >
      上一页
    </button>

    <button
      v-for="page in visiblePages"
      :key="page"
      class="pagination-button"
      :class="{
        active: props.currentPage === page,
        ellipsis: page === '...',
      }"
      :disabled="page === '...' || props.isLoading"
      @click="changePage(page)"
    >
      {{ page }}
    </button>

    <button
      class="pagination-button"
      :disabled="props.currentPage === props.totalPages || props.isLoading"
      @click="changePage(props.currentPage + 1)"
    >
      下一页
    </button>
  </div>
</template>

<style scoped lang="scss">
.pagination {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 30px;

  .pagination-button {
    min-width: 36px;
    height: 36px;
    padding: 0 12px;
    border: 1px solid #d9d9d9;
    background: #fff;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.3s;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;

    &:hover:not(:disabled) {
      border-color: $purple;
      color: $purple;
    }

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    &.active {
      background: $purple;
      border-color: $purple;
      color: #fff;
      font-weight: 500;
    }

    &.ellipsis {
      border: none;
      background: transparent;
      cursor: default;
      min-width: auto;
      padding: 0 6px;
    }
  }
}

@media (max-width: 600px) {
  .pagination {
    gap: 4px;

    .pagination-button {
      min-width: 30px;
      height: 30px;
      padding: 0 8px;
      font-size: 12px;
    }
  }
}
</style>
