/**
 * 获取库存缺货未申领耗材列表（不分页）的适配器函数
 * 用于处理API响应数据，统一数据格式
 */

/**
 * 获取库存缺货未申领耗材列表（不分页）
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchInventoryConsumables(response: any) {
  console.log('适配器收到的原始响应数据:', response);
  
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  console.log('提取的actualData:', actualData);
      
  if (!actualData) {
    console.log('没有获取到有效数据，返回空数组');
    return { items: [] };
  }

  // 修复：如果actualData直接是数组，则使用它作为items
  let items;
  if (Array.isArray(actualData)) {
    items = actualData;
  } else {
    items = actualData.items;
  }
  
  console.log('从actualData中提取的items:', items);
  
  if (!items || !Array.isArray(items)) {
    console.log('items不存在或不是数组，返回空数组');
    return { items: [] };
  }
  
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.code?.toString() || String(index), // 使用code作为key
      ...item,
    };
  });
  
  console.log('适配器处理后的数据:', { items: processedItems });
  return { items: processedItems };
}

