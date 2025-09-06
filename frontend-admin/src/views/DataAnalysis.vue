<template>
  <div class="dashboard-container">
    <!-- 标题区 -->
    <div class="header">
      <div class="esc-btn" @click="goBack">ESC</div>
      <h1>魔都漫游数据大屏</h1>
      <div class="time-display">{{ currentTime }}</div>
      <div class="loading" v-if="loading">数据加载中...</div>
    </div>

    <!-- 第一行：核心指标 -->
    <el-row :gutter="20" class="row">
      <el-col :span="6">
        <DataCard title="总景区数" :value="coreMetrics.totalSights" icon="location" color="#409EFF"/>
      </el-col>
      <el-col :span="6">
        <DataCard title="今日访问量" value="9" icon="user" color="#67C23A"/>
      </el-col>
      <el-col :span="6">
        <DataCard title="用户收藏数" :value="coreMetrics.totalFavorites" icon="star" color="#E6A23C"/>
      </el-col>
      <el-col :span="6">
        <DataCard title="平均评分" :value="coreMetrics.avgScore" icon="trophy" color="#F56C6C" :precision="1"/>
      </el-col>
    </el-row>

    <!-- 第二行：地图+柱状图 -->
    <el-row :gutter="20" class="row">
      <el-col :span="12">
        <ChartCard title="景区地理分布">
          <div id="map-chart" style="height: 500px;"></div>
        </ChartCard>
      </el-col>
      <el-col :span="12">
        <ChartCard title="热门景区TOP10">
          <div id="bar-chart" style="height: 500px;"></div>
        </ChartCard>
      </el-col>
    </el-row>

    <!-- 第三行：三个图表 -->
    <el-row :gutter="20" class="row">
      <el-col :span="8">
        <ChartCard title="景区评分分布">
          <div id="pie-chart" style="height: 350px;"></div>
        </ChartCard>
      </el-col>
      <el-col :span="8">
        <ChartCard title="景区类型分布">
          <div id="type-chart" style="height: 350px;"></div>
        </ChartCard>
      </el-col>
      <el-col :span="8">
        <ChartCard title="用户收藏TOP10">
          <div id="favorite-chart" style="height: 350px;"></div>
        </ChartCard>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import shanghaiJson from '@/assets/maps/shanghai.json'
import DataCard from '@/components/DataCard.vue'
import ChartCard from '@/components/ChartCard.vue'
import request from "@/utils/request.js";
import { useRouter } from 'vue-router'

const router = useRouter()
// 统一返回方法
const goBack = () => {
  router.go(-1)
}
// 监听ESC按键
const handleEscKey = (event) => {
  goBack()
}

// 添加全局键盘事件监听
onMounted(() => {
  window.addEventListener('keyup', handleKeyUp)
})

// 移除事件监听
onBeforeUnmount(() => {
  window.removeEventListener('keyup', handleKeyUp)
})

// 键盘事件处理
const handleKeyUp = (event) => {
  if (event.key === 'Escape') {
    goBack()
  }
}
// 注册上海地图
echarts.registerMap('上海', shanghaiJson)

// 响应式数据
const currentTime = ref('')
const zoomLevel = ref(1)
const loading = ref(true)

// 核心指标数据
const coreMetrics = ref({
  totalSights: 0,
  todayVisits: 0,
  totalFavorites: 0,
  avgScore: 0
})

// 图表实例
const mapChart = ref(null)
const barChart = ref(null)
const pieChart = ref(null)
const typeChart = ref(null)
const favoriteChart = ref(null)

// API请求方法
const fetchData = async url => {
  try {
    const res = await request.get(`/api/manage/dataAnalysis${url}`)
    const data = res.data
    return res.code === 200 ? data : null
  } catch (error) {
    console.error(`请求${url}失败:`, error)
    return null
  }
}

// 更新时间
const updateTime = () => {
  const now = new Date()
  currentTime.value = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
  setTimeout(updateTime, 1000)
}

