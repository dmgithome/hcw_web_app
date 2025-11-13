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
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, page, total, pagesize };
}

/**
 * 取用记录详情适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchOutboundRecordDetail(response: any) {
  // 兼容多层嵌套响应结构
  const actualData = response?.data?.data || response?.data || response;
  if (!actualData) {
    return { items: [], total: 0 };
  }
  // 兼容数据为数组或对象（如后端返回 { list: [], total: 0 }）
  const data = Array.isArray(actualData) ? actualData : actualData.items || actualData.data || [];
  if (!Array.isArray(data)) {
    return { items: [], total: 0 };
  }
  const processedItems = data.map((item, index) => {
    return {
      index: index + 1, // 索引从1开始
      key: item.id?.toString?.() || String(index), // 兼容id不存在的情况
      ...item // 保留原有属性
    };
  });
  return { items: processedItems, total: processedItems.length };
}

/**
 * 归还记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchInboundRecordList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, page, total, pagesize };
}

/**
 * 归还记录详情适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchInboundRecordDetail(response: any) {
  // 兼容多层嵌套响应结构
  const actualData = response?.data?.data || response?.data || response;
  if (!actualData) {
    return { items: [], total: 0 };
  }
  // 兼容数据为数组或对象（如后端返回 { list: [], total: 0 }）
  const data = Array.isArray(actualData) ? actualData : actualData.items || actualData.data || [];
  if (!Array.isArray(data)) {
    return { items: [], total: 0 };
  }
  const processedItems = data.map((item, index) => {
    return {
      index: index + 1, // 索引从1开始
      key: item.id?.toString?.() || String(index), // 兼容id不存在的情况
      ...item // 保留原有属性
    };
  });
  return { items: processedItems, total: processedItems.length };
}

/**
 * 入库/退库记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchInboundOrReturnOrderRecordList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, page, total, pagesize };
}

/**
 * 入库/退库记录详情适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchInboundOrReturnOrderRecordDetail(response: any) {
  // 兼容多层嵌套响应结构
  const actualData = response?.data?.data || response?.data || response;
  if (!actualData) {
    return { items: [], total: 0 };
  }
  // 兼容数据为数组或对象（如后端返回 { list: [], total: 0 }）
  const data = Array.isArray(actualData) ? actualData : actualData.items || actualData.data || [];
  if (!Array.isArray(data)) {
    return { items: [], total: 0 };
  }
  const processedItems = data.map((item, index) => {
    return {
      index: index + 1, // 索引从1开始
      key: item.id?.toString?.() || String(index), // 兼容id不存在的情况
      ...item // 保留原有属性
    };
  });
  return { items: processedItems, total: processedItems.length };
}

/**
 * 申领单记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchApplicationOrderRecordList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, page, total, pagesize };
}

/**
 * 申领单记录详情适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchApplicationOrderRecordDetail(response: any) {
  // 兼容多层嵌套响应结构
  const actualData = response?.data?.data || response?.data || response;
  if (!actualData) {
    return { items: [], total: 0 };
  }
  // 兼容数据为数组或对象（如后端返回 { list: [], total: 0 }）
  const data = Array.isArray(actualData) ? actualData : actualData.items || actualData.data || [];
  if (!Array.isArray(data)) {
    return { items: [], total: 0 };
  }
  const processedItems = data.map((item, index) => {
    return {
      index: index + 1, // 索引从1开始
      key: item.id?.toString?.() || String(index), // 兼容id不存在的情况
      ...item // 保留原有属性
    };
  });
  return { items: processedItems, total: processedItems.length };
}

/**
 * 唯一码追溯列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchSearchByrfidList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [] };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, code, name, spec, manufacturer, brand, unit, rfid, batch } = actualData;
  // 解构赋值，把 actualData 里的 items , name, spec, manufacturer, brand, unit, rfid, batch 字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], code, name, spec, manufacturer, brand, unit, rfid, batch };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, code, name, spec, manufacturer, brand, unit, rfid, batch };
}

/**
 * 越权预警处理记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchovertakeHandleRecordList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, page, total, pagesize };
}

/**
 * 出入台账（stock_movement）列表适配器函数
 * 仅做最小处理：保证 items 为数组，并为每项补充 index/key；保留原始列
 */
