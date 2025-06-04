//科室与货柜组
declare namespace DeptCabinetGroup {
    // //获取科室信息
    // export interface DeptInfo {
    //     address?: null | string;//科室位置
    //     id: number;//ID
    //     name: string;//部门名称
    //     status: boolean;//状态，true-正常，false-停用
    // }
    //获取货柜组和科室信息
    export interface DeptCabinetGroupData {
      addressIp: string;//主柜IP地址
      created_at: string;
      depID: number;
      dept: Dept;//科室
      id: number;//ID
      name: string;//货柜组名称
      rpId: string;//仓库ID
      rpName: string;//绑定spd 仓库名称
      sdcode: string;//智能柜唯一ID
      sdIp: string;//智能柜ip
      sdType: "main" | "secondary";//智能柜类型
      updated_at: string;//更新时间
  }
  export interface Dept {
		id: number;//ID
		name: null | string;//科室名称
    address: string;//科室地址
	}




    //spd)获取仓库列表
    export interface WarehouseList {
        data: Array<{
          id: number;
          code: string;
          name: string;
          type?: number | null;
          children?: Array<{
            id?: number;
            code?: string;
            name?: string;
            type?: number | null;
            children?: Array<{
              id?: number;
              code?: string;
              name?: string;
              type?: number;
            }> | null;
          }> | null;
        }>;
        message: string;
        status: number;
      }

     //根据货柜ID修改货柜信息
     export interface EditCabinetInfoParams  {
        id: number;//ID 编号
        ipAddress?: null | string;//IP地址
        macAddress?: null | string;//Mac地址
        name?: null | string;//货柜名称
        status: "online" | "offline";// 状态，online-在线，offline-离线
        type: "main" | "secondary"; // 类型，main-主柜，secondary-副柜
    }
    
}