// 地理聚类算法（基于网格的简化版）
const clusterPoints = (points, gridSize) => {
  const grid = new Map()
  
  points.forEach(point => {
    const gridX = Math.floor(point.value[0] / gridSize)
    const gridY = Math.floor(point.value[1] / gridSize)
    const gridKey = `${gridX},${gridY}`
    
    if (!grid.has(gridKey)) {
      grid.set(gridKey, {
        cluster: true,
        points: [],
        value: [...point.value],
        name: `聚类区域${grid.size + 1}`
      })
    }
    
    const cluster = grid.get(gridKey)
    cluster.points.push(point)
    // 更新聚类中心位置
    cluster.value[0] = (cluster.value[0] * (cluster.points.length - 1) + point.value[0]) / cluster.points.length
    cluster.value[1] = (cluster.value[1] * (cluster.points.length - 1) + point.value[1]) / cluster.points.length
    cluster.value[2] = (cluster.value[2] * (cluster.points.length - 1) + point.value[2]) / cluster.points.length
  })
  
  // 过滤单个点的聚类
  const result = []
  grid.forEach(cluster => {
    result.push(cluster.points.length > 1 ? cluster : cluster.points[0])
  })
  
  return result
}

// 初始化地图图表（带返回功能）
const initMapChart = async () => {
mapChart.value = echarts.init(document.getElementById('map-chart'))

// 状态管理
const state = {
  currentData: null,
  historyStack: []
}

// 创建返回按钮
const createBackButton = () => {
  const backBtn = document.createElement('div')
  backBtn.className = 'map-back-btn'
  backBtn.innerHTML = '← 返回上级'
  backBtn.style.display = 'none'
  backBtn.onclick = (e) => {
    e.stopPropagation()
    if (state.historyStack.length > 0) {
      const prevState = state.historyStack.pop()
      state.currentData = prevState.data
      renderMap(prevState.clusteredData, prevState.center, prevState.zoom)
      backBtn.style.display = state.historyStack.length > 0 ? 'block' : 'none'
    }
  }
  // 将按钮添加到图表容器中
  const chartContainer = document.getElementById('map-chart')
  chartContainer.style.position = 'relative' // 确保容器是相对定位
  chartContainer.appendChild(backBtn)
  return backBtn
}

const backBtn = createBackButton()

// 渲染地图
const renderMap = (data, center = [121.47, 31.23], zoom = 1) => {
  zoomLevel.value = zoom
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: function(params) {
        if (params.data.cluster) {
          return `聚类区域: ${params.data.points.length}个景点`
        } else {
          return `景点: ${params.data.name}<br/>热度: ${params.data.value[2]}`
        }
      },
      position: function(point, params, dom, rect, size) {
        // 确保tooltip不会超出视图
        const x = point[0]
        const y = point[1]
        const viewWidth = size.viewSize[0]
        const viewHeight = size.viewSize[1]
        const domWidth = dom ? dom.offsetWidth : 120
        const domHeight = dom ? dom.offsetHeight : 60
        
        let posX = x
        let posY = y
        
        if (x + domWidth > viewWidth) {
          posX = x - domWidth
        }
        if (y + domHeight > viewHeight) {
          posY = y - domHeight
        }
        
        return [posX, posY]
      }
    },
    geo: {
      map: '上海',
      roam: true,
      center: center,
      zoom: zoom,
      itemStyle: {
        areaColor: '#e6f7ff',
        borderColor: '#91d5ff',
        borderWidth: 1
      },
      emphasis: {
        itemStyle: {
          areaColor: '#a7d8ff'
        }
      }
    },
    series: [{
      type: 'scatter',
      coordinateSystem: 'geo',
      data: data,
      symbolSize: function(data) {
        const base = zoom < 10 ? 10 : zoom < 15 ? 6 : 4
        return data.cluster 
          ? Math.min(40, base + Math.sqrt(data.points.length))
          : base
      },
      itemStyle: {
        color: '#1890ff'
      },
      emphasis: {
        itemStyle: {
          color: '#f5222d'
        }
      },
      label: {
        show: false
      }
    }]
  }
  
  mapChart.value.setOption(option, true)
}

