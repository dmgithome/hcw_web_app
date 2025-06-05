import { adapter } from "~/src/utils";
import { request } from "../request";
import { adapterOfFetchDictionaryList ,adapterOfFetchLocalDictionaryList} from "./dictionary.adapter";

type responseType = { items: Array<any>, page: number, pagesize: number, total: number }
//获取所有耗材字典列表
export const fetchConsumableDictionaryList = async (data: CabinetManagement.ConsumablesDictionarySearchParams) => {
    const response = await request.post<responseType>('/api/dictionary/getAllConsumables', data);
  
    return adapter(adapterOfFetchDictionaryList, response);
  };
/**
 * 耗材字典使用状态，stop-停用；enable - 使用中
 */
export enum Type {
  Enable = "enable",
  Stop = "stop",
}

//（spd）同步更新所有耗材字典列表
export const UpdateConsumableDictionaryList = () => {
    return request.get<CabinetManagement.Response>('/api/dictionary/updateAllConsumables');
  };

//清空所有耗材字典列表
export const clearConsumableDictionaryList = () => {
    return request.get<CabinetManagement.Response>('/api/dictionary/clearAllConsumables');
  };



  //获取本地在使用的所有耗材字典信息（分页）
  export const fetchLocalConsumableDictionaryList = async (data: CabinetManagement.ConsumablesDictionarySearchParams) => {
    const response = await request.post<responseType>('/api/dictionary/getAllLocalConsumables', data);

    return adapter(adapterOfFetchLocalDictionaryList, response);
  };

  //添加本地耗材字典信息
  export const addLocalConsumableDictionaryList = (data: CabinetManagement.IdList) => {
    return request.post<CabinetManagement.Response>('/api/dictionary/addLocalConsumables', data);
  };

  //从本地耗材字典中删除耗材信息
  export const deleteLocalConsumableDictionaryList = (data: CabinetManagement.Request) => {
    return request.post<CabinetManagement.Response>('/api/dictionary/deleteLocalConsumablesByIDs', data);
  };