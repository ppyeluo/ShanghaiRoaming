<script setup lang='ts'>
import type { topSight } from '@/api/sight/type'
import { getFilterSights } from '@/api/sight'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const sightList = ref<topSight[]>([])
// 根据筛选条件获取景点数据
async function fetchSightData() {
  const res = await getFilterSights(0, 0, 0, 2, 12)
  sightList.value = res.data.sights
}
onMounted(fetchSightData)
</script>

<template>
  <div id="personalized" class="personalized-container">
    <div class="title">
      个性化推荐
    </div>
    <div v-if="sightList.length > 0" class="list">
      <div
        v-for="i in sightList" :key="i.sight_id" class="item"
        @click="router.push(`/sight/${i.sight_id}`)"
      >
        <div class="photo">
          <img :src="i.cover_image" alt="">
        </div>
        <div class="info">
          <div class="name">
            {{ i.name }}
          </div>
          <div class="bottom">
            <div class="address">
              {{ i.region_name }}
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
  }
  .list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 20px;
    justify-items: start; /* 确保内容靠左 */
    .item {
      background-color: white;
      border-radius: 0.3rem;
      border: 2px solid transparent;
      cursor: pointer;
      transition: 0.3s;
      &:hover {
        border: 2px solid rgba($color: $primary-color, $alpha: 0.5);
      }
      .photo {
        width: 17rem;
        height: 9rem;
        img {
          width: 100%;
          height: 100%;
        }
      }
      .info {
        padding: 0.7rem;
        .address {
          font-size: 0.8rem;
          margin-top: 0.4rem;
        }
      }
    }
  }
}
</style>
