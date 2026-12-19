declare module '*.uvue' {
  const component: any
  export default component
}

declare function onLoad(hook: (options?: Record<string, any>) => void): void
declare function onShow(hook: () => void): void
declare function onHide(hook: () => void): void
declare function onUnload(hook: () => void): void
declare function onReady(hook: () => void): void
declare function onBackPress(hook: (options?: Record<string, any>) => boolean | void): void
declare function onLaunch(hook: (options?: Record<string, any>) => void): void
declare function onAppShow(hook: (options?: Record<string, any>) => void): void
declare function onAppHide(hook: () => void): void
declare function onError(hook: (error: any) => void): void
declare function onUnhandledRejection(hook: (event: any) => void): void
declare function onShareAppMessage(hook: (options?: Record<string, any>) => Record<string, any> | void): void
declare function onShareTimeline(hook: () => Record<string, any> | void): void