// 加载初始数据
const loadInitialData = async () => {
  const mapData = await fetchData('/mapData')
  if (mapData) {
    state.currentData = mapData
    renderMap(clusterPoints(mapData, 0.02))
  }
}

// 点击事件处理
mapChart.value.on('click', { seriesIndex: 0 }, params => {
  if (params.data.cluster) {
    // 保存当前状态
    state.historyStack.push({
      data: state.currentData,
      clusteredData: clusterPoints(state.currentData, 0.02),
      center: mapChart.value.getOption().geo[0].center,
      zoom: mapChart.value.getOption().geo[0].zoom
    })
    
    // 更新数据
    state.currentData = params.data.points
    renderMap(clusterPoints(params.data.points, 0.005), params.data.value.slice(0, 2), 12)
    
    // 显示返回按钮
    backBtn.style.display = 'block'
  }
})

// 初始化
await loadInitialData()

// 窗口resize时重新定位按钮
window.addEventListener('resize', () => {
  if (backBtn) backBtn.style.right = '10px'
})
}


// 初始化柱状图
const initBarChart = async () => {
  barChart.value = echarts.init(document.getElementById('bar-chart'))
  
  const top10Data = await fetchData('/top10')
  if (!top10Data) return

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: params => {
        const data = params[0].data
        return `
          <div style="font-weight:bold">${data.name}</div>
          <div>热度: ${data.heat}</div>
          <div>评分: ${data.comment_score}</div>
          <div>收藏量: ${data.favorite_count}</div>
        `
      }
    },
    legend: {
      selectedMode: false, // 设置为false使图例不可点击
      textStyle: {
        color: '#e0f8ff'
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'value',
      name: '热度指数',
      nameTextStyle: {
        color: '#a0d8ff',
        fontSize: 12,
        padding: [10, 0, 0, 0]
      },
      axisLine: {
        lineStyle: {
          color: '#00a3cc'
        }
      },
      axisLabel: {
        color: '#e0f8ff',
        fontSize: 12
      },
      splitLine: {
        lineStyle: {
          color: 'rgba(0, 163, 204, 0.3)',
          type: 'dashed'
        }
      }
    },
    yAxis: {
      type: 'category',
      data: top10Data.map(item => item.name),
      axisLine: {
        lineStyle: {
          color: '#00a3cc'
        }
      },
      axisLabel: {
        color: '#e0f8ff',
        fontSize: 12
      },
      splitLine: {
        show: false
      }
    },
    series: [{
      name: '热度指数',
      type: 'bar',
      data: top10Data.map(item => ({
        value: item.heat,
        name: item.name,
        heat: item.heat,
        comment_score: item.comment_score,
        favorite_count: item.favorite_count
      })),
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#005f73' },
          { offset: 0.5, color: '#0a9396' },
          { offset: 1, color: '#00e6ff' }
        ])
      },
      label: {
        show: true,
        position: 'right',
        color: '#ffffff',
        formatter: '{@score}'
      }
    }]
  }
  barChart.value.setOption(option)
}
// 初始化饼图
const initPieChart = async () => {
  pieChart.value = echarts.init(document.getElementById('pie-chart'))
  
  const scoreData = await fetchData('/scoreDistribution')
  if (!scoreData) return

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      right: 10,
      top: 'center',
      textStyle: {
        color: '#00e6ff', // 霓虹蓝绿色
        fontSize: 12,
        fontWeight: 'bold'
      }
    },
    series: [{
      name: '评分分布',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 5,
        borderColor: '#fff',
        borderWidth: 1
      },
      label: {
        show: false
      },
      emphasis: {
        label: {
          show: true,
          fontSize: '14',
          fontWeight: 'bold'
        }
      },
      data: scoreData.map(item => ({
        value: item.count,
        name: item.level
      }))
    }]
  }
  pieChart.value.setOption(option)
}

