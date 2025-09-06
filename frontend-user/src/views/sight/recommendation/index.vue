<script setup lang='ts'>
import type { sightInfo } from '@/api/sight/type'
import { getSimilarRecommendations } from '@/api/sight'
import { getFullUrl } from '@/utils/url'

import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const recommendList = ref<sightInfo[]>([])
async function getData() {
  const res = await getSimilarRecommendations(Array.isArray(route.params.sight_id)
    ? Number(route.params.sight_id[0])
    : Number(route.params.sight_id))
  recommendList.value = res.data
}
onMounted(getData)
</script>

<template>
  <div class="recommend-container">
    <div class="title">
      相关推荐
    </div>
    <div class="recommend-list">
      <div
        v-for="i in recommendList" :key="i.sight_id" class="item"
        @click="router.push(`/sight/${i.sight_id}`)"
      >
        <div class="sight-img">
          <img :src="getFullUrl(i.cover_image)" alt="">
        </div>
        <div class="sight-details">
          <div class="intro">
            <div class="name">
              {{ i.name }}
            </div>
            <div class="rating">
              <div class="score">
                {{ i.comment_score }}分
              </div>
              <div class="comment-count">
                {{ i.comment_count }}条评论
              </div>
            </div>
            <div class="location">
              <div class="distance">
                {{ i.region_name }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.recommend-container {
  .title {
    font-size: 1.4rem;
    font-weight: bold;
    margin: 1rem 0;
  }
  .recommend-list {
    .item {
      display: flex;
      transition: 0.3s;
      border: 0.1rem solid transparent;
      margin-bottom: 0.6rem;
      cursor: pointer;
      .sight-img {
        img {
          width: 9rem;
          height: 6rem;
          border-radius: 0.5rem;
        }
      }
      .sight-details {
        width: 100%;
        padding-left: 0.4rem;

        .intro {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          .name {
            height: 2rem;
            padding-top: 0.3rem;
            font-size: 1.2rem;
            font-weight: 900;
            width: 14rem;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .rating {
            height: 1.5rem;
            display: flex;
            gap: 0.3rem;
            .heat {
              color: red;
            }
            .score {
              font-size: 1rem;
            }
            .reviews {
              font-size: 0.9rem;
              color: #777;
            }
          }

          .location {
            height: 1rem;
            display: flex;
            align-items: flex-end;
            font-size: 0.8rem;
            color: #999;
          }
        }
      }
    }
  }
}
</style>
