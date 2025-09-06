<script setup lang='ts'>
import type { sightInfo } from '@/api/sight/type'
import { getSightInfo } from '@/api/sight'
import SearchInput from '@/components/search/index.vue'
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Comment from './comment/index.vue'
import Intro from './intro/index.vue'
import Recommendation from './recommendation/index.vue'
import Total from './total/index.vue'
import Traffic from './traffic/index.vue'

const route = useRoute()
const sight = ref<sightInfo>()
onMounted(async () => {
  const res = await getSightInfo(Array.isArray(route.params.sight_id)
    ? Number(route.params.sight_id[0])
    : Number(route.params.sight_id))
  sight.value = res.data
})
// 滚动到 Comment 组件的方法
// 使用 InstanceType<typeof Comment> 获取组件实例类型
const commentRef = ref<InstanceType<typeof Comment> | null>(null)

function scrollToComment() {
  if (commentRef.value?.$el) {
    // 使用 scrollIntoView（平滑滚动到组件顶部）
    commentRef.value.$el.scrollIntoView({ behavior: 'smooth' })
  }
}
</script>

<template>
  <div class="w">
    <SearchInput />
    <div class="sight-container w">
      <Total :sight="sight!" @scroll-to-comment="scrollToComment" />
      <section class="wrap">
        <div class="sight-info">
          <Intro :sight="sight!" />
        </div>
        <div class="recommendation">
          <Recommendation :sight="sight!" />
        </div>
      </section>
      <Traffic :sight="sight!" />
      <section>
        <!-- 添加 ref 以便获取 Comment 组件的 DOM -->
        <Comment ref="commentRef" :sight="sight!" />
      </section>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.sight-container {
  margin-top: 2rem;
  .wrap {
    margin-top: 1rem;
    display: flex;
    background-color: white;
    padding: 1rem;
    .sight-info {
      flex: 1;
    }
    .recommendation {
      width: 24rem;
    }
  }
}
</style>