// 初始化类型分布图表
const initTypeChart = async () => {
  typeChart.value = echarts.init(document.getElementById('type-chart'))
  
  const typeData = await fetchData('/typeDistribution')
  if (!typeData) return

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      type: 'scroll',
      orient: 'horizontal',
      bottom: 0,
      padding: [5, 30],
      pageButtonItemGap: 10,
      pageButtonGap: 15,
      pageButtonPosition: 'end',
      pageIconColor: '#666',
      pageIconInactiveColor: '#bbb',
      pageIconSize: 12,
      pageTextStyle: {
        color: '#333'
      },
      textStyle: {
        width: 80,
        color: '#00e6ff', // 霓虹蓝绿色
        overflow: 'truncate',
        ellipsis: '...'
      },
      data: typeData.map(item => item.type)
    },
    series: [{
      name: '景区类型分布',
      type: 'pie',
      radius: '65%',
      center: ['50%', '45%'],
      label: {
        show: false
      },
      emphasis: {
        label: {
          show: true,
          fontSize: '14',
          fontWeight: 'bold'
        }
      },
      labelLine: {
        show: false
      },
      data: typeData.map(item => ({
        value: item.count,
        name: item.type
      }))
    }]
  }

  const adjustLegend = () => {
    const width = typeChart.value.getWidth()
    option.legend.pageButtonItemGap = width < 600 ? 5 : 10
    option.legend.textStyle.width = width < 400 ? 60 : 80
    typeChart.value.setOption(option)
  }

  window.addEventListener('resize', adjustLegend)
  adjustLegend()

  typeChart.value.setOption(option)
}

// 初始化收藏排行图表
const initFavoriteChart = async () => {
  favoriteChart.value = echarts.init(document.getElementById('favorite-chart'));
  
  const favoriteData = await fetchData('/favoriteTop10');
  if (!favoriteData) return;

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: params => {
        const data = params[0].data;
        return `
          <div style="font-weight:bold;color:#00e6ff">${data.name}</div>
          <div style="color:#e0f8ff">收藏量: ${data.value}次</div>
        `;
      },
      backgroundColor: 'rgba(10, 25, 40, 0.95)',
      borderColor: '#00a3cc',
      textStyle: {
        color: '#e0f8ff'
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'value',
      name: '收藏量',
      nameTextStyle: {
        color: '#a0d8ff',
        fontSize: 12,
        padding: [10, 0, 0, 0]
      },
      axisLine: {
        lineStyle: {
          color: '#00a3cc'
        }
      },
      axisLabel: {
        color: '#e0f8ff',
        fontSize: 12
      },
      splitLine: {
        lineStyle: {
          color: 'rgba(0, 163, 204, 0.3)',
          type: 'dashed'
        }
      }
    },
    yAxis: {
      type: 'category',
      data: favoriteData.map(item => item.name),
      axisLine: {
        lineStyle: {
          color: '#00a3cc'
        }
      },
      axisLabel: {
        color: '#e0f8ff',
        fontSize: 12
      },
      splitLine: {
        show: false
      }
    },
    series: [{
      name: '收藏量',
      type: 'bar',
      data: favoriteData.map(item => ({
        value: item.favorite_count,
        name: item.name
      })),
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#ff9a9e' },
          { offset: 0.5, color: '#fad0c4' },
          { offset: 1, color: '#fbc2eb' }
        ])
      },
      label: {
        show: true,
        position: 'right',
        formatter: '{@value}',
        color: '#e0f8ff'
      }
    }]
  };
  
  favoriteChart.value.setOption(option);
};

// 获取核心指标数据
const fetchCoreMetrics = async () => {
  const metrics = await fetchData('/coreMetrics')
  if (metrics) {
    coreMetrics.value = {
      totalSights: metrics.totalSights,
      todayVisits: metrics.todayVisits,
      totalFavorites: metrics.totalFavorites,
      avgScore: metrics.avgScore
    }
  }
}

// 处理窗口大小变化
const handleResize = () => {
  const charts = [mapChart.value, barChart.value, pieChart.value, typeChart.value, favoriteChart.value]
  charts.forEach(chart => chart && chart.resize())
}

