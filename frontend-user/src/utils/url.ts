export function getFullUrl(path: string) {
  if (!path)
    return ''
  // 已经是完整URL则直接返回
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  // 添加基础URL前缀
  return `http://localhost:8083${path}`
}
