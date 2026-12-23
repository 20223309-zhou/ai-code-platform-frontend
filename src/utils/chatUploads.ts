export const CHAT_UPLOAD_ACCEPT = 'image/*,.txt,.md,.markdown'

/**
 * 图片附件上限（后端走多模态 URL，不占提示词上下文，故保持 5MB）。
 */
export const CHAT_UPLOAD_IMAGE_MAX_SIZE_MB = 5

/**
 * 文本附件上限（后端会把文本内容整段拼进用户提示词，每轮都发，
 * 5MB 会直接撑爆模型上下文，后端已收紧到 1MB，前端必须保持一致，
 * 否则会出现「前端放行、提交后被后端拒掉」）。
 */
export const CHAT_UPLOAD_TEXT_MAX_SIZE_MB = 1

const MB_BYTES = 1024 * 1024
const TEXT_FILE_EXTENSIONS = ['.txt', '.md', '.markdown']

const isImageFile = (file: File) => file.type.startsWith('image/')

const getFileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`

const isTextLikeFile = (file: File) => {
  const lowerCaseName = file.name.toLowerCase()
  return (
    file.type.includes('text') ||
    TEXT_FILE_EXTENSIONS.some((extension) => lowerCaseName.endsWith(extension))
  )
}

export const isSupportedChatUpload = (file: File) => {
  return isImageFile(file) || isTextLikeFile(file)
}

/** 取某个文件对应的上限（MB），按图片/文本分别返回 */
export const getChatUploadMaxSizeMB = (file: File) =>
  isImageFile(file) ? CHAT_UPLOAD_IMAGE_MAX_SIZE_MB : CHAT_UPLOAD_TEXT_MAX_SIZE_MB

/** 上传提示文案（图片与文本上限不同，统一在这里拼，避免各页面写死） */
export const getChatUploadHint = (prefix = '支持图片和txt、md文档') =>
  `${prefix}，图片不超过 ${CHAT_UPLOAD_IMAGE_MAX_SIZE_MB}MB，文本文件不超过 ${CHAT_UPLOAD_TEXT_MAX_SIZE_MB}MB`

export const collectValidChatUploads = (selectedFiles: Iterable<File>, existingFiles: File[] = []) => {
  const nextFiles = [...existingFiles]
  const seen = new Set(existingFiles.map(getFileKey))
  const errors: string[] = []

  for (const file of selectedFiles) {
    if (!isSupportedChatUpload(file)) {
      errors.push(`不支持的文件类型：${file.name}`)
      continue
    }

    // 图片和文本的上限不同：文本会被拼进提示词，故更严格
    const maxSizeMB = getChatUploadMaxSizeMB(file)
    if (file.size > maxSizeMB * MB_BYTES) {
      const label = isImageFile(file) ? '图片' : '文本文件'
      errors.push(`${label}超过 ${maxSizeMB}MB：${file.name}`)
      continue
    }

    const fileKey = getFileKey(file)
    if (seen.has(fileKey)) {
      continue
    }

    seen.add(fileKey)
    nextFiles.push(file)
  }

  return {
    files: nextFiles,
    errors,
  }
}

export const summarizeUploadedFiles = (files: File[]) => {
  if (files.length === 0) {
    return ''
  }

  const imageCount = files.filter((file) => isImageFile(file)).length
  const textCount = files.length - imageCount
  const parts: string[] = []

  if (imageCount > 0) {
    parts.push(`${imageCount} 张图片`)
  }

  if (textCount > 0) {
    parts.push(`${textCount} 个文本文件`)
  }

  return parts.join('、')
}
