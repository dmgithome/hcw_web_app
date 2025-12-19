/**
 * 记录管理模块的适配器函数
 * 用于处理API响应数据，统一数据格式
 */

/**
 * 效期预警适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchExpiryWarningList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], expireNum: 0, expiredNum: 0, page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, expireNum, expiredNum, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 expireNum, expiredNum, page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], expireNum, expiredNum, page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id.toString(),
      ...item
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, expireNum, expiredNum, page, total, pagesize };
}

/**
 * 取用未归还预警列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchTimeoutUnreturnedConsumables(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return {
      items: [],
      page: 0,
      total: 0,
      pagesize: 10,
      maxDurationMinutes: 0,
      locationAgg: [],
      userAgg: []
    };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, page, pagesize, total, maxDurationMinutes = 0, locationAgg = [], userAgg = [] } = actualData;
  // 解构赋值，把 actualData 里的 items 、 page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], page, total: 0, pagesize, maxDurationMinutes, locationAgg, userAgg };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.id.toString(),
      ...item
    };
  });
  /*
  用 map 遍历每一条数据，给每条数据加上两个字段：
  - index : 当前项的序号（从1开始，方便表格展示）
  - key : 用于前端渲染的唯一标识，这里用 id 转字符串
  - ...item : 保留原有的所有字段
  */
  return { items: processedItems, page, total, pagesize, maxDurationMinutes, locationAgg, userAgg };
}

/**
 * 库存预警列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchInventoryWarningList(response: any) {
  // 处理嵌套的响应结构
  const actualData = response?.data?.data || response?.data || response;
  // 兼容不同层级的后端响应结构 。有些接口返回的数据可能嵌套在 response.data.data ，
  // 有些可能在 response.data ，还有的直接在 response 。用 || 依次取第一个存在的。
  if (!actualData) {
    return { items: [], appliedNum: 0, unappliedNum: 0, page: 0, total: 0, pagesize: 10 };
  }
  // 如果没有拿到有效数据（比如接口异常或结构不符），直接返回一个空的分页结构，避免后续代码报错。
  const { items, appliedNum, unappliedNum, page, pagesize, total } = actualData;
  // 解构赋值，把 actualData 里的 items 、 expireNum, unappliedNum, page 、 pagesize 、 total 四个字段分别取出来，方便后续使用
  if (!items || !Array.isArray(items)) {
    return { items: [], appliedNum, unappliedNum, page, total: 0, pagesize };
  }
  // 检查 items 是否存在且为数组。如果不是，说明数据异常，返回空数组和分页信息，防止页面报错。
  const processedItems = items.map((item, index) => {
    return {
      index: index + 1,
      key: item.code.toString(),
      ...item
    };
  });
  /*
用 map 遍历每一条数据，给每条数据加上两个字段：
- index : 当前项的序号（从1开始，方便表格展示）
- key : 用于前端渲染的唯一标识，这里用 id 转字符串
- ...item : 保留原有的所有字段
*/
  return { items: processedItems, appliedNum, unappliedNum, page, total, pagesize };
}

/**
 * 越权取用预警列表适配器函数
 * @param response API响应数据
 * @returns 处理后的数据
 */
export function adapterOfFetchOvertakeList(response: any) {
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
      key: item.id.toString(),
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

// 明确适配器返回类型
interface ApiResponse {
  status: number;
  message: string;
  data: any;
}

export function adapterOfFetchOvertakeListHandle(response: any): ApiResponse {
  return {
    status: response.status || 500,
    message: response.message || '系统异常',
    data: response.data || null,
    ...response
  };
}
