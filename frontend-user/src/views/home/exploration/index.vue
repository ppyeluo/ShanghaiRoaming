<script setup lang="ts">
import type { classification, region, topSight } from '@/api/sight/type'
import { getFilterSights, getSightClassifications, getSightRegions } from '@/api/sight'
import Pagination from '@/components/pagination/index.vue'
import { getFullUrl } from '@/utils/url'
import { Expand, Fold } from '@element-plus/icons-vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const sightRegionList = ref<region[]>([])
const sightClassificationList = ref<classification[]>([])
const sightList = ref<topSight[]>([])

// 加载数据
onMounted(async () => {
  const [res_r, res_c] = await Promise.all([
    getSightRegions(),
    getSightClassifications(),
  ])
  sightRegionList.value = res_r.data
  sightClassificationList.value = res_c.data
  await fetchSightData()
})

// 筛选状态
const selectedSort = ref(0)
const selectedClassification = ref(0)
const selectedRegion = ref(0)
const currentPage = ref(1)
const pageSize = ref(16)
const total = ref(0)
const totalPages = ref(0)
const isLoading = ref(false)
// 添加一个ref引用分类探索标题
const explorationTitleRef = ref<HTMLElement | null>(null)

// 折叠状态管理
const filterState = ref({
  category: {
    expanded: false,
    defaultVisible: 10, // 默认显示10个分类
  },
  region: {
    expanded: false,
    defaultVisible: 10, // 默认显示10个区域
  },
})

// 获取景点数据
async function fetchSightData() {
  isLoading.value = true
  try {
    const res = await getFilterSights(
      selectedSort.value,
      selectedClassification.value,
      selectedRegion.value,
      currentPage.value,
      pageSize.value,
    )
    sightList.value = res.data.sights
    total.value = res.data.total
    totalPages.value = res.data.totalPages
  }
  finally {
    isLoading.value = false
  }
}

// 计算可见的分类列表
const visibleCategories = computed(() => {
  const { expanded, defaultVisible } = filterState.value.category
  return expanded
    ? sightClassificationList.value
    : sightClassificationList.value.slice(0, defaultVisible)
})

// 计算可见的区域列表
const visibleRegions = computed(() => {
  const { expanded, defaultVisible } = filterState.value.region
  return expanded
    ? sightRegionList.value
    : sightRegionList.value.slice(0, defaultVisible)
})

// 切换分类折叠状态
function toggleCategory() {
  filterState.value.category.expanded = !filterState.value.category.expanded
}

// 切换区域折叠状态
function toggleRegion() {
  filterState.value.region.expanded = !filterState.value.region.expanded
}

// 选择排序方式
function selectSort(sort: number) {
  selectedSort.value = sort
  currentPage.value = 1
  fetchSightData()
}

// 选择类型
function selectClassification(classification: number) {
  selectedClassification.value = classification
  currentPage.value = 1
  fetchSightData()
}

// 选择位置
function selectRegion(region: number) {
  selectedRegion.value = region
  currentPage.value = 1
  fetchSightData()
}

