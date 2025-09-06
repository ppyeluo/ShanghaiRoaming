<script setup lang='ts'>
import { getCollaborativeFilteringRecommendations } from '@/api/sight/index'
import { useUserStore } from '@/stores/user'
import { getFullUrl } from '@/utils/url'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const userStore = useUserStore()
interface RecommendationSight {
  sight_id: number
  name: string
  cover_image: string
  address: string
  comment_score?: number
  recommendationScore?: number
}

const router = useRouter()
const sightList = ref<RecommendationSight[]>([])
const isLoading = ref(true)
const error = ref<string | null>(null)

// 获取个性化推荐数据
async function fetchRecommendations() {
  try {
    isLoading.value = true
    error.value = null
    const res = await getCollaborativeFilteringRecommendations(userStore.userInfo.user_id)
    sightList.value = res.data
  }
  catch (err) {
    console.error('获取推荐失败:', err)
    error.value = '获取推荐失败，请登录后查看个性化推荐'
    sightList.value = []
  }
  finally {
    isLoading.value = false
  }
}

onMounted(fetchRecommendations)
</script>

<template>
  <div id="personalized" class="personalized-container">
    <div class="title">
      个性化推荐
    </div>

    <div v-if="isLoading" class="loading">
      <div class="loader" />
      正在加载推荐...
    </div>

    <div v-else-if="error" class="error">
      {{ error }}
    </div>

    <div v-else-if="sightList.length > 0" class="list">
      <div
        v-for="i in sightList" :key="i.sight_id" class="item"
        @click="router.push(`/sight/${i.sight_id}`)"
      >
        <div class="photo">
          <img :src="getFullUrl(i.cover_image)" :alt="i.name">
        </div>
        <div class="info">
          <div class="name">
            {{ i.name }}
            <span v-if="i.recommendationScore" class="rating">
              推荐指数{{ i.recommendationScore }}
            </span>
          </div>
          <div class="bottom">
            <div class="address">
              {{ i.address }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.personalized-container {
  padding-bottom: 2rem;
  border-bottom: 1px solid #ddd;

  .title {
    font-weight: 900;
    font-size: 1.5rem;
    margin: 1em 0 1em 0;
    display: flex;
    align-items: center;
    gap: 0.8rem;

    .badge {
      font-size: 0.8rem;
      font-weight: normal;
      background-color: #f0f0f0;
      padding: 0.2rem 0.6rem;
      border-radius: 1rem;
      color: #666;
    }
  }

  .loading {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    color: #666;
    padding: 1rem 0;

    .loader {
      width: 1.2rem;
      height: 1.2rem;
      border: 2px solid #f3f3f3;
      border-top: 2px solid $primary-color;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
  }

  .error {
    color: #e74c3c;
    padding: 1rem 0;
  }

  .empty {
    color: #666;
    padding: 1rem 0;
    text-align: center;
  }

  .list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 20px;
    justify-items: start;

    .item {
      background-color: white;
      border-radius: 0.3rem;
      border: 2px solid transparent;
      cursor: pointer;
      transition: 0.3s;
      overflow: hidden;

      &:hover {
        border: 2px solid rgba($color: $primary-color, $alpha: 0.5);
        transform: translateY(-0.5px);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
      }

      .photo {
        position: relative;
        width: 17rem;
        height: 9rem;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .match-badge {
          position: absolute;
          bottom: 0.5rem;
          left: 0.5rem;
          background-color: rgba(0, 0, 0, 0.7);
          color: white;
          padding: 0.2rem 0.6rem;
          border-radius: 0.2rem;
          font-size: 0.7rem;
        }
      }

      .info {
        padding: 0.7rem;

        .name {
          font-weight: bold;
          display: flex;
          justify-content: space-between;

          .rating {
            color: #ffb400;
            font-weight: normal;
            font-size: 0.8rem;
          }
        }

        .address {
          font-size: 0.8rem;
          margin-top: 0.4rem;
          color: #666;
        }
      }
    }
  }
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
