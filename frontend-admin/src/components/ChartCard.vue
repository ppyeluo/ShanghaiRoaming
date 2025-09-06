<template>
  <el-card shadow="hover" class="chart-card">
    <template #header>
      <div class="card-header">
        <span>{{ title }}</span>
      </div>
    </template>
    <slot></slot>
  </el-card>
</template>

<script>
export default {
  props: {
    title: String
  }
}
</script>

<style lang="scss" scoped>
.chart-card {
  height: 100%;
  background-color: rgba(16, 22, 36, 0.95);
  border: 1px solid #00a3cc;
  
  :deep(.el-card__header) {
    padding: 12px 20px;
    border-bottom: 1px solid #00a3cc;
    background-color: rgba(0, 30, 45, 0.8);
    
    .card-header {
      font-size: 16px;
      font-weight: 600;
      color: #00e6ff;  /* 修改为亮青色 */
      letter-spacing: 0.5px;
      text-shadow: 0 0 5px rgba(0, 230, 255, 0.3);
    }
  }
  
  :deep(.el-card__body) {
    padding: 16px;
    color: #e0f8ff;  /* 设置内容文字颜色 */
  }
}
</style>