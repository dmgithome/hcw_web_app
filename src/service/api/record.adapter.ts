/**
 * 记录管理模块的适配器函数
 * 用于处理API响应数据，统一数据格式
 */

/**
 * 取用记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchOutboundRecordList(response: any) {
    // 处理嵌套的响应结构
    const actualData = response?.data?.data || response?.data || response;
    
    if (!actualData) {
      return { items: [], page: 0, total: 0, pagesize: 10 };
    }
  
    const { items, page, pagesize, total } = actualData;
  
    if (!items || !Array.isArray(items)) {
      return { items: [], page, total: 0, pagesize };
    }
  
    const processedItems = items.map((item, index) => {
      return {
        index: index + 1,
        key: item.id.toString(),
        ...item,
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