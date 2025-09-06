<script setup lang='ts'>
import type { sightInfo } from '@/api/sight/type'
import { defineProps, onMounted } from 'vue'

// 定义 props 类型
const props = defineProps<{
  sight: sightInfo | null
}>()
// onMounted(() => {
//   console.log(props.sight?.discounts)
// })
</script>

<template>
  <div class="intro-container">
    <div class="title">
      介绍
    </div>
    <div class="content">
      <p v-for="i in props.sight?.intro" :key="i.order_index" :class="{ is_strong: i.is_strong }">
        {{ i.text }}
      </p>
    </div>
    <div v-if="props.sight?.opentime_simple" class="opentime-title">
      开放时间
    </div>
    <div v-if="props.sight?.opentime_simple" class="opentime-content">
      {{ props.sight?.opentime_simple }}
    </div>
    <div v-if="props.sight?.discounts.length" class="discounts-title">
      优惠政策
    </div>
    <div v-if="props.sight?.discounts" class="discounts-content">
      <div v-for="(i, index) in props.sight?.discounts" :key="index" class="discount-item">
        {{ i.people }}：{{ i.policy }}
      </div>
    </div>
  </div>
</template>

<style scoped lang='scss'>
.intro-container {
  padding-right: 1rem;
  line-height: 1.5;
  .title,
  .opentime-title,
  .discounts-title {
    font-size: 1.4rem;
    font-weight: bold;
    margin-top: 1rem;
  }
  .content {
    p {
      margin-top: 0.5em;
      margin-bottom: 0.5em;
    }
  }
  .is_strong {
    font-size: 1rem;
    font-weight: 700;
  }
  .opentime-content {
    margin-top: 0.5em;
  }
  .discounts-content {
    .discount-item {
      margin-top: 0.5em;
    }
  }
}
</style>
