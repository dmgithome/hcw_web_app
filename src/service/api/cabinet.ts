import { request } from "../request";


// 获取所有库柜信息
export function fetchDevicesApi(cabinetGroupID:number) {
  return request.get<CabinetManagement.CabinetParams[]>("/api/cabinet/getAllCabinetList", { params: { cabinetGroupID } });
}

//获取货柜信息（下拉选择）
// 获取货柜下拉选择数据
export const fetchCabinetSelectData= () => {
  return request.get<{
    data: CabinetManagement.CabinetSelectData[] | null;
    message: string;
    status: number;
  }>("/api/cabinet/getSelectCabinetData");
}
