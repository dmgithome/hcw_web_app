import { request } from "../request";


// 获取所有库柜信息
export function fetchDevicesApi(cabinetGroupID: number) {
  return request.get<CabinetManagement.CabinetParams[]>("/api/cabinet/getAllCabinetList", { params: { cabinetGroupID } });
}

//获取货柜信息（下拉选择）
// 获取货柜下拉选择数据
export const fetchCabinetSelectData = () => {
  return request.get<{
    data: CabinetManagement.CabinetSelectData[];
    message: string;
    status: number;
  }>("/api/cabinet/getSelectCabinetData");
}


// 批量添加货柜
export const batchAddCabinetInfoAPI = (data: CabinetManagement.CabinetList[]) => {
  return request.post("/api/cabinet/batchAddCabinetInfo", {cabinetList:data});
}

// 与货柜相关的硬件接口

// 盘点程序
export const batchInventoryAPI = (IP:string,duration?:number) => {
  return request.get("/api/inventory/callInventory", {params:{IP,duration}});
}