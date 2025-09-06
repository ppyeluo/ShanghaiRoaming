export const getFullUrl = (path) => {
    if (!path) return ''
    // 已经是完整URL则直接返回
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path
    }
    // 添加基础URL前缀
    return `${import.meta.env.VITE_API_BASE_URL || window.location.origin}${path}`
  }