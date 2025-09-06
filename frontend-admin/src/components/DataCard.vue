<template>
  <el-card shadow="hover" class="data-card" :style="{ borderLeft: `4px solid ${color}` }">
    <div class="card-content">
      <div class="left">
        <div class="title">{{ title }}</div>
        <div class="value">{{ formattedValue }}</div>
      </div>
      <div class="right">
        <el-icon :size="40" :color="color">
          <component :is="icon" />
        </el-icon>
      </div>
    </div>
  </el-card>
</template>

<script>
export default {
  props: {
    title: String,
    value: [Number, String],
    icon: String,
    color: {
      type: String,
      default: '#00e6ff'  // 默认改为科技蓝绿色
    },
    precision: {
      type: Number,
      default: 0
    }
  },
  computed: {
    formattedValue() {
      if (this.precision > 0) {
        return parseFloat(this.value).toFixed(this.precision)
      }
      return this.value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }
  }
}
</script>

<style lang="scss" scoped>
.data-card {
  height: 100%;
  background: rgba(16, 22, 36, 0.9) !important;
  border: 1px solid #00a3cc !important;
  border-radius: 6px !important;
  transition: all 0.3s ease;
  
  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 5px 15px rgba(0, 163, 204, 0.3) !important;
  }

  .card-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px;
    height: 100%;
    
    .left {
      flex: 1;
      
      .title {
        font-size: 14px;
        color: #00e6ff !important;  // 霓虹蓝绿色
        margin-bottom: 12px;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        font-weight: 500;
      }
      
      .value {
        font-size: 28px;
        font-weight: 700;
        color: white !important;  // 纯白色确保可读性
        font-family: Arial, sans-serif;
        letter-spacing: 1px;
        text-shadow: 0 0 8px rgba(255, 255, 255, 0.2);
      }
    }
    
    .right {
      padding-left: 20px;
      display: flex;
      align-items: center;
      
      :deep(.el-icon) {
        filter: drop-shadow(0 0 5px v-bind(color));  // 图标发光效果
        transition: all 0.3s ease;
      }
    }
  }
}

/* 响应式调整 */
@media (max-width: 768px) {
  .data-card {
    .card-content {
      padding: 12px;
      
      .left {
        .title {
          font-size: 13px;
          margin-bottom: 8px;
        }
        
        .value {
          font-size: 22px;
        }
      }
      
      .right {
        :deep(.el-icon) {
          font-size: 32px !important;
        }
      }
    }
  }
}
</style>