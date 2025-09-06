export interface Result<T = any> {
  code: number
  message: string
  data: T
}
export interface tag {
  tag_id: number
  content: string
}
export interface topSight {
  sight_id: number
  name: string
  level: string
  heat: number
  cover_image: string
  address: string
  opentime_simple: string
  tags: tag[]
  comment_count: number
  comment_score: number
  distance: string
  region_name: string
  price_type: number
  price: number
  price_desc: string
}
export interface region {
  region_id: number
  region_name: string
}
export interface classification {
  classification_id: number
  classification_name: string
}
export interface photo {
  photo_id: number
  sight_id: number
  src: string
}
export interface intro {
  sight_id: number
  order_index: number
  text: string
  is_strong: number
}
export interface discount {
  sight_id: number
  people: string
  policy: string
}
// 地址
type Coordinate = string | { x: number, y: number }
export interface sightInfo extends topSight {
  photos: photo[]
  intro: intro[]
  discounts: discount[]
  total_photos: number
  coordinate?: Coordinate
}
export interface photo {
  photo_id: number
  src: string
}
export interface sightPhoto {
  sight_id: number
  name: string
  intro_text: string
  photos: photo[]
}
// 推荐景点类型定义
export interface RecommendationSight {
  sight_id: number
  name: string
  cover_image: string
  region_name: string
  comment_score?: number
  heat?: number
  similarity_score?: number // 推荐算法计算出的相似度分数
}