// 初始化所有图表和数据
const initDashboard = async () => {
  try {
    loading.value = true
    await fetchCoreMetrics()
    
    // 并行初始化所有图表
    await Promise.all([
      initMapChart(),
      initBarChart(),
      initPieChart(),
      initTypeChart(),
      initFavoriteChart()
    ])
    
  } catch (error) {
    console.error('初始化仪表盘失败:', error)
  } finally {
    loading.value = false
  }
}

// 生命周期钩子
onMounted(() => {
  updateTime()
  initDashboard()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  const charts = [mapChart.value, barChart.value, pieChart.value, typeChart.value, favoriteChart.value]
  charts.forEach(chart => chart && chart.dispose())
})
</script>

<style lang="scss" scoped>
/* 基础样式重置确保优先级 */


.dashboard-container {
  background-color: #0a0a1a;
  min-height: 100vh;
  padding: 0 20px;
  color: #e0f8ff; /* 主文字颜色 */
  font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  
  /* 强制所有文本颜色继承 */
  --text-color: #e0f8ff;
  --highlight-color: #00e6ff;
  --danger-color: #ff0033;

  .header {
    position: relative;
    width: 100%;
    height: 60px;
    border-bottom: 1px solid var(--highlight-color);
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    
    .esc-btn {
      padding: 8px 16px;
      background-color: var(--danger-color);
      color: white !important; /* 强制白色 */
      border-radius: 4px;
      cursor: pointer;
      font-weight: bold;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 1px;
      box-shadow: 0 0 5px var(--danger-color);
      transition: all 0.3s;
      
      &:hover {
        background-color: #cc0029;
      }
    }
    
    h1 {
      color: var(--highlight-color) !important; /* 强制颜色 */
      font-size: 28px;
      margin: 0;
      font-weight: 600;
      letter-spacing: 1px;
      text-shadow: 0 0 5px rgba(0, 230, 255, 0.3);
    }
    
    .time-display {
      color: var(--highlight-color) !important;
      font-size: 16px;
      font-family: 'Courier New', monospace;
      font-weight: bold;
      letter-spacing: 1px;
      padding: 4px 8px;
      background: rgba(0, 30, 45, 0.7);
      border-radius: 4px;
    }
    
    .loading {
      color: var(--highlight-color) !important;
      background: rgba(0, 255, 204, 0.1);
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 14px;
      border: 1px solid var(--highlight-color);
      font-weight: 500;
    }
  }
  
  /* 提高卡片内文字对比度 */
  :deep(.el-card) {
    --card-text-color: #e0f8ff;
    --card-title-color: #00e6ff;
    
    color: var(--card-text-color);
    background-color: rgba(16, 22, 36, 0.9);
    border: 1px solid #00a3cc;
    
    .el-card__header {
      color: var(--card-title-color) !important;
      background-color: rgba(0, 30, 45, 0.7);
      border-bottom-color: #00a3cc;
      font-weight: 600;
    }
    
    .el-card__body {
      color: var(--card-text-color) !important;
    }
  }

  /* 数据卡片特殊样式 */
  :deep(.data-card) {
    .card-icon {
      color: var(--highlight-color) !important;
    }
    
    .card-title {
      color: var(--highlight-color) !important;
      font-weight: 500;
      font-size: 14px !important;
    }
    
    .card-value {
      color: white !important;
      font-size: 28px !important;
      font-weight: 600;
    }
  }
}

/* 提高图表文字可读性 */
:deep(.echarts) {
  /* 坐标轴文字 */
  .echarts-axis text {
    fill: #a0d8ff !important;
    font-size: 12px !important;
  }
  
  /* 图例文字 */
  .echarts-legend text {
    fill: #e0f8ff !important;
    font-size: 12px !important;
  }
  
  /* 提示框 */
  .echarts-tooltip {
    background-color: rgba(10, 25, 40, 0.95) !important;
    border: 1px solid #00a3cc !important;
    
    * {
      color: #e0f8ff !important;
    }
  }
}

/* 响应式调整 */
@media (max-width: 768px) {
  .dashboard-container {
    .header {
      h1 {
        font-size: 22px;
      }
      
      .time-display {
        font-size: 14px;
      }
    }
  }
}
</style>