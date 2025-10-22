import { transformObjectToOption } from './_shared';

export const themeLayoutModeLabels: Record<UnionKey.ThemeLayoutMode, string> = {
  vertical: '左侧菜单模式',
  horizontal: '顶部菜单模式',
  'vertical-mix': '左侧菜单混合模式',
  'horizontal-mix': '顶部菜单混合模式'
};
export const themeLayoutModeOptions = transformObjectToOption(themeLayoutModeLabels);

export const themeScrollModeLabels: Record<UnionKey.ThemeScrollMode, string> = {
  wrapper: '外层滚动',
  content: '主体滚动'
};
export const themeScrollModeOptions = transformObjectToOption(themeScrollModeLabels);

export const themeTabModeLabels: Record<UnionKey.ThemeTabMode, string> = {
  chrome: '谷歌风格',
  button: '按钮风格'
};
export const themeTabModeOptions = transformObjectToOption(themeTabModeLabels);

export const themeHorizontalMenuPositionLabels: Record<UnionKey.ThemeHorizontalMenuPosition, string> = {
  'flex-start': '居左',
  center: '居中',
  'flex-end': '居右'
};
export const themeHorizontalMenuPositionOptions = transformObjectToOption(themeHorizontalMenuPositionLabels);

export const themeAnimateModeLabels: Record<UnionKey.ThemeAnimateMode, string> = {
  'zoom-fade': '渐变',
  'zoom-out': '闪现',
  'fade-slide': '滑动',
  fade: '消退',
  'fade-bottom': '底部消退',
  'fade-scale': '缩放消退'
};
export const themeAnimateModeOptions = transformObjectToOption(themeAnimateModeLabels);

export const NETWORK_PROMPT = {
  overlayChecking: '正在检测服务器连接…',
  retrying: '正在检测服务器，请稍候…',
  retrySuccess: '服务器连接正常，可以继续登录。',
  toastActions: {
    retry: '重试',
    settings: '服务器设置'
  },
  failure: {
    'network-offline': {
      title: '网络不可用',
      description: '设备当前未接入网络，请检查 Wi-Fi 或有线连接后再试。'
    },
    'server-unreachable': {
      title: '服务器不可达',
      description: '无法连接服务器，请确认地址配置或联系运维人员。'
    },
    timeout: {
      title: '连接超时',
      description: '连接服务器超时，请稍后重试或调整服务器地址。'
    },
    unknown: {
      title: '连接异常',
      description: '网络状态异常，请重试或检查服务器配置。'
    }
  },
  guardMessage: {
    browser: '设备当前未接入网络，请检查网络后重试。',
    manual: '服务器未响应，请检查服务器配置或联系运维。',
    'request-timeout': '连接服务器超时，请稍后重试或调整服务器配置。',
    server: '服务器未响应，请检查服务器配置或联系运维。',
    unknown: '当前网络状态异常，请稍后再试。'
  }
};
