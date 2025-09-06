<script setup lang="ts">
import type { sightInfo } from '@/api/sight/type'
import { nextTick, onMounted, ref, watch } from 'vue'

// 声明百度地图全局对象类型
declare global {
  interface Window {
    BMap: any
    BMAP_STATUS_SUCCESS: number
    BMAP_TRANSIT_POLICY_LEAST_TIME: number
    BMAP_DRIVING_POLICY_LEAST_TIME: number
    initBMap: () => void
  }
}

// 组件属性定义
const props = defineProps<{
  sight: sightInfo | null
}>()

// 声明百度地图相关类型
declare const BMap: any

// 响应式变量
const mapRef = ref<HTMLElement | null>(null)
const routePanelRef = ref<HTMLElement | null>(null)
const activeTab = ref<'bus' | 'drive' | 'walk'>('bus')
const startPoint = ref<string>('当前位置')
const endPoint = ref<string>('')
const mapInstance = ref<any>(null)
const routePlanners = ref<Record<string, any>>({})
const isLoading = ref<boolean>(false)

// 监听景点变化
watch(
  () => props.sight,
  (newSight) => {
    if (newSight) {
      endPoint.value = newSight.name || ''
      // 延迟初始化，确保DOM已更新
      nextTick(() => initMap())
    }
  },
  { immediate: true },
)

// 监听活动标签变化，自动搜索路线
watch(activeTab, () => {
  if (mapInstance.value && props.sight?.coordinate) {
    searchRoute()
  }
})

// 加载百度地图API脚本
function loadBMapScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    // 已加载则直接返回
    if (window.BMap) {
      resolve()
      return
    }

    // 避免重复创建脚本标签
    const existingScript = document.querySelector('script[src*="api.map.baidu.com"]')
    if (existingScript) {
      // 等待脚本加载完成
      const checkLoaded = setInterval(() => {
        if (window.BMap) {
          clearInterval(checkLoaded)
          resolve()
        }
      }, 100)
      return
    }

    // 创建脚本标签
    const script = document.createElement('script')
    script.src = `https://api.map.baidu.com/api?v=3.0&ak=1J8jsu1wwXLDxu8eQyQubUIgbQfEi7uW&callback=initBMap`
    script.type = 'text/javascript'
    script.onerror = () => reject(new Error('百度地图加载失败'))
    document.head.appendChild(script)

    // 全局回调函数
    window.initBMap = () => {
      resolve()
    }
  })
}

// 解析坐标
function getCoordinates(coordinate: any): { lng: number, lat: number } {
  if (!coordinate) {
    return { lng: 121.474, lat: 31.23 } // 默认上海
  }

  if (typeof coordinate === 'string') {
    const match = coordinate.match(/POINT\(([^ ]+) ([^ ]+)\)/)
    if (match) {
      return {
        lng: Number.parseFloat(match[1]),
        lat: Number.parseFloat(match[2]),
      }
    }
  }
  else if (coordinate.x && coordinate.y) {
    return { lng: coordinate.x, lat: coordinate.y }
  }

  return { lng: 121.474, lat: 31.23 }
}

// 初始化地图
async function initMap() {
  if (!props.sight?.coordinate || !mapRef.value)
    return

  try {
    isLoading.value = true
    await loadBMapScript()

    // 获取终点坐标
    const { lng, lat } = getCoordinates(props.sight.coordinate)
    const point = new BMap.Point(lng, lat)

    // 初始化地图实例
    const map = new BMap.Map(mapRef.value)
    map.centerAndZoom(point, 15)
    map.enableScrollWheelZoom(true)
    map.addControl(new BMap.NavigationControl()) // 添加缩放控件
    mapInstance.value = map

    // 添加终点标记
    addMarker(point, props.sight.name || '目的地', '#FF4D4F')

    // 初始化路线规划器
    initRoutePlanners(map)

    // 自动搜索路线
    searchRoute()
  }
  catch (error) {
    console.error('地图初始化失败:', error)
  }
  finally {
    isLoading.value = false
  }
}

// 初始化路线规划器
function initRoutePlanners(map: any) {
  // 公交路线规划
  routePlanners.value.bus = new BMap.TransitRoute(map, {
    renderOptions: {
      map,
      panel: routePanelRef.value as HTMLElement,
    },
    policy: window.BMAP_TRANSIT_POLICY_LEAST_TIME,
    onSearchComplete: handleRouteResult,
  })

  // 驾车路线规划
  routePlanners.value.drive = new BMap.DrivingRoute(map, {
    renderOptions: {
      map,
      panel: routePanelRef.value as HTMLElement,
    },
    policy: window.BMAP_DRIVING_POLICY_LEAST_TIME,
    onSearchComplete: handleRouteResult,
  })

  // 步行路线规划
  routePlanners.value.walk = new BMap.WalkingRoute(map, {
    renderOptions: {
      map,
      panel: routePanelRef.value as HTMLElement,
    },
    onSearchComplete: handleRouteResult,
  })
}

// 处理路线规划结果
function handleRouteResult(results: any) {
  const planner = routePlanners.value[activeTab.value]
  if (!planner)
    return

  if (planner.getStatus() !== window.BMAP_STATUS_SUCCESS) {
    if (routePanelRef.value) {
      routePanelRef.value.innerHTML = `
        <div class="route-error">
          <p>无法找到路线，请检查起点和终点是否正确</p>
        </div>
      `
    }
    return
  }

  // 调整地图视野以显示完整路线
  if (results.getPlan(0)) {
    mapInstance.value.setViewport(results.getPlan(0).getPath())
  }
}

