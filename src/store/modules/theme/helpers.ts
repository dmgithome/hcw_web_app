import type { GlobalThemeOverrides } from 'naive-ui';
import { cloneDeep } from 'lodash-es';
import { themeSetting } from '@/settings';
import { sessionStg, addColorAlpha, getColorPalette } from '@/utils';

/** 初始化主题配置 */
export function initThemeSettings() {
  const isProd = import.meta.env.PROD;
  // 生产环境才缓存主题配置，本地开发实时调整配置更改配置的json
  const storageSettings = sessionStg.get('themeSettings');

  if (isProd && storageSettings) {
    return storageSettings;
  }

  const themeColor = sessionStg.get('themeColor') || themeSetting.themeColor;
  const info = themeSetting.isCustomizeInfoColor ? themeSetting.otherColor.info : getColorPalette(themeColor, 7);
  const otherColor = { ...themeSetting.otherColor, info };
  const setting = cloneDeep({ ...themeSetting, themeColor, otherColor });
  return setting;
}

type ColorType = 'primary' | 'info' | 'success' | 'warning' | 'error';
type ColorScene = '' | 'Suppl' | 'Hover' | 'Pressed' | 'Active';
type ColorKey = `${ColorType}Color${ColorScene}`;
type ThemeColor = Partial<Record<ColorKey, string>>;

interface ColorAction {
  scene: ColorScene;
  handler: (color: string) => string;
}

/** 获取主题颜色的各种场景对应的颜色 */
function getThemeColors(colors: [ColorType, string][]) {
  const colorActions: ColorAction[] = [
    { scene: '', handler: color => color },
    { scene: 'Suppl', handler: color => color },
    { scene: 'Hover', handler: color => getColorPalette(color, 5) },
    { scene: 'Pressed', handler: color => getColorPalette(color, 7) },
    { scene: 'Active', handler: color => addColorAlpha(color, 0.1) }
  ];

  const themeColor: ThemeColor = {};

  colors.forEach(color => {
    colorActions.forEach(action => {
      const [colorType, colorValue] = color;
      const colorKey: ColorKey = `${colorType}Color${action.scene}`;
      themeColor[colorKey] = action.handler(colorValue);
    });
  });

  return themeColor;
}

/** 获取naive的主题颜色 */
export function getNaiveThemeOverrides(colors: Record<ColorType, string>): GlobalThemeOverrides {
  const { primary, success, warning, error } = colors;

  const info = themeSetting.isCustomizeInfoColor ? colors.info : getColorPalette(primary, 7);

  const themeColors = getThemeColors([
    ['primary', primary],
    ['info', info],
    ['success', success],
    ['warning', warning],
    ['error', error]
  ]);

  const colorLoading = primary;

  return {
    common: {
      ...themeColors,
      fontSize: '16px',
      fontSizeMedium: '16px',
      fontSizeLarge: '18px',
      fontSizeSmall: '14px',
      heightMedium: '42px',
      heightLarge: '48px',
      heightSmall: '36px',
      borderRadius: '6px'
    },
    Button: {
      heightMedium: '42px',
      heightLarge: '50px',
      fontSizeMedium: '16px',
      fontSizeLarge: '18px',
      fontWeight: '500'
    },
    Input: {
      heightMedium: '42px',
      heightLarge: '48px',
      fontSizeMedium: '16px',
      fontSizeLarge: '18px'
    },
    Select: {
      heightMedium: '42px',
      heightLarge: '48px',
      fontSizeMedium: '16px',
      fontSizeLarge: '18px'
    },
    Card: {
      paddingMedium: '20px',
      titleFontSizeMedium: '20px',
      borderRadius: '12px'
    },
    DataTable: {
      fontSizeMedium: '16px',
      thPaddingMedium: '16px',
      tdPaddingMedium: '16px',
      borderRadius: '8px'
    },
    Dialog: {
      titleFontSize: '22px',
      fontSize: '18px',
      padding: '24px',
      borderRadius: '16px',
      actionSpace: '20px'
    },
    Message: {
      fontSize: '18px',
      padding: '16px 20px',
      borderRadius: '8px'
    },
    LoadingBar: {
      colorLoading
    },
    Menu: {
      itemHeight: '50px',
      fontSize: '16px',
      borderRadius: '8px',
      itemColorActive: 'rgba(64, 158, 255, 0.1)',
      itemColorActiveHover: 'rgba(64, 158, 255, 0.15)',
      itemColorHover: 'rgba(255, 255, 255, 0.05)',
      itemIconColorActive: '#409EFF',
      itemIconColorActiveHover: '#409EFF',
      itemTextColorActive: '#409EFF',
      itemTextColorActiveHover: '#409EFF',
      arrowColorActive: '#409EFF',
      arrowColorActiveHover: '#409EFF'
    }
  };
}
