/**
 * 记录管理模块的适配器函数
 * 用于处理API响应数据，统一数据格式
 */

/**
 * 取用记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchOutboundRecordList(response: { 
  data: {
    items: Array<any>;
    page: number;
    pagesize: number;
    total: number;
  }
}) {
  if (!response || !response.data) {
    // 如果响应为空，返回空数据
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }

  // 解构响应数据
  const { items, page, pagesize, total } = response.data;

  if (!items || !Array.isArray(items)) {
    // 如果数据为空或不是数组，返回空数据
    return { items: [], page, total: 0, pagesize };
  }

  // 处理每条记录，添加索引和key
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1, // 索引从1开始
      key: item.id.toString(), // 使用id作为key
      ...item, // 保留原有属性
    };
  });

  return { items: processedItems, page, total, pagesize };
}

/**
 * 取用记录详情适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchOutboundRecordDetail(response: {
  data: Array<any> | null;
  message: string;
  status: number;
}) {
  if (!response || !response.data) {
    // 如果响应为空，返回空数据
    return { items: [], total: 0 };
  }

  const data = response.data;

  if (!Array.isArray(data)) {
    // 如果数据不是数组，返回空数据
    return { items: [], total: 0 };
  }

  // 处理每条记录，添加索引和key
  const processedItems = data.map((item, index) => {
    return {
      index: index + 1, // 索引从1开始
      key: item.id.toString(), // 使用id作为key
      ...item, // 保留原有属性
    };
  });

  return { items: processedItems, total: processedItems.length };
}