// 添加地图标记
function addMarker(point: any, title: string, _color: string = '#1890ff') {
  const marker = new BMap.Marker(point)
  mapInstance.value.addOverlay(marker)

  // 自定义标记颜色
  const icon = new BMap.Icon(
    `https://api.map.baidu.com/img/markers.png`,
    new BMap.Size(23, 25),
    {
      offset: new BMap.Size(10, 25),
      imageOffset: new BMap.Size(0, 0 - 40 * 0),
    },
  )
  marker.setIcon(icon)

  // 添加标签
  marker.setLabel(new BMap.Label(title, {
    offset: new BMap.Size(25, -10),
  }))

  return marker
}

// 地址解析为坐标
function getPointFromAddress(address: string, callback: (point: any) => void) {
  const myGeo = new BMap.Geocoder()
  myGeo.getPoint(address, (point: any) => {
    callback(point)
  })
}

// 搜索路线
async function searchRoute() {
  if (!mapInstance.value || !props.sight?.coordinate || isLoading.value) {
    return
  }

  try {
    isLoading.value = true
    const { lng, lat } = getCoordinates(props.sight.coordinate)
    const destinationPoint = new BMap.Point(lng, lat)

    // 清空地图覆盖物
    mapInstance.value.clearOverlays()
    // 添加终点标记
    addMarker(destinationPoint, props.sight.name || '目的地', '#FF4D4F')

    // 获取起点坐标
    if (startPoint.value === '当前位置') {
      // 使用当前位置作为起点
      const geolocation = new BMap.Geolocation()
      geolocation.getCurrentPosition((position: any) => {
        if (position.point) {
          addMarker(position.point, '起点', '#1890ff')
          routePlanners.value[activeTab.value].search(position.point, destinationPoint)
        }
        else {
          // 定位失败，使用默认起点
          const defaultPoint = new BMap.Point(121.475, 31.23)
          addMarker(defaultPoint, '默认起点', '#1890ff')
          routePlanners.value[activeTab.value].search(defaultPoint, destinationPoint)
        }
        isLoading.value = false
      })
    }
    else {
      // 解析输入的起点地址
      getPointFromAddress(startPoint.value, (point) => {
        if (point) {
          addMarker(point, '起点', '#1890ff')
          routePlanners.value[activeTab.value].search(point, destinationPoint)
        }
        else {
          // eslint-disable-next-line no-alert
          alert('无法解析起点地址，请重新输入')
        }
        isLoading.value = false
      })
    }
  }
  catch (error) {
    console.error('路线搜索失败:', error)
    isLoading.value = false
  }
}

// 组件挂载时初始化
onMounted(() => {
  if (props.sight?.coordinate) {
    initMap()
  }
})
</script>

<template>
  <div class="transportation-container">
    <h3 class="title">
      交通方式
    </h3>

    <!-- 地图容器 -->
    <div class="map-container">
      <div ref="mapRef" class="map" />
      <div v-if="isLoading" class="loading-mask">
        <div class="loading-spinner">
          加载中...
        </div>
      </div>
    </div>

    <!-- 交通方式选择 -->
    <div class="route-tabs">
      <button
        :class="{ active: activeTab === 'bus' }"
        @click="activeTab = 'bus'"
      >
        公交
      </button>
      <button
        :class="{ active: activeTab === 'drive' }"
        @click="activeTab = 'drive'"
      >
        驾车
      </button>
      <button
        :class="{ active: activeTab === 'walk' }"
        @click="activeTab = 'walk'"
      >
        步行
      </button>
    </div>

    <!-- 路线详情面板 -->
    <!-- <div ref="routePanelRef" class="route-panel">
      <div v-if="!isLoading && !routePanelRef.value?.children.length" class="initial-message">
        请选择交通方式查看路线
      </div>
    </div> -->
  </div>
</template>

<style scoped lang="scss">
.transportation-container {
  background-color: white;
  padding: 1rem;
  margin-top: 1rem;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

  .title {
    font-size: 1.4rem;
    font-weight: bold;
    margin-bottom: 1rem;
    color: #333;
  }

  .map-container {
    height: 300px;
    margin-bottom: 1rem;
    border-radius: 4px;
    overflow: hidden;
    border: 1px solid #eee;
    position: relative;

    .map {
      width: 100%;
      height: 100%;
    }

    .loading-mask {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(255, 255, 255, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;

      .loading-spinner {
        color: #1890ff;
        font-size: 14px;
      }
    }
  }

  .route-tabs {
    display: flex;
    margin-bottom: 1rem;
    border-bottom: 1px solid #eee;

    button {
      padding: 0.5rem 1rem;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      cursor: pointer;
      font-size: 0.9rem;
      color: #666;

      &.active {
        color: green;
        border-bottom-color: green;
        font-weight: bold;
      }

      &:hover {
        color: green;
      }
    }
  }

  .route-panel {
    max-height: 300px;
    overflow-y: auto;
    margin-bottom: 1rem;
    padding: 0.5rem;
    border: 1px solid #eee;
    border-radius: 4px;

    .initial-message {
      text-align: center;
      padding: 1rem;
      color: #999;
      font-size: 14px;
    }

    .route-error {
      text-align: center;
      padding: 1rem;
      color: #f5222d;
      font-size: 14px;
    }
  }
}

// 引入百度地图默认样式
:deep(.BMap_cpyCtrl) {
  display: none !important;
}

:deep(.anchorBL) {
  display: none !important;
}

:deep(.BMap_bubble_content) {
  font-size: 12px !important;
}

:deep(.BMap_nav) {
  top: 10px !important;
  right: 10px !important;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