// 切换页码
function changePage(newPage: number) {
  currentPage.value = newPage
  fetchSightData().then(() => {
    // 数据加载完成后滚动到分类探索位置
    if (explorationTitleRef.value) {
      explorationTitleRef.value.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  })
}

// 获取价格显示文本
function getPrice(sight: topSight) {
  if (sight.price_type === 1)
    return '免费预约'
  if ((sight.price_type === 2 || sight.price_type === 3) && sight.price)
    return `门票￥${sight.price}元起`
  if (sight.price_type === 4)
    return '免费'
  return ''
}

// 重置所有筛选
function resetFilters() {
  selectedSort.value = 0
  selectedClassification.value = 0
  selectedRegion.value = 0
  currentPage.value = 1
  filterState.value = {
    category: {
      expanded: false,
      defaultVisible: 10,
    },
    region: {
      expanded: false,
      defaultVisible: 10,
    },
  }
  fetchSightData()
}
</script>

<template>
  <div class="exploration-container">
    <div ref="explorationTitleRef" class="title">
      分类探索
    </div>

    <!-- 筛选容器 -->
    <div class="filter-container">
      <div class="filter-actions">
        <button class="reset-btn" @click="resetFilters">
          重置筛选
        </button>
      </div>

      <!-- 排序筛选 -->
      <div class="filter-group">
        <div class="filter-label">
          排序方式
        </div>
        <div class="filter-content">
          <button
            class="filter-item"
            :class="{ active: selectedSort === 0 }"
            @click="selectSort(0)"
          >
            综合排序
          </button>
          <button
            class="filter-item"
            :class="{ active: selectedSort === 1 }"
            @click="selectSort(1)"
          >
            好评优先
          </button>
          <button
            class="filter-item"
            :class="{ active: selectedSort === 2 }"
            @click="selectSort(2)"
          >
            热度优先
          </button>
        </div>
      </div>

      <!-- 类型筛选 -->
      <div class="filter-group">
        <div class="filter-label">
          景点类型
        </div>
        <div class="filter-content">
          <transition-group name="fade-slide" tag="div" class="category-items">
            <button
              class="filter-item"
              :class="{ active: selectedClassification === 0 }"
              @click="selectClassification(0)"
            >
              全部类型
            </button>
            <button
              v-for="i in visibleCategories"
              :key="i.classification_id"
              class="filter-item"
              :class="{ active: selectedClassification === i.classification_id }"
              @click="selectClassification(i.classification_id)"
            >
              {{ i.classification_name }}
            </button>
            <button
              v-if="sightClassificationList.length > filterState.category.defaultVisible"
              class="filter-item expand-btn"
              @click="toggleCategory"
            >
              <span>{{ filterState.category.expanded ? '收起' : `展开全部 (${sightClassificationList.length})` }}</span>
              <Expand v-if="!filterState.region.expanded" class="icon" />
              <Fold v-else class="icon" />
            </button>
          </transition-group>
        </div>
      </div>

      <!-- 位置筛选 -->
      <div class="filter-group">
        <div class="filter-label">
          所在位置
        </div>
        <div class="filter-content">
          <div class="region-tags">
            <transition-group name="fade-slide" tag="div" class="region-items">
              <button
                class="filter-item"
                :class="{ active: selectedRegion === 0 }"
                @click="selectRegion(0)"
              >
                全部区域
              </button>
              <button
                v-for="i in visibleRegions"
                :key="i.region_id"
                class="filter-item"
                :class="{ active: selectedRegion === i.region_id }"
                @click="selectRegion(i.region_id)"
              >
                {{ i.region_name }}
              </button>
              <button
                v-if="sightRegionList.length > filterState.region.defaultVisible"
                class="filter-item expand-btn"
                @click="toggleRegion"
              >
                <span>{{ filterState.region.expanded ? '收起' : `展开全部 (${sightRegionList.length})` }}</span>
                <Expand v-if="!filterState.region.expanded" class="icon" />
                <Fold v-else class="icon" />
              </button>
            </transition-group>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-container">
      <div class="loading-spinner" />
      <div class="loading-text">
        加载中...
      </div>
    </div>

    <!-- 景点列表 -->
    <div v-else class="sight-list">
      <div
        v-for="i in sightList"
        :key="i.sight_id"
        class="sight-item"
        @click="router.push(`/sight/${i.sight_id}`)"
      >
        <div class="sight-img-container">
          <img
            :src="getFullUrl(i.cover_image)"
            :alt="i.name"
            class="sight-img"
            loading="lazy"
          >
          <div class="sight-tags">
            <span
              v-for="tag in i.tags.slice(0, 3)"
              :key="tag.tag_id"
              class="tag"
            >
              {{ tag.content }}
            </span>
          </div>
        </div>

        <div class="sight-info">
          <h3 class="sight-name">
            {{ i.name }}
          </h3>

          <div class="sight-meta">
            <div class="rating">
              <span class="score">{{ i.comment_score.toFixed(1) }}分</span>
              <span class="reviews">{{ i.comment_count }}条评价</span>
            </div>
            <div class="location">
              <i class="icon-place" />
              {{ i.region_name }}
            </div>
          </div>

          <div class="sight-footer">
            <div class="heat">
              <i class="icon-fire" />
              热度 {{ i.heat }}
            </div>
            <div class="price">
              {{ getPrice(i) }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!isLoading && sightList.length === 0" class="empty-state">
        <i class="icon-empty" />
        <p>没有找到符合条件的景点</p>
        <button class="reset-btn" @click="resetFilters">
          重置筛选条件
        </button>
      </div>
    </div>
    <Pagination
      v-if="totalPages > 1"
      style="margin-bottom: 1rem;"
      :current-page="currentPage"
      :total-pages="totalPages"
      :is-loading="isLoading"
      @page-change="changePage"
    />
  </div>
</template>

<style scoped lang="scss">
.exploration-container {
  margin-top: 2rem;
  max-width: 1200px;
  margin: 0 auto;

  .title {
    font-weight: 900;
    font-size: 1.5rem;
    margin: 1em 0;
  }

  .filter-container {
    position: relative;
    background: white;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
    padding: 1.5rem;
    margin-bottom: 2rem;

    .reset-btn {
      position: absolute;
      top: 1.5rem;
      right: 2rem;
      display: flex;
      align-items: center;
      padding: 0.5rem 1rem;
      border: none;
      background-color: rgba($color: $primary-color, $alpha: 0.2);
      border-radius: 0.5rem;
      color: $primary-color;
      font-size: 0.9rem;
      cursor: pointer;
      transition: 0.3s;
      &:hover {
        background-color: rgba($color: #bbb, $alpha: 0.2);
      }
    }

    .filter-group {
      margin-bottom: 1.5rem;
      display: flex;
      align-items: baseline;
      &:last-child {
        margin-bottom: 0;
      }

      .filter-label {
        white-space: nowrap;
        font-size: 1rem;
        font-weight: 600;
        color: #333;
        margin-bottom: 0.8rem;
        display: flex;
        align-items: center;
        padding: 0.3rem 1rem;
      }

      .filter-content {
        display: flex;
        flex-wrap: wrap;
        gap: 0.8rem;

        .filter-item {
          padding: 0.3rem 0.8rem;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
          outline: none;
          white-space: nowrap;
          background-color: rgba($color: $purple, $alpha: 0.2);
          color: $purple;
          border-radius: 0.5rem;
          &.expand-btn {
            background-color: rgba($color: $primary-color, $alpha: 0.2);
            color: $primary-color;
            display: flex;
            align-items: center;
            .icon {
              width: 1.3rem;
              height: 1.3rem;
              margin-left: 0.3rem;
            }
          }
          &.active {
            background-color: rgba($color: $purple, $alpha: 1);
            color: white;
            font-weight: 500;
          }

          &:hover:not(.active) {
            background: #e0e0e0;
          }
        }

        .category-items,
        .region-items {
          display: flex;
          flex-wrap: wrap;
          gap: 0.8rem;
          width: 100%;
        }
      }
    }
  }

  /* 折叠动画效果 */
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: all 0.3s ease;
    max-height: 50px;
    opacity: 1;
  }

  .fade-slide-enter-from,
  .fade-slide-leave-to {
    opacity: 0;
    max-height: 0;
    transform: translateY(-10px);
  }

  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 3rem 0;

    .loading-spinner {
      width: 40px;
      height: 40px;
      border: 4px solid rgba($primary-color, 0.2);
      border-radius: 50%;
      border-top-color: $primary-color;
      animation: spin 1s ease-in-out infinite;
      margin-bottom: 1rem;
    }

    .loading-text {
      color: #666;
      font-size: 0.9rem;
    }
  }

  .sight-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;

    .sight-item {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      transition:
        transform 0.3s ease,
        box-shadow 0.3s ease;
      cursor: pointer;

      &:hover {
        transform: translateY(-1px);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
      }

      .sight-img-container {
        position: relative;
        width: 100%;
        height: 180px;
        overflow: hidden;

        .sight-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .sight-tags {
          position: absolute;
          bottom: 10px;
          left: 10px;
          display: flex;
          flex-wrap: wrap;
          gap: 5px;

          .tag {
            background: rgba($color: $purple, $alpha: 0.8);
            color: $primary-color;
            padding: 0.3rem 0.6rem;
            font-size: 0.7rem;
            border-radius: 4px;
            font-weight: 900;
          }
        }
      }

      .sight-info {
        padding: 1rem;

        .sight-name {
          font-size: 1.1rem;
          font-weight: 700;
          color: #333;
          margin-bottom: 0.8rem;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          text-overflow: ellipsis;
          height: 3em;
          line-height: 1.5em;
        }

        .sight-meta {
          display: flex;
          justify-content: space-between;
          margin-bottom: 1rem;

          .rating {
            .score {
              color: #ffb400;
              font-weight: 700;
              font-size: 1rem;
            }

            .reviews {
              color: #888;
              font-size: 0.8rem;
              margin-left: 5px;
            }
          }

          .location {
            color: #666;
            font-size: 0.8rem;
            display: flex;
            align-items: center;
          }
        }

        .sight-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 0.5rem;
          border-top: 1px solid #eee;

          .heat {
            color: #ff6b6b;
            font-size: 0.8rem;
            display: flex;
            align-items: center;
          }

          .price {
            color: $primary-color;
            font-weight: 600;
            font-size: 0.9rem;
          }
        }
      }
    }
  }

  .empty-state {
    text-align: center;
    padding: 3rem 0;

    i {
      font-size: 3rem;
      color: #ccc;
      margin-bottom: 1rem;
      display: inline-block;
    }

    p {
      color: #666;
      margin-bottom: 1.5rem;
    }

    .reset-btn {
      padding: 0.6rem 1.2rem;
      background: $primary-color;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.2s ease;

      &:hover {
        background: rgba($color: $primary-color, $alpha: 0.1);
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
  .exploration-container {
    padding: 0 0.5rem;

    .title {
      font-size: 1.5rem;
    }

    .filter-container {
      padding: 1rem;

      .filter-group {
        .filter-label {
          margin-bottom: 0.6rem;
        }

        .filter-content {
          gap: 0.6rem;

          .filter-item {
            padding: 0.4rem 0.8rem;
            font-size: 0.85rem;
          }
        }
      }
    }

    .sight-list {
      grid-template-columns: 1fr;
    }
  }
}
</style>
