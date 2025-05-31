import { ApiWarehousingOrder } from "~/src/typings/stock"; // 导入接口类型定义

// 待上架入库单列表接口类型定义
export function adapterOfWarehousingOrder(data: any): ApiWarehousingOrder.Datum[] {
    console.log("data", data);
    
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