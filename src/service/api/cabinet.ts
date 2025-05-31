import { request } from "../request";


// 获取所有库柜信息
export function fetchDevicesApi(cabinetGroupID:number) {
  return request.get<CabinetParams[]>("/api/cabinet/getAllCabinetList", { params: { cabinetGroupID } });
}