// 科室与货柜组
declare namespace DeptCabinetGroup {
  // 获取科室信息
  export interface DepartmentList {
    /**
     * 科室地址
     */
    deptaddress: string;
    /**
     * 科室名称
     */
    deptname: string;
    /**
     * 科室id，ID 编号
     */
    id: string;
    /**
     * 科室编号
     */
    orgcode: string;
  }
  // 获取货柜组和科室信息
  export interface DeptCabinetGroupData {
    addressIp: string; // 主柜IP地址
    created_at: string;
    depID: number;
    dept: Dept; // 科室
    id: number; // ID
    name: string; // 货柜组名称
    rpId: string; // 仓库ID（同时作为SPD设备标识）
    rpName: string; // 绑定spd仓库名称
    sdIp: string; // 智能柜ip
    sdType: 'main' | 'secondary'; // 智能柜类型
    updated_at: string; // 更新时间
    cabinetGroup: CabinetGroup; // 货柜组信息
  }
  export interface Dept {
    id: number; // ID
    name: null | string; // 科室名称
    address: string; // 科室地址
  }
  export interface CabinetGroup {
    id: string;
    name: string; // 货柜组名称
  }

  // 修改货柜组和科室信息
  export interface UpdateCabinetGroupParams {
    addressIP?: string; // 主柜IP地址
    name?: string; // 货柜组名称
    rpId?: number | null; // 仓库ID（绑定时同时作为sdCode）
    rpName?: string; // 仓库名称
  }
  // 修改货柜组和科室信息返回值
  export interface UpdateCabinetGroupResponse {
    data: null | string;
    message: string;
    status: number;
  }

  // spd)获取仓库列表
  export interface WarehouseList {
    data: Datum[];
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权
     */
    status: number;
  }

  export interface Datum {
    children?: PurpleChild[] | null;
    /**
     * 仓库编码
     */
    code: string;
    /**
     * 仓库ID
     */
    id: number;
    /**
     * 仓库名称
     */
    name: string;
    /**
     * 仓库类型
     */
    type?: number | null;
  }

  export interface PurpleChild {
    children?: FluffyChild[] | null;
    /**
     * 仓库编码
     */
    code?: string;
    /**
     * 仓库ID
     */
    id?: number;
    /**
     * 仓库名称
     */
    name?: string;
    /**
     * 仓库类型
     */
    type?: number | null;
  }

  export interface FluffyChild {
    /**
     * 仓库编码
     */
    code?: string;
    /**
     * 仓库ID
     */
    id?: number;
    /**
     * 仓库名称
     */
    name?: string;
    type?: number;
  }

  export interface Response {
    /**
     * 响应体
     */
    data: null | string;
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权
     */
    status: number;
  }

  // 根据货柜ID修改货柜信息
  export interface EditCabinetInfoParams {
    id: number; // ID 编号
    ipAddress?: null | string; // IP地址
    macAddress?: null | string; // Mac地址
    name?: null | string; // 货柜名称
    status?: 'online' | 'offline'; // 状态，online-在线，offline-离线
    type?: 'main' | 'secondary'; // 类型，main-主柜，secondary-副柜
  }

  // 根据货柜ID删除货柜信息
  export interface DeleteCabinetInfoParams {
    ID?: number;
  }

  // 设置为主柜参数
  export interface SetMainCabinetParams {
    newMainCabinetId?: number; // 新主柜id
  }

  // 货柜组列表响应
  export interface CabinetGroupListResponse {
    data: CabinetGroupItem[];
    message: string;
    status: number;
  }

  // 货柜组单条记录
  export interface CabinetGroupItem {
    id: number;
    name: string;
    rpId: string | null;
    rpName: string | null;
    sdIp: string;
    sdType: number;
    groupType: number;
    addressIP: string;
    depID: number;
    deptCode: string;
    created_at: string;
    updated_at: string;
  }

  // 创建货柜组参数
  export interface CreateCabinetGroupParams {
    name: string;
    groupType?: number;
    sdType?: number;
  }

  // 货柜组响应
  export interface CabinetGroupResponse {
    data: CabinetGroupItem;
    message: string;
    status: number;
  }
}
