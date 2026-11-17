// 全局要用的类型放到这里

declare global {
  // uni.uploadFile文件上传参数
  interface IUniUploadFileOptions {
    file?: File
    files?: UniApp.UploadFileOptionFiles[]
    filePath?: string
    name?: string
    formData?: any
  }

}

interface ImportMetaEnv {
  readonly VITE_APP_ENV?: string
  /** 是否把示例中心（src/pages/example）打进产物，'false' 表示排除 */
  readonly VITE_ENABLE_EXAMPLE?: string
  readonly VITE_ENABLE_ERROR_REPORT?: string
  readonly VITE_ERROR_REPORT_URL?: string
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_SENTRY_RELEASE?: string
  readonly VITE_TRACKER_ENABLE?: string
  readonly VITE_TRACKER_URL?: string
  readonly VITE_TRACKER_BATCH_SIZE?: string
  readonly VITE_TRACKER_FLUSH_INTERVAL?: string
}

export {} // 防止模块污染
