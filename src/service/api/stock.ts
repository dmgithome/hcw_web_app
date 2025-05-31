import { ApiWarehousingOrder, ManagementSingle } from "~/src/typings/stock";
import { request } from "../request";
import { adapter } from "@/utils";
import { adapterOfWarehousingOrder } from "./stock.adapter";

// 获取所有待入库上架列表
export const getWarehousingOrderApi = async () => {
     const data = await request.get<Array<ApiWarehousingOrder.Datum>>("/api/stock/getWarehousingOrder");

     return data;

}

// 有单上架入库api接口
export const hasOrderInboundApi = async (params: { "userID": number, "type": "hasOrder", "items": ManagementSingle.Consumable[] }) => {
     const data = await request.post<string>("/api/stock/hasOrderInbound", params);
     return data;
}