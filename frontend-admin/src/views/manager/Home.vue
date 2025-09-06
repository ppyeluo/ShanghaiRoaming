<template>
  <div>
    <div class="card" style="margin-bottom: 5px">您好！{{ data.user?.name }}，欢迎使用本系统！</div>
    <div class="card" style="height: 600px;font-size: 1.3em;">
      通知
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
const data = reactive({
  user: JSON.parse(localStorage.getItem('admin') || '{}'),
})
</script>
<style scoped lang='scss'>

</style>