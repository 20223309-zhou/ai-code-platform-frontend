const pendingAppAttachments = new Map<string, File[]>()

/**
 * 方案阶段已上传到 COS 的图片（生成阶段复用 URL，避免重复上传）。
 * 按 appId 暂存，创建应用后由聊天页取出，随 /chat/gen/code 的 imageUrls 一起传。
 */
const pendingAppImageUrls = new Map<string, string[]>()

export const setPendingAppAttachments = (appId: string, files: File[]) => {
  if (files.length === 0) {
    pendingAppAttachments.delete(appId)
    return
  }

  pendingAppAttachments.set(appId, [...files])
}

export const takePendingAppAttachments = (appId: string) => {
  const files = pendingAppAttachments.get(appId) ?? []
  pendingAppAttachments.delete(appId)
  return files
}

export const clearPendingAppAttachments = (appId: string) => {
  pendingAppAttachments.delete(appId)
}

export const setPendingAppImageUrls = (appId: string, urls: string[]) => {
  if (urls.length === 0) {
    pendingAppImageUrls.delete(appId)
    return
  }
  pendingAppImageUrls.set(appId, [...urls])
}

export const takePendingAppImageUrls = (appId: string) => {
  const urls = pendingAppImageUrls.get(appId) ?? []
  pendingAppImageUrls.delete(appId)
  return urls
}
