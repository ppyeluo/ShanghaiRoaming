<script setup lang='ts'>
import type { comment } from '@/api/comment/type'
import { getUserComments } from '@/api/comment'
import { getFullUrl } from '@/utils/url'
import { Chicken, Timer } from '@element-plus/icons-vue'
import { onMounted, ref } from 'vue'

import { useRouter } from 'vue-router'

const router = useRouter()
const commentList = ref<comment[]>([])
onMounted(async () => {
  const res = await getUserComments()
  commentList.value = res.data
})
</script>

<template>
  <div class="comment-container">
    <div class="list">
      <div v-for="i in commentList" :key="i.comment_id" class="item" @click="router.push(`/sight/${i.sight_id}`)">
        <div class="sight-name">
          {{ i.sight?.name }}
        </div>
        <div class="text-content">
          <div class="content">
            {{ i.content }}
          </div>
          <div v-if="i.photos && i.photos.length > 0" class="photos">
            <div v-for="p in i.photos" :key="p.photo_id" class="photo">
              <img :src="getFullUrl(p.src)" alt="评论图片" class="photo-img">
            </div>
          </div>
        </div>
        <div class="info">
          <div class="time">
            <Timer class="icon" />
            <div class="word">
              {{ i.time }}
            </div>
          </div>
          <div class="userful">
            <Chicken class="icon" />
            <div class="word">
              {{ i.useful }}人觉得有用
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.comment-container {
  padding: 2rem 0;

  .list {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .item {
    background: white;
    border-radius: 1rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
    padding: 1rem;
    cursor: pointer;
    transition: all 0.3s ease;

    &:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
    }
  }

  .sight-name {
    font-size: 1rem;
    font-weight: 600;
    color: #2c3e50;
    margin-bottom: 12px;
  }

  .text-content {
    margin-bottom: 16px;

    .content {
      color: #555;
      line-height: 1.7;
      margin-bottom: 16px;
      font-size: 15px;
    }
  }

  .photos {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 10px;
    margin-top: 12px;

    .photo {
      position: relative;
      padding-bottom: 100%; /* 正方形比例 */
      border-radius: 6px;
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.2s;

      &:hover {
        transform: scale(1.02);
      }

      .photo-img {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 6px;
      }
    }
  }

  .info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: #888;
    font-size: 14px;
    padding-top: 12px;
    border-top: 1px solid #f0f0f0;

    .time,
    .userful {
      display: flex;
      align-items: center;
      gap: 6px;
      .icon {
        width: 1em;
        height: 1em;
      }
    }
  }
}

/* 响应式调整 */
@media (max-width: 600px) {
  .comment-container {
    padding: 15px;

    .item {
      padding: 18px;
    }

    .photos {
      grid-template-columns: repeat(2, 1fr);
    }
  }
}
</style>