export function adapterOfFetchStockMovementList(response: any) {
  // 兼容多种返回：
  // A) { status:200, data:{ page,pagesize,total,items } }
  // B) { status:0, msg:'ok', data:{ code:0, message:'ok', data:{ page,pagesize,total,items } } }
  // C) { data:{ page,pageSize,total,list } } 或 { data:{ records, total } }
  let payload = response?.data ?? response;
  if (payload && payload.data && typeof payload.data === 'object' && 'data' in payload.data) {
    // B) 结构：再剥一层
    payload = payload.data.data;
  } else if (payload && typeof payload === 'object' && 'data' in payload && !('items' in payload)) {
    // A/C) 若当前层不是最终结构，则尝试取其 data
    payload = payload.data;
  }

  const actualData = payload;
  if (!actualData) {
    return { items: [], page: 1, total: 0, pagesize: 50 };
  }

  // 统一分页字段名
  const page = (actualData.page ?? actualData.current ?? 1) as number;
  const pagesize = (actualData.pagesize ?? actualData.pageSize ?? actualData.size ?? 50) as number;
  const total = (actualData.total ?? actualData.totalItems ?? actualData.count ?? 0) as number;

  // 统一列表字段名
  let list = (actualData.items ?? actualData.list ?? actualData.records ?? actualData.rows) as any;
  if (Array.isArray(actualData) && !list) list = actualData; // 直接是数组
  if (!Array.isArray(list)) list = [];

  const processedItems = list.map((item: any, index: number) => ({
    index: index + 1,
    key: item?.id?.toString?.() || String(index),
    ...item
  }));

  return { items: processedItems, page, pagesize, total };
}

/**
 * 盘点异常处理记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchCallInventoryErrorHandleRecordList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, page, total, pagesize };
}

/**
 * 获取取用归还确认记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchTakeOrReturnConfirmRecordList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id?.toString() || String(index), // 添加可选链和备选方案
      ...item
    };
  });
  /*
用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, page, total, pagesize };
}

/**
 * 取用归还确认记录详情适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchTakeOrReturnConfirmRecordDetail(response: any) {
  // 兼容多层嵌套响应结构
  const actualData = response?.data?.data || response?.data || response;
  if (!actualData) {
    return { items: [] };
  }
  // 兼容数据为数组或对象（如后端返回 { list: [], total: 0 }）
  const data = Array.isArray(actualData) ? actualData : actualData.items || actualData.data || [];
  if (!Array.isArray(data)) {
    return { items: [] };
  }
  const processedItems = data.map((item, index) => {
    return {
      index: index + 1, // 索引从1开始
      key: item.id?.toString?.() || String(index), // 兼容id不存在的情况
      ...item // 保留原有属性
    };
  });
  return { items: processedItems };
}

/**
 * 根据时间获取当日所有取用归还操作记录列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchPreviousDateTakeAndReturnList(response: any) {
  // 处理嵌套的响应结构，兼容不同层级的后端响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 有些接口返回的数据可能嵌套在 response.data.data，
  // 有些可能在 response.data，还有的直接在 response。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], page: 0, total: 0, pagesize: 10, id: null, takeNum: null, returnNum: null };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。

  const { items, page, pagesize, total, id, takeNum, returnNum } = actualData;
  // 解构赋值，把 actualData 里的 items、page、pagesize、total、id 字段分别取出来，方便后续使用

  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize, id };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。

  const processedItems = items.map((item, index) => {
    return {
      index: index + 1, // 当前项的序号（从1开始，方便表格展示）
      key: item.code?.toString() || String(index), // 用于前端渲染的唯一标识，这里用 code 转字符串
      ...item // 保留原有的所有字段
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
  - index: 当前项的序号（从1开始，方便表格展示）
  - key: 用于前端渲染的唯一标识，这里用 code 转字符串作为唯一标识
  - ...item: 保留原有的所有字段
  */

  return { items: processedItems, page, total, pagesize, id, takeNum, returnNum };
}
