import type { INotyfNotificationOptions, INotyfOptions, NotyfNotification } from 'notyf'
import type { App } from 'vue'
import { Notyf } from 'notyf'
import 'notyf/notyf.min.css'

// 定义自定义类型
export interface CustomNotyfOptions extends Partial<INotyfOptions> {
  types?: Array<Partial<INotyfNotificationOptions> & {
    type: string
    background?: string
    className?: string
    icon?: boolean | {
      className: string
      tagName: string
      text: string
      color: string
    }
  }>
}

export interface NotyfPluginOptions {
  options?: Partial<INotyfOptions>
  success?: (message: string) => NotyfNotification
  error?: (message: string) => NotyfNotification
  warning?: (message: string) => NotyfNotification
  info?: (message: string) => NotyfNotification
}
export default {
  install: (app: App, pluginOptions: NotyfPluginOptions = {}) => {
    const defaultOptions: CustomNotyfOptions = {
      duration: 3000,
      position: {
        x: 'right',
        y: 'top',
      },
      types: [
        {
          type: 'success',
          background: '#4CAF50',
          icon: false,
        },
        {
          type: 'error',
          background: '#F44336',
          icon: false,
        },
        {
          type: 'warning',
          background: '#FF9800',
          icon: false,
        },
        {
          type: 'info',
          background: '#2196F3',
          icon: false,
        },
      ],
    }

    // 合并选项时确保类型兼容
    const options = {
      ...defaultOptions,
      ...pluginOptions.options,
      types: [
        ...(defaultOptions.types || []),
        ...(pluginOptions.options?.types || []),
      ] as unknown as INotyfNotificationOptions[], // 类型断言
    }

    const notyf = new Notyf(options as INotyfOptions)

    // 添加到全局属性
    app.config.globalProperties.$notyf = notyf

    // 提供组合式API支持
    app.provide('notyf', notyf)

    // 添加快捷方法
    const notify = {
      success: (message: string): NotyfNotification => notyf.success(message),
      error: (message: string): NotyfNotification => notyf.error(message),
      warning: (message: string): NotyfNotification => notyf.open({
        type: 'warning',
        message,
      }),
      info: (message: string): NotyfNotification => notyf.open({
        type: 'info',
        message,
      }),
    }

    app.provide('notify', notify)

    // 合并传入的自定义方法
    if (pluginOptions.success) {
      notify.success = pluginOptions.success
    }
    if (pluginOptions.error) {
      notify.error = pluginOptions.error
    }
    if (pluginOptions.warning) {
      notify.warning = pluginOptions.warning
    }
    if (pluginOptions.info) {
      notify.info = pluginOptions.info
    }
  },
}
