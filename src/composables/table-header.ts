import { h } from 'vue';
import { NTooltip } from 'naive-ui';

/**
 * 创建统一样式的表格列头
 * @param title 列头文本
 * @param tooltip 工具提示文本（可选）
 * @param type 渐变类型（可选）
 */
export function createTableHeader(
  title: string,
  tooltip?: string,
  type?: 'info' | 'success' | 'warning' | 'error' // 设为可选参数
) {
  const headerContent = h('span', { style: { fontSize: '20px', color: 'black' } }, title);

  if (tooltip) {
    return h(NTooltip, null, {
      trigger: () => headerContent,
      default: () => tooltip
    });
  }
  return headerContent;
}
