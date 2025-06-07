import { request } from "../request";

type responseType = { items: Array<Parameter.ConsumableWarningSettingList>, page: number, pagesize: number, total: number }

//获取库存预警值设置列表
export const getStockWarningSettingList = async (data: Parameter.ConsumableWarningSettingParams) => {
  const response = await request.get<responseType>('/api/stock/getStockWarningSettingList', { params: data });

  return response;
};


//从本地耗材字典导入耗材信息
export const importMaterialFromLocalDict = async (data: Parameter.ImportLocalConsumableDictionaryParams) => {
  const response = await request.get<Response>('/api/dictionary/importMaterialFromLocalDict', {
      params: data
  });
  return response;
};

// 添加库存预警耗材
export const addStockWarningConsumable = async (data: {list:Parameter.AddConsumableWarningSettingParams[]})=> {
  return request.post<Response>(
    "/api/stock/addStockWarningConsumables",
    data
  );
};

//设置或批量设置耗材库存预警值
export const setStockWarningValues = async (data: {list:Parameter.SetConsumableWarningValueParams[]}) => {
  return request.post<Response>(
      "/api/stock/setWarningValue",
      data
  );
};