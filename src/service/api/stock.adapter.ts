import type { ApiWarehousingOrder } from '~/src/typings/stock'; // 导入接口类型定义

// 待上架入库单列表接口类型定义
export function adapterOfWarehousingOrder(data: any): ApiWarehousingOrder.Datum[] {
  console.log('data', data);

  return data.map((order: any) => ({
    key: order.orderNo,
    label: order.orderNo,
    suffix: `${order.number}`,
    children: order.children.map((category: any) => ({
      key: category.name,
      label: category.name,
      suffix: `${category.number}`,
      children: category.children.map((item: any) => ({
        key: item.id,
        label: `${item.name} (${item.code})`,
        ...item
      }))
    }))
  }));
}

/**
 * 获取退库单适配器函数
 * 用于处理退库单接口返回的数据，将其转换为前端组件可用的格式
 * @param response API响应数据
 * @returns 处理后的退库单数据
 */
export function adapterOfHasOrderReturn(response: any) {
  // 兼容多层嵌套响应结构，提取实际数据
  // 有些接口可能返回 {data: {data: [...]}}, 有些返回 {data: [...]}, 有些直接返回 [...]
  // 这里通过可选链和逻辑或运算符，逐层尝试获取数据
  const actualData = response?.data?.data || response?.data || response;

  // 如果没有获取到有效数据，返回空数组结构
  if (!actualData) {
    console.warn('退库单数据为空');
    return { orders: [] };
  }

  // 兼容数据为数组或对象（如后端返回 { list: [], total: 0 } 或 { orders: [] }）
  // 如果actualData是数组，直接使用；否则尝试从其中提取数组数据
  const data = Array.isArray(actualData) ? actualData : actualData.orders || actualData.data || [];

  // 再次检查提取的数据是否为数组格式
  if (!Array.isArray(data)) {
    console.warn('退库单数据格式不正确，期望数组格式');
    return { orders: [] };
  }

  // 处理每个退库单数据，使用map方法遍历数组中的每个退库单
  // index参数是数组索引，从0开始
  const processedOrders = data.map((order, index) => {
    // 处理退库单基本信息，构建一个新的对象
    const processedOrder = {
      // 为退库单添加key属性：
      // 1. 首选使用退库单号(orderNo)作为key，这样可以保证唯一性
      // 2. 如果orderNo不存在，则使用数组索引作为备选
      // key属性通常用于前端框架(如React/Vue)中的列表渲染，需要唯一标识
      key: order.orderNo || String(index),

      // 为退库单添加index属性：
      // 将索引+1，使其从1开始，更符合用户习惯
      // 这个index通常用于显示序号
      index: index + 1,

      // 以下是退库单的基本信息，都添加了默认值处理
      orderNo: order.orderNo || '', // 退库单号
      createAt: order.create_At || '', // 创建时间，注意原始字段是create_At
      warehouse: order.warehouse || '', // 退回仓库

      // 处理退库单中的物品列表：
      // 1. 首先检查items是否为数组
      // 2. 如果是数组，则对每个物品进行处理
      // 3. 如果不是数组，则设为空数组
      items: Array.isArray(order.items)
        ? order.items.map(
            (
              item: {
                id?: number;
                name?: string;
                code?: string;
                batch?: string;
                brand?: string;
                manufacturer?: string;
                spec?: string;
                unit?: string;
                number?: number;
                rfid?: string;
                [key: string]: any;
              },
              itemIndex: number
            ) => ({
              // 为每个物品添加key属性：
              // 1. 首选使用物品ID转为字符串
              // 2. 如果ID不存在，则使用物品在数组中的索引
              key: item.id?.toString?.() || String(itemIndex),

              // 为每个物品添加index属性，从1开始
              index: itemIndex + 1,

              // 以下是物品的详细信息，都添加了默认值处理
              id: item.id || 0, // 物品ID
              name: item.name || '', // 耗材名称
              code: item.code || '', // 耗材子编码
              batch: item.batch || '', // 批号
              brand: item.brand || '', // 品牌
              manufacturer: item.manufacturer || '', // 生产厂家
              spec: item.spec || '', // 规格型号
              unit: item.unit || '', // 单位
              number: item.number || 0, // 数量
              rfid: item.rfid || '', // 唯一码

              // 保留原始物品对象中的所有其他属性
              // 这样做的好处是即使后端返回了新的字段，也能被保留下来
              ...item
            })
          )
        : [], // 如果items不是数组，则设为空数组

      // 保留原始退库单对象中的所有其他属性
      // 这样可以确保不会丢失任何可能有用的信息
      ...order
    };

    return processedOrder;
  });

  // 输出处理后的数据到控制台，方便调试
  console.log('退库单数据处理完成:', processedOrders);

  return {
    orders: processedOrders,
    total: processedOrders.length // 返回总数，方便前端使用
  };
}
