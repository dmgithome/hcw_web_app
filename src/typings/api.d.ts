/* eslint-disable import/export */
// 后端接口返回的数据类型

/** 后端返回的用户权益相关类型 */
declare namespace ApiAuth {
  /** 返回的token和刷新token */
  interface Token {
    user?: {
      id: number;
      name: string;
    };
    token: string;
    msg: string;
    status: number;
    refreshToken: string;
  }

  /** 返回的用户信息 */
  type UserInfo = Auth.UserInfo;
}

/** 后端返回的路由相关类型 */
declare namespace ApiRoute {
  /** 后端返回的路由数据类型 */
  interface Route {
    /** 动态路由 */
    routes: AuthRoute.Route[];
    /** 路由首页对应的key */
    home: AuthRoute.AllRouteKey;
  }
}

declare namespace ApiUserManagement {
  interface User {
    /** 用户id */
    id: string;
    /** 用户名 */
    userName: string | null;
    /** 用户年龄 */
    age: number | null;
    /**
     * 用户性别
     * - 0: 女
     * - 1: 男
     */
    gender: '0' | '1' | null;
    /** 用户手机号码 */
    phone: string;
    /** 用户邮箱 */
    email: string | null;
    /**
     * 用户状态
     * - 1: 启用
     * - 2: 禁用
     * - 3: 冻结
     * - 4: 软删除
     */
    userStatus: '1' | '2' | '3' | '4' | null;
  }
}

/** 库存查询 */
declare namespace InventoryManagement {
  /** 查询库存信息列表（分页） */
  // 库存查询参数
  export interface InventorySearchParams {
    code?: string; // 耗材子编码
    name?: string; // 耗材名称
    spec?: string; // 规格
    manufacturer?: string; // 厂家
    batch?: string; // 批号
    brand?: string; // 品牌
    type?: 'normal' | 'nearExpiry' | 'stop' | null; // 耗材状态（运行时计算）
    expiryDateRange: number | null; // 有效期范围
    rfid?: string; // 唯一码
    total?: number; // 总条数
    page: number; // 页码
    searchType?: string; // 搜索类型
    pagesize: number; // 每页条数
    orderbyName: string[]; // 排序方式,数组包含排序字段，可以是1个或多个：[code,batch,rifd]
    orderbyDirection: number[]; // 排序方向，方向使用0和21表示：0:asc,1:desc,[1,0,0]
    statusList: ('inStock' | 'taken' | 'consumed' | 'usedReturn')[]; // 库存状态（必传，多选）
    locationIdList?: number[]; // 存放地点ID多选
  }
  export interface Cabinet {
    name: string; // 货柜名称
  }

  export enum Type {
    Spd系统已停用 = 'spd系统已停用',
    效期预警 = '效期预警',
    正常 = '正常'
  }

  // 库存查询表格
  export interface InventoryTableColumn {
    index?: number; // 序号
    key?: number; // 主键ID
    batch?: string; // 批号
    brand: string; // 品牌
    cabinetID?: number; // 摆放货柜ID，*外键，关联货柜表
    code: string; // 耗材子编码，
    cabinet: Cabinet; // 货柜名称，*
    locationName?: string; // 存放地点名称
    current_location_id?: number | string; // 存放地点ID
    status: 'inStock' | 'taken' | 'consumed' | 'usedReturn'; // 库存状态
    type?: string; // 耗材状态（正常/效期预警/SPD系统已停用）
    dictionaryID: number; // 关联所有字典ID，外键
    expiryDate?: string; // 失效日期，*
    expiryStatus: string; // 效期状态，* nearExpiry-近效期；expired -已过期；normal - 正常
    id: number; // 主键ID
    manufacturer: string; // 生产厂家
    name: string; // 耗材名称
    nearExpiryDays?: number | null; // 近效期天数，当状态为近效期时计算
    number: number; // 数量
    price: string; // 价格
    productionDate?: string; // 生产日期，*
    rfid?: string; // 唯一码，*
    spec: string; // 规格型号
    type: Type; //
    unit: string; // 单位
  }
}

// 系统管理
declare namespace SystemManagement {
  /** 查询系统设置 */
  export interface getSystemSettingList {
    systemName: string; // 系统名称
    systemApplicationScene: string; // 系统应用场景
    systemLoginMethods: []; // 系统登录方式
    systemExitLoginDisplayPage: string; // 系统退出登录后显示的页面
    inventoryCountingMethod: string; // 库存盘点方式
    previousDayTakeConfirm: boolean; // 前一天取货签字确认
    noOperationExitLoginWaitTime: number; // 无操作退出登录等待时间
    inventoryCountingCycle: number; // 库存盘点轮次
    inventoryCountingTime: number; // 库存盘点时间
    fullInventoryMode: string; // 整库盘点模式
    reportCabinetDataInterval: number; // 上报货柜数据间隔
    // isEnableInStationMessage: boolean; // 是否启用站内消息
    isEnableScheduledRestart: boolean; // 是否启用定时重启
    restartTime: string; // 每日重启时间
    dictionaryTime: string; // 设定更新字典时间
    dictionaryInterval: number; // 设定更新字典时间间隔
    expiryStatusTime: string; // 设定更新耗材效期状态的时间
    serverAddress?: string; // 后端服务器地址（可选，用于前端动态配置）
    veinDetectionInterval: number; // 指静脉检测轮询间隔（毫秒）
    consumeRecord: number; // 获取商品消耗记录的时间间隔，分钟
    lastConsumeFetchTime: string; // 查看上次更新消耗记录的时间
    pendingTime: number; // 获取待上架单的时间间隔，单位：分钟
    lastPendingFetchTime: string; // 查看上次更新待上架单的时间
    takeOrReturnConfirmTime: string; // 设定更新取用归还确认时间
    spdinterfaceType: number; // spd接口类型，0表示使用诺浦spd接口，1表示其它spd接口
    isShowHighFrequencyInventoryConfirm: boolean; // 是否显示高频库存确认
    homepageOpenButton: boolean; // 首页开门按钮
    loginDefaultOpen: boolean; // 登录时默认开门
    homepageSimulateDoorButton: boolean; // 首页开关门模拟按钮
    takeReturnPage: string; // 取用归还页面
    cameraDirection: string; // 相机方向
    imageDirection: string; // 图片方向 left 左 right 右 up上 down下
    /**
     * nfc格式转换（默认开启）
     * - true: 开启（默认），将Value按“第7位起8位HEX→10位十进制”转换
     * - false: 关闭，直接使用设备上报的Value
     *   示例：原始 020910AC9B78045203 → 取段 AC9B7804 → 转换 2895869956
     */
    nfcFormatTransform?: boolean;
    /**
     * nfc格式转换-严格模式（默认开启）
     * - true: 转换失败时提示并拒绝注册/登录流程
     * - false: 转换失败时回退为原 Value 继续流程
     */
    nfcFormatTransformStrict?: boolean;
  }

  // 获取 接口管理列表
  export interface getInterfaceInfoList {
    index?: number; // 序号
    key?: number; // 主键ID
    id: number; // ID编号，ID 编号
    interfaceChineseName: string; // 接口中文名称
    interfaceName: string; // 接口名
    status: Status; // 状态，enable - 启用；stop - 停用
    type: Type; // 接口类型，spd- spd接口；account-账号；password - 密码，other -其他；spdAddress - spd服务器地址
    value: string; // 值
    page: number; // 页码
    pagesize: number; // 每页条数
    total?: number; // 总条数
  }
  export interface getInterfaceInfoResponse {
    status: number;
    message: string;
    data: getInterfaceInfoList[];
  }
  // 状态，enable - 启用；stop - 停用
  export enum Status {
    Enable = 'enable',
    Stop = 'stop'
  }
  export enum Type {
    Account = 'account',
    Other = 'other',
    Password = 'password',
    Spd = 'spd',
    SpdAddress = 'spdAddress'
  }

  // 获取用户信息列表-用户管理参数
  export interface UserInfoListParams {
    dictionaryManagementPermission?: string; // 耗材管理权限
    name?: string; // 用户名称
    page?: number; // 当前页码
    pagesize?: number; // 分页大小
  }
  // 耗材管理权限,byOutboundOrder-按出库单，cabinetGroup-货柜组，specifyCabinet-指定货柜
  export enum DictionaryManagementPermission {
    ByOutboundOrder = 'byOutboundOrder',
    CabinetGroup = 'cabinetGroup',
    SpecifyCabinet = 'specifyCabinet'
  }
  // 用户信息列表
  export interface UserInfoList {
    dept: Dept; // 科室
    deptID: number; // 科室ID，外键，关联科室表
    dictionaryManagementPermission: string;
    extra?: any[] | boolean | number | number | { [key: string]: any } | null | string;
    face?: null | Face;
    id: number;
    key?: number;
    index?: number;
    mobile?: null | string; // 手机号
    name?: string; // 用户名
    nfc?: null | Nfc; // nfc
    role: Role;
    specifyCabinetID: number[] | null; // 指定货柜ID，外键
    status: Status; // 账户状态， enabled 有效, disabled 无效
    /**
     * 账号类型，super- 超级管理员；admin-管理员；user-普通用户；robot -机器人
     */
    type: string;
    vein?: null | Vein;
  }

  // 获取用户角色下拉列表
  export interface UserRoleList {
    label: string; // 角色名称
    value: number; // 角色ID
  }

  // 科室
  export interface Dept {
    name: null | string; // 科室名称
  }
  // 人脸
  export interface Face {
    id?: number | null; // 人脸
    userId?: number | null; // 用户ID
  }
  export interface Nfc {
    id?: number | null; // 管理nfcID，ID 编号
    userId?: number | null; // 用户ID
  }
  export interface Role {
    name: null | string; // 角色名称
  }
  /**
   * 账户状态， enabled 有效, disabled 无效
   */
  export enum Status {
    Disabled = 'disabled',
    Enabled = 'enabled'
  }
  // 指静脉ID
  export interface Vein {
    id?: number | null; // ID 编号
    userId?: number | null;
  }
  // 新建/修改用户账号请求参数
  export interface addOrUpdateUserInfoParams {
    deptID: number; // 科室ID，外键，关联科室表
    dictionaryManagementPermission: string; // 耗材管理权限;
    extra?: any[] | boolean | number | number | { [key: string]: any } | null | string;
    id?: number | null; // ID，ID存在表示修改信息，不存在表示新建用户信息
    mobile?: string; // 手机号
    name?: string; // 用户名
    password?: string; // 密码，加密存储
    roleID?: number; // 角色ID
    specifyCabinetID: number[]; // 指定货柜ID，外键
    status?: Status; // 用户状态， enabled 有效, disabled 无效
    type?: string;
    existenabled?: boolean;
  }
  // 新建/修改用户账号返回参数
  export interface addOrUpdateUserInfoResponse {
    data: null | string; // 响应体
    message: string; // 响应提示信息
    /**
     * 请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权
     */
    status: number;
  }
  export interface ClearUserInfoResponse {
    status: number;
    message: string;
    data: null | string;
  }
  // 根据id 删除账号信息
  export interface DeleteUserParams {
    id?: number;
  }
  export interface Response {
    data: null | string; // 响应体
    message: string; // 响应提示信息
    /**
     * 请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权
     */
    status: number;
  }
  // 修改密码
  export interface ChangePasswordParams {
    confirmNewPassword: string; // 确认新密码
    newPassword: string; // 新密码
    originalPassword: string; // 原始密码
    userID: number; // 用户id
  }
  // 重置密码
  export interface ResetPasswordRequest {
    operatorUserId: number; // 操作用户ID
    targetUserId: number; // 目标用户ID
  }
  // 获取用户数据（下拉选择）
  export interface UserSelectData {
    label: string; // 用户名称
    value: number; // 用户ID
  }

  // 接口管理-新增接口
  export interface addInterfaceInfo {
    interfaceChineseName: string; // 接口中文名称
    interfaceName: string; // 接口名
    status: string; // 状态，enable - 启用；stop - 停用
    type: string; // 接口类型，spd- spd接口；account-账号；password - 密码，other -其他；spdAddress - spd服务器地址
    value: string; // 值
  }
  // 编辑接口
  export interface editInterfaceInfo {
    interfaceChineseName: string; // 接口中文名称
    interfaceName: string; // 接口名
    status: string; // 状态，enable - 启用；stop - 停用
    type: string; // 接口类型，spd- spd接口；account-账号；password - 密码，other -其他；spdAddress - spd服务器地址
    value: string; // 值
    id: number; // ID编号，ID 编号
  }
  // 删除接口
  export interface deleteInterfaceInfo {
    IDlist: number[]; // id列表
  }
  // 启用/停用接口
  export interface enableInterfaceInfo {
    id: number;
    status: string; // 状态，enable - 启用；stop - 停用
  }

  // 获取异常记录参数
  export interface ExceptionRecordSearchParams {
    page: number; // 页码
    pagesize: number; // 分页大小
    total?: number; // 总条数
    date?: string[];
  }
  // 异常记录列表
  export interface ExceptionRecordList {
    index?: number; // 序号
    key?: number; // 主键ID
    cabinet: Cabinet; // 异常柜体ID
    cabinetID: number; // ID，ID 编号
    id: number;
    position: string; // 异常位置
    reason: string; // 异常原因
    status: string; // 异常状态码，待总结
    time: string; // 异常时间
    type: Type; // 异常类型
  }

  export interface Cabinet {
    name: null | string; // 货柜名称
  }

  /**
   * 异常类型，networkException -
   * 网络异常，mqttConnectionException-mqtt连接异常，hardwareCommunicationException-硬件连接异常，spdException-spd
   * 连接异常
   */
  export enum Type {
    HardwareCommunicationException = 'hardwareCommunicationException',
    MqttConnectionException = 'mqttConnectionException',
    NetworkException = 'networkException',
    SpdException = 'spdException'
  }

  // 获取登录登出日志搜索参数
  export interface LoginLogoutLogSearchParams {
    /**
     * 登录货柜
     */
    cabinetID: number | null;
    /**
     * 日期段，格式：[2025-08-01,2025-08-30]
     */
    date: string[] | null;
    /**
     * 当前页
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 结果
     */
    result: null | string;
    /**
     * 类型，类型，是登录还是登出，输入 :"login","logout"
     */
    type: null | string;
    /**
     * 用户ID
     */
    userID: number | null;
    /**
     *
     * 方式，方式（账号、指纹、人脸、NFC、手动退出、自动退出），请指定方式："account","fingerprint","face","nfc","manualogout","autologout"
     */
    way: null | string;
  }

  // 获取登录登出日志
  export interface LoginLogoutLogResponse {
    data: LoginLogoutLogItem[];
    next: number;
    page: number;
    pagecnt: number;
    pagesize: number;
    prev: number;
    total: number;
  }
  // 登录登出日志项
  export interface LoginLogoutLogItem {
    createdAt: string;
    id: number;
    result: string;
    type: string;
    updatedAt: string | null;
    user: {
      name: string;
    };
    userID: number;
    way: string;
  }

  // 添加登录登出日志
  export interface AddLoginLogoutLogParams {
    /**
     * 操作结果，成功，失败:密码错误、账号错误、人脸识别失败等
     */
    result: string;
    /**
     * 操作类型，操作类型，是登录还是登出，输入 :"login","logout"
     */
    type: string;
    /**
     * 用户ID，用户ID
     */
    userID: number;
    /**
     *
     * 操作方式，操作方式（账号、指纹、人脸、NFC、手动退出、自动退出），请指定方式："account","fingerprint","face","nfc","manualogout","autologout"
     */
    way: string;
  }
}
// 库柜设置

declare namespace CabinetManagement {
  /** 业务设置列表 */
  export interface BusinessManagement {
    isEnableAutoApplication: boolean; // 是否启用自动申请
    isEnableExpiryWarning: boolean; // 是否启用有效期预警
    isEnableOverprivilegeWarning: boolean; // 是否启用越权预警
    isEnableStockWarning: boolean; // 是否启用库存预警
    isEnableTakeUnreturnWarning: boolean; // 是否启用取用未归还预警
    isShowInventoryResult: boolean; // 是否显示库存结果
    onShelfInboundMethod?: 'hasOrder' | 'noOrder'; // 上架入库方式
    outboundMethod?: 'hasOrder' | 'noOrder'; // 退库方式
    setTakeUnconsumedPromptTime: number; // 设置取用未消费提示时间
  }

  // 耗材字典查询参数
  export interface ConsumablesDictionarySearchParams {
    code?: string | null; // 耗材子编码
    name?: string | null; // 耗材名称
    spec?: string | null; // 规格
    manufacturer?: string | null; // 厂家
    brand?: string | null; // 品牌
    type: Type | string; // 耗材字典使用状态，stop-停用；enable - 使用中
    page: number; // 当前页码
    pagesize: number; // 分页大小
  }
  /**
   * 耗材字典使用状态，stop-停用；enable - 使用中
   */
  export enum Type {
    Enable = 'enable',
    Stop = 'stop'
  }
  // 获取所有耗材字典响应信息
  export interface DictionaryTableColumn {
    /** 响应数据 */
    data: {
      /** 记录列表 */
      items: {
        id: number;
        spsId: number; // 新增SPS关联ID
        subCode: string;
        name: string;
        specifiacation: string; // 修正拼写
        abbreviation: string;
        pinyin: string;
        brand: string;
        manufacturer: string;
        unit: string;

        // 补充采购包装信息
        procPkgSpec: string;
        procPkgUnit: string;
        procPkgUnitNum: number;

        // 完善状态类型
        dictionaryStatus: DictionaryStatus;

        // 新增时间戳
        createdAt: string;
        updatedAt: string;
      }[];

      /** 当前页码 */
      page: number;
      /** 每页条数 */
      pagesize: number;
      total: number;
    };

    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  // 获取库存缺货未申领耗材列表（不分页）响应信息
  export interface getInventoryConsumablesTableColumn {
    /** 响应数据 */

    /**
     * 申领数量
     */
    applyNumber: number;
    /**
     * 耗材子编码
     */
    code: string;
    /**
     * 耗材名称，名称
     */
    name: string;
    /**
     * 规格型号
     */
    spec: string;
    /**
     * 当前货柜耗材库存数量
     */
    stockNumber: number;
    /**
     * 单位
     */
    unit: string;
  }

  /**
   * 自动申领设置API响应接口
   */
  export interface AutoApplySettingResponse {
    /**
     * 响应体
     */
    data: null | AutoApplySetting;
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权限
     */
    status: number;
  }

  /**
   * AutoApplySetting 自动审批设置
   */
  export interface AutoApplySetting {
    /**
     * 固定时间申领定时周期，周一-周日
     */
    fixedWeek: FixedWeek[];
    /**
     * 固定时间申领定时规则
     */
    fixtime: string;
    /**
     * ID，ID 编号
     */
    id: string;
    /**
     * 是否再订货点触发，1-触发，0-不触发
     */
    isTriggerAtLowStock: string | null;
    /**
     * 是否固定时间触发，1-触发，0-不触发
     */
    isTriggerByFixtime: string;
    /**
     * 最后一次修改人ID
     */
    lastModifiedBy: string;
    /**
     * 最后一次修改人名字，名称
     */
    lastModifiedName: string;
    /**
     * 再订货触发订货时间
     */
    lowStockTime: string;
    /**
     * 自动申领方式，1-定量补货，0-最大库存补货
     */
    triggerType: string | null;
  }

  export enum FixedWeek {
    Friday = 'Friday',
    Monday = 'Monday',
    Saturday = 'Saturday',
    Sunday = 'Sunday',
    Thursday = 'Thursday',
    Tuesday = 'Tuesday',
    Wednesday = 'Wednesday'
  }

  /**
   * 是否再订货点触发，1-触发，0-不触发
   * 自动申领方式，1-定量补货，0-最大库存补货
   */
  export enum IsTriggerAtLowStock {
    The0 = '0',
    The1 = '1'
  }

  // 耗材效期预警设置
  export interface ConsumableExpiryWarningSettingParams {
    page?: number; // 当前页码
    pagesize?: number; // 分页大小
  }

  // 耗材效期预警设置响应信息
  export interface ConsumableExpiryWarningSettingList {
    brand: string; // 品牌
    code: string; // 耗材子编码
    id: number;
    manufacturer: string; // 生产厂家
    name: string; // 耗材名称
    spec: string; // 规格型号
    unit: string; // 单位
    expiryWarningTime: number | null; // 效期预警时间
  }

  // 添加效期预警耗材请求参数
  export interface AddConsumableExpiryWarningSettingParams {
    brand: string; // 品牌
    code: string; // 耗材子编码
    manufacturer: string; // 生产厂家
    name: string; // 耗材名称
    spec: string; // 规格型号
    unit: string; // 单位
    expiryWarningTime: number | null; // 效期预警时间
  }

  // 设置耗材效期预警值请求参数
  export interface setExpirationWarningValueSettingParams {
    id: string; // 耗材id
    code: string; // 耗材子编码
    expiryWarningTime: string | null; // 效期预警时间
  }

  // 更新/获取耗材效期预警默认缺省预警时间的请求/响应信息
  export interface DefaultWarningTimeSettingList {
    expiryWarningDefaultValue: number;
  }

  // 根据ID删除耗材效期预警值的请求参数
  export interface deleteExpirationWarningValueByIDSettingParams {
    ID: number;
  }

  // 根据ID批量删除耗材效期预警值的请求参数（简化版本，在API调用时进行包装）
  export interface batchDeleteNearExpiryWarningValueSettingList {
    IDList: number[];
  }

  /**
   * 字典状态，* 用于标记该耗材字典是否处于正常使用的状态 ；enable-启用，stop - 停用
   */
  export enum DictionaryStatus {
    Enable = 'enable',
    Stop = 'stop'
  }

  export interface Response {
    data: null | string; // 响应替
    message: string; // 响应信息
    status: number; // 请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权
  }

  // 从本地耗材字典中删除耗材信息
  export interface Request {
    idList: number[]; // 目标ID列表
  }

  // 创建申领单相关接口定义
  export interface CreateApplyOrderRequest {
    /**
     * 申领数量
     */
    number: number;
    /**
     * 申领耗材
     */
    suppliesList: SuppliesList[];
    /**
     * 申领类型，manual -手动申领；auto - 自动申领
     */
    type: ApplyType;
    /**
     * 申领人ID
     */
    userID: number;
    timestamp?: string; // 可选的时间戳字段
  }

  export interface SuppliesList {
    /**
     * 耗材子编码
     */
    code?: null | string;
    /**
     * 申领数量
     */
    num: number;
  }

  /**
   * 申领类型，manual -手动申领；auto - 自动申领
   */
  export enum ApplyType {
    Auto = 'auto',
    Manual = 'manual'
  }
  export interface IdList {
    code: string; // 耗材子编码
    id: number;
  }

  // 耗材字典接口返回items 数据类型
  interface DictionItemsParams {
    // 商品简称
    abbreviation?: string;
    // 品牌
    brand: string;
    // 商品分类
    classTypeString?: string;
    // 说明
    comment?: string;
    createdAt?: string;
    // 字典状态，* 用于标记该耗材字典是否处于正常使用的状态 ；enable-启用，stop - 停用
    dictionaryStatus: 'enable' | 'stop';
    // 近效期停售
    haltSaleDay?: string;
    // ID
    id: number;
    // 是否进口，0- 非进口；1-进口
    isImport?: number | null;
    // 医疗器械大类
    mainClass?: string;
    // 商品主编码
    mainCode?: string;
    // 生产商名称
    manufacturer: string;
    // 商品通用名称
    name: string;
    // 拼音
    pinyin?: string;
    // 采购包装规格
    procPkgSpec: string;
    // 采购包装单位
    procPkgUnit: string;
    // 采购包装数量
    procPkgUnitNum: number;
    // 销售包装数量
    sellPkgSpec?: string;
    // 销售包装单位
    sellPkgUnit?: string;
    // 销售包装数量
    sellPkgUnitNum?: number;
    // 规格型号
    specifiacation: string;
    // 商品主编码ID
    spmId?: number;
    // 医院商品名称
    spsHospName?: string;
    // 医院商品规格
    spsHospSpec?: string;
    // 商品子ID
    spsId?: number;
    // 存储条件(存入文本)
    storageAmbient?: string;
    // 医疗器械小类(关联医疗器械分类目录)
    subClass?: string;
    // 耗材子编码
    subCode: string;
    // 医疗器械分类
    typeString?: string;
    // 单位
    unit: string;
    updatedAt?: string;
  }
}
// 记录查询（取用、归还、入库、退库、申领、唯一码追溯、越权取用预警处理、盘点异常处理、取用归还确认）
declare namespace RecordManagement {
  /** 查询归还记录信息列表（分页） */
  // 归还记录查询参数
  export interface InboundRecordSearchParams {
    /**
     * 查询货柜
     */
    cabinetId?: number | null;
    /**
     * 日期范围
     */
    date?: string[] | null | undefined;
    /**
     * 当前页
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 订单单号
     */
    recordOrderNumber?: string | null;
    /**
     * 查询类型
     */
    type: string;
    /**
     * 操作人名称
     */
    userID?: number | null;
  }

  /** 查询取用记录信息列表（分页） */
  // 取用记录查询参数
  export interface OutboundRecordSearchParams {
    /**
     * 货柜id
     */
    cabinetId?: null | number;
    /**
     * 日期范围
     */
    date?: string[] | null;
    /**
     * 当前页
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 记录单号
     */
    recordOrderNumber?: null | string;
    /**
     * take-取用
     * return - 归还
     */
    type: Type;
    /**
     * 用户名称
     */
    userID?: null | number;
  }

  export enum Type {
    Return = 'return', // 归还
    Take = 'take', // 取用
    Auto = 'auto',
    Manual = 'manual'
  }

  // 归还/取用记录查询响应
  export interface InboundOrOutboundTableColumn {
    /** 响应数据 */
    data: {
      /** 记录列表 */
      items: {
        /** 操作ID */
        id: number;
        /** 货柜信息 */
        cabinet: {
          /** 货柜名称 */
          name: string;
        };
        /** 货柜ID */
        cabinetID: string;
        /** 关门时间 */
        closeDoorTime: string;
        /** 归还数量 */
        returnNum: number;
        /** 取用数量 */
        takeNum: number;
        /** 是否归还，true-归还，false-非归还	*/
        isReturn: boolean;
        /** 是否取用，true-取用，false-非取用 */
        isTake: boolean;
        /** 开门时间 */
        openDoorTime: string;
        /** 操作者ID */
        operatorId: number;
        /** 用户信息 */
        user: {
          /** 操作人名称 */
          name: string;
        };
      }[];
      /** 当前页码 */
      page: number;
      /** 每页条数 */
      pagesize: number;
      /** 总记录数 */
      total: number;
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  /** 根据归还/取用订单ID获取归还/取用记录详情列表（分页） */
  // 归还/取用订单ID获取归还记录详情查询参数
  export interface InboundOrOutboundRecordDetailSearchParams {
    /**
     * 取用/归还记录订单ID
     */
    ID?: number;
    /**
     * 操作类型
     */
    type?: Type;
  }

  // 根据归还/取用订单ID获取归还/取用记录详情查询响应
  export interface InboundOrOutboundRecordDetailTableColumn {
    /**
     * 响应体
     */
    data: Datum[] | null;
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200表示请求响应正常；
     * 404: 资源不存在；
     * 401: 用户未登录或token失效；
     * 403: 用户已登录但没有权限
     */
    status: number;
  }

  interface Datum {
    /**
     * 批号，*
     */
    batch: string;
    /**
     * 品牌
     */
    brand: string;
    /**
     * 耗材子编码
     */
    code: string;
    id: number;
    /**
     * 生产厂家
     */
    manufacturer: string;
    /**
     * 耗材名称
     */
    name: string;
    /**
     * 数量，* 一般为 1
     */
    number: number;
    /**
     * 唯一码
     */
    rfid: string;
    /**
     * 规格型号
     */
    spec: string;
    /**
     * 单位
     */
    unit: string;
    /**
     * 目的术间名称（取用明细）或来源术间名称（归还明细），无数据则为空
     */
    targetOperatingRoomName?: string | null;
    sourceOperatingRoomName?: string | null;
  }

  /** 查询入库/退库记录信息列表（分页） */
  // 入库/退库记录查询参数
  export interface InboundOrReturnRecordSearchParams {
    /**
     * 货柜ID
     */
    cabinetID?: number | null;
    /**
     * 耗材子编码
     */
    code?: string | null;
    /**
     * 申领日期范围
     */
    date: string[] | null | undefined;
    /**
     * 耗材名称，名称
     */
    name?: string | null;
    /**
     * 查询类型，inbound - 入库；return - 退库
     */
    operationType: OperationType;
    /**
     * 单号
     */
    orderNo?: null | string;
    /**
     * 当前页码
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 退回原因
     */
    returnReason?: null | string;
    /**
     * 订单类型，hasOrder -有单；noOrder -无单
     */
    type?: null | string;
    /**
     * 操作ID
     */
    userID?: number | null;
  }

  // 入库/退库记录查询表格
  export interface InboundOrReturnRecordTableColumn {
    /**
     * 响应体
     */
    data: {
      /** 记录列表 */
      items: {
        /** 货柜信息 */
        cabinet: {
          /** 货柜名称 */
          name: string;
        };
        /** 上架/退库货柜ID */
        cabinetID: number;
        /** ID，ID 编号 */
        id: number;
        /** 总数 */
        number: number;
        /** 单号 */
        orderNo: string;
        /** 类型，hasOrder-有单；noOrder - 无单 */
        orderType: OrderType;
        /** 原因，退库原因 */
        reason?: null | string;
        /** 上架/退库时间，2024-03-25 19:59:56 */
        time: string;
        /** 用户信息 */
        user: {
          /** 用户名称 */
          name: string;
        };
        /** 操作用户ID */
        userID: number;
      }[];
      /** 当前页码 */
      page: number;
      /** 分页大小 */
      pagesize: number;
      /** 总条数 */
      total: number;
    };
    /** 响应提示信息 */
    message: string;
    /**
     * 请求状态，200表示请求响应正常；
     * 404: 资源不存在；
     * 401: 用户未登录或token失效；
     * 403: 用户已登录但没有权限
     */
    status: number;
  }
  /**
   * 类型，hasOrder-有单；noOrder - 无单
   */
  export enum OrderType {
    HasOrder = 'hasOrder',
    NoOrder = 'noOrder'
  }

  // 根据入库/退库单ID获取入库/退库记录详情查询参数
  export interface InboundOrReturnOrderDetailSearchParams {
    /**
     * 退库单ID
     */
    ID: number;
    /**
     * 操作类型
     */
    operationType?: OperationType;
  }

  /**
   * 操作类型
   */
  export enum OperationType {
    Inbound = 'inbound',
    Return = 'return'
  }

  // 根据入库/退库单ID查询入库/退库记录详情返回响应表格
  export interface InboundOrReturnOrderDetailTableColumn {
    /**
     * 响应体
     */
    data: Datum[];
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200-表示响应正确；404 - 表示响应错误
     */
    status: number;
  }

  interface Datum {
    /**
     * 批号
     */
    batch: string;
    /**
     * 品牌
     */
    brand: string;
    /**
     * 入库/退库货柜
     */
    cabinet: Cabinet;
    /**
     * 子码
     */
    code: string;
    /**
     * id，id
     */
    id: number;
    /**
     * 生产厂商
     */
    manufacturer: string;
    /**
     * 名称，名称
     */
    name: string;
    /**
     * 退库数量
     */
    number: number;
    /**
     * 商品唯一编码
     */
    rfid: string;
    /**
     * 商品规格
     */
    spec: string;
    /**
     * 单位
     */
    unit: string;
  }

  /**
   * 退库货柜
   */
  interface Cabinet {
    /**
     * 退库货柜名称
     */
    name: string;
  }

  /**
   * 申领结果
   */
  export enum Result {
    False = 'false',
    True = 'true'
  }

  // 获取申领单查询参数
  export interface ApplicationOrderSearchParams {
    /**
     * 申领日期范围
     */
    date: string[] | undefined;
    /**
     * 申领单号
     */
    orderNo: string | null;
    /**
     * 当前页码
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 申领结果
     */
    result: Result;
    /**
     * 申领类型
     */
    type: Type;
    /**
     * 申领人ID
     */
    userID: number | null;
  }

  // 申领记录查询响应表格
  export interface ApplicationOrderRecordTableColumn {
    /**
     * 响应体
     */
    data: {
      /** 记录列表 */
      items: {
        /** 申领单号 */
        applyNo: string;
        /**
         * 创建时间，创建时间 = 申领时间
         */
        created_at: string;
        /** ID，ID 编号 */
        id: number;
        /** 申领数量 */
        number: number;
        /** 备注 */
        remark: string;
        /** 申领结果，true - 成功；false - 失败 */
        result: string;
        /** 申领结果注释，填写申领失败的原因 */
        resultComment: string;
        /** 申领类型，manual -手动申领；auto - 自动申领 */
        type: Type;
        /** 申领人ID */
        userID: number;
        /** 申领人名称 */
        userName: string;
      }[];
      /** 当前页码 */
      page: number;
      /** 分页大小 */
      pagesize: number;
      /** 总条数 */
      total: number;
    };
    /** 响应提示信息 */
    message: string;
    /**
     * 请求状态，200表示请求响应正常；
     * 404: 资源不存在；
     * 401: 用户未登录或token失效；
     * 403: 用户已登录但没有权限
     */
    status: number;
  }

  // 根据申领单ID获取申领详情搜索参数
  export interface ApplicationOrderRecordSearchParams {
    /**
     * ID，ID 编号
     */
    id?: number;
  }

  // 根据申领单ID查询申领记录返回响应表格
  export interface ApplicationOrderDetailTableColumn {
    /**
     * 响应体
     */
    data: Datum[] | null;
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权限
     */
    status: number;
  }

  export interface Datum {
    /**
     * 申领数量
     */
    applyNumber: number;
    /**
     * 品牌
     */
    brand: string;
    /**
     * 耗材子编码
     */
    code: string;
    /**
     * ID，ID 编号
     */
    id: number;
    /**
     * 生产厂家
     */
    manufacturer: string;
    /**
     * 耗材名称，名称
     */
    name: string;
    /**
     * 规格型号
     */
    spec: string;
    /**
     * 当时库存数量
     */
    stockQuantity: number;
    /**
     * 单位
     */
    unit: string;
  }

  // 唯一码追溯搜索参数
  export interface SearchByrfidSearchParams {
    /**
     * 唯一码
     */
    rfid?: string;
  }

  // 唯一码查询表格
  export interface SearchByrfidTableColumn {
    /**
     * 响应体
     */
    data: {
      /**
       * 批号
       */
      batch: string;
      /**
       * 品牌
       */
      brand: string;
      /**
       * 耗材子编码
       */
      code: string;
      /**
       * 详情数据
       */
      items: {
        /**
         * 操作货柜
         */
        cabinetName: string;
        /**
         * 操作时间
         */
        date: string;
        /**
         * 关联操作记录编号
         */
        orderNo: string;
        /**
         * 操作类型，take-取用；return - 归还；inbound-入库；outbound-出库
         */
        type: Type;
        /**
         * 操作人
         */
        userName: string;
      }[];
      /**
       * 生产厂家
       */
      manufacturer: string;
      /**
       * 耗材名称，名称
       */
      name: string;
      /**
       * 唯一码
       */
      rfid: string;
      /**
       * 规格型号
       */
      spec: string;
      /**
       * 单位
       */
      unit: string;
    };
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200表示请求响应正常；
     * 404: 资源不存在；
     * 401: 用户未登录或token失效；
     * 403: 用户已登录但没有权限
     */
    status: number;
  }

  /** 查询越权取用预警处理记录信息列表（分页） */
  // 越权取用预警处理记录查询参数
  export interface overtakeHandleRecordSearchParams {
    /**
     * 货柜ID
     */
    cabinetID?: number | null;
    /**
     * 取用耗材
     */
    consumable?: null | string;
    /**
     * 申领日期范围
     */
    date?: null | string[];
    /**
     * 处理方式
     */
    handlingMethod?: HandlingMethod;
    /**
     * 当前页码
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 取用人ID
     */
    userID?: number | null;
  }

  /**
   * 处理方式，negotiateReturn-协商退回， thisTimeAllowed - 本次允许
   */
  export enum HandlingMethod {
    NegotiateReturn = 'negotiateReturn',
    AllowThisTime = 'thisTimeAllowed '
  }

  // 越权取用预警处理记录查询响应
  export interface overtakeHandleRecordTableColumn {
    /** 响应数据 */
    data: {
      /** 记录列表 */
      items: {
        /**
         * 耗材子编码
         */
        code: string;
        /**
         * 处理时间
         */
        handleTime: string;
        /**
         * 处理方式，negotiateReturn-协商退回， thisTimeAllowed - 本次允许
         */
        handlingMethod: HandlingMethod;
        /**
         * ID，ID 编号
         */
        id: number;
        /**
         * 耗材名称，名称
         */
        name: string;
        /**
         * 唯一码
         */
        rfid: string;
        /**
         * 规格型号
         */
        spec: string;
        takeTime: string;
        /**
         * 单位
         */
        unit: string;
        /**
         * 取用人
         */
        /** 用户信息 */
        user: {
          /** 操作人ID */
          id: number;
          /** 操作人名称 */
          name: string;
        };
        /** 处理人信息 */
        handler: {
          /** 操作人ID */
          id: number;
          /** 操作人名称 */
          name: string;
        };
      }[];
      /** 当前页码 */
      page: number;
      /** 每页条数 */
      pagesize: number;
      /** 总记录数 */
      total: number;
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  /** 查询盘点异常处理记录信息列表（分页） */
  // 盘点异常处理记录查询参数
  export interface callInventoryErrorHandleRecordSearchParams {
    /**
     * 货柜
     */
    cabinetID?: number | null;
    /**
     * 处理日期范围
     */
    date?: string[] | null;
    /**
     * 异常类型
     */
    errorType?: ErrorType;
    /**
     * 处理方式
     */
    handleType: HandleType;
    /**
     * 当前页码
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
  }

  /**
   * 异常类型，excess - 超量， shortage - 缺失
   */
  export enum ErrorType {
    Excess = 'excess',
    Shortage = 'shortage'
  }

  /**
   * 处理方式，takeAway-取走耗材， return - 放回耗材， correctRecord - 修正记录
   */
  export enum HandleType {
    TakeAway = 'takeAway',
    Return = 'return',
    CorrectRecord = 'correctRecord'
  }

  // 盘点异常处理记录查询响应
  export interface callInventoryErrorHandleRecordTableColumn {
    /** 响应数据 */
    data: {
      /** 记录列表 */
      items: {
        /**
         * 货柜
         */
        cabinet: Cabinet;
        /**
         * 盘点时间
         */
        callInventoryTime: string;
        /**
         * 说明
         */
        description: string;
        /**
         * 异常类型
         */
        errorType: ErrorType;
        /**
         * 处理人员
         */
        handler: {
          /** 处理人ID */
          id: number;
          /** 处理人名称 */
          name: string;
        };
        /**
         * 处理时间
         */
        handleTime: string;
        /**
         * 处理方式
         */
        handleType: HandleType;
        /**
         * 耗材名称
         */
        name: string;
        /**
         * 唯一码
         */
        rfid: string;
      }[];
      /** 当前页码 */
      page: number;
      /** 每页条数 */
      pagesize: number;
      /** 总记录数 */
      total: number;
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  /** 查询取用归还确认记录信息列表（分页） */
  // 取用归还确认记录查询参数
  export interface takeOrReturnConfirmRecordSearchParams {
    /**
     * 当前页码
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 取用人ID
     */
    userID?: number;
    /**
     * 确认类型，true-有异议，false-正常
     */
    confirmType?: boolean;
    /**
     * 处理日期范围
     */
    date?: string | null;
    confirmStatus?: string; // 取货确认记录状态 【confirmed-已确认；unconfirmed-未确认】
  }

  // 取用归还确认记录查询响应
  export interface takeOrReturnConfirmRecordTableColumn {
    /** 响应数据 */
    data: {
      /** 记录列表 */
      items: {
        /**
         * 确认时间
         */
        confirmDate: string;
        /**
         * 确认类型，true-有异议，false-正常
         */
        confirmType: boolean;
        /**
         * 说明
         */
        description: null | string;
        /**
         * 取用确认记录ID，ID 编号
         */
        id: string;
        /**
         * 取用日期
         */
        takeDate: string;
        /**
         * 取用数量
         */
        takeNum: number;
        /**
         * 处理人员
         */
        user: {
          /** 确认人名称 */
          name: string;
        };
      }[];
      /** 当前页码 */
      page: number;
      /** 每页条数 */
      pagesize: number;
      /** 总记录数 */
      total: number;
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  /** 根据取用归还确认记录ID获取详情列表（分页） */
  // 根据取用归还确认记录ID获取详情查询参数
  export interface takeOrReturnConfirmRecordDetailSearchParams {
    /**
     * 取用归还确认记录ID
     */
    ID?: number;
  }

  // 根据取用归还确认记录ID获取详情查询响应
  export interface takeOrReturnConfirmRecordDetailTableColumn {
    /**
     * 响应体
     */
    data: Datum[] | null;
    /**
     * 响应提示信息
     */
    message: string;
    /**
     * 请求状态，200表示请求响应正常；
     * 404: 资源不存在；
     * 401: 用户未登录或token失效；
     * 403: 用户已登录但没有权限
     */
    status: number;
  }

  interface Datum {
    /**
     * 批号，*
     */
    batch: string;
    /**
     * 品牌
     */
    brand: string;
    /**
     * 耗材子编码，
     */
    code: string;
    /**
     * id!=0
     */
    id: number;
    /**
     * 生产厂家
     */
    manufacturer: string;
    /**
     * 耗材名称
     */
    name: string;
    /**
     * 数量
     */
    number: number;
    /**
     * 操作时间
     */
    operationDate: string;
    /**
     * 操作类型，take-取用；
     * return-归还
     */
    operationType: string;
    /**
     * 唯一码，*
     */
    rfid: string;
    /**
     * 规格型号
     */
    spec: string;
    /**
     * 单位
     */
    unit: string;
    /**
     * 操作人
     */
    user: {
      /** 操作人名称 */
      name: string;
    };
  }
}

declare namespace WarningManagement {
  // 获取耗材效期预警列表查询参数
  export interface ExpiryWarningListSearchParams {
    /**
     * 当前页码
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
  }

  // 获取耗材效期预警列表查询响应
  export interface ExpiryWarningListResponse {
    /**
     * 响应体
     */
    data: {
      /** 即将过期数量 */
      expireNum: number;
      /** 已过期数量 */
      expiredNum: number;
      /** 当前页码 */
      page: number;
      /** 分页大小 */
      pagesize: number;
      /** 总条数 */
      total: number;
      /** 预警项列表 */
      items: {
        /** 主键ID */
        id: number;
        /** 字典ID */
        dictionaryID: number;
        /** 唯一码 */
        rfid: string;
        /** 批号 */
        batch: string;
        /** 失效日期 */
        expiryDate: string;
        /** 生产日期 */
        productionDate: string;
        /** 耗材子编码 */
        code: string;
        /** 耗材名称 */
        name: string;
        /** 规格型号 */
        spec: string;
        /** 数量 */
        number: number;
        /** 价格 */
        price: string;
        /** 生产厂家 */
        manufacturer: string;
        /** 品牌 */
        brand: string;
        /** 效期状态 */
        expiryStatus: string;
        /** 近效期天数 */
        nearExpiryDays: number;
        /** 创建时间 */
        createdAt: string;
        /** 更新时间 */
        updatedAt: string;
        /** 所在货柜信息 */
        cabinet: {
          /** 货柜名称 */
          name: string;
        };
      }[];
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  // 获取取用未归还预警列表查询参数
  export interface TimeoutUnreturnedConsumablesSearchParams {
    /**
     * 货柜ID
     */
    cabinetID: number | null;
    /**
     * 取用时间
     */
    date: string[];
    /**
     * 耗材名称，名称
     */
    name: string | null;
    /**
     * 唯一码
     */
    rfid: string | null;
    /**
     * 当前页码
     */
    page: number;
    /**
     * 分页大小
     */
    pagesize: number;
    /**
     * 用户ID
     */
    userID: number | null;
  }

  // 获取取用未归还预警列表查询的响应
  export interface TimeoutUnreturnedConsumablesResponse {
    /**
     * 响应体
     */
    data: {
      /** 当前页码 */
      page: number;
      /** 分页大小 */
      pagesize: number;
      /** 总条数 */
      total: number;
      /** 预警项列表 */
      items: {
        /** 主键ID */
        id: number;
        /** 耗材名称 */
        name: string;
        /** 耗材子编码 */
        code: string;
        /** 规格型号 */
        spec: string;
        /** 生产厂家 */
        manufacturer: string;
        /** 唯一码 */
        rfid: string;
        /** 批号 */
        batch: string;
        /** 取用时间 */
        time: string;
        /** 所在货柜名称 */
        cabinetName: string;
        /** 数量 */
        number: number;
        /** 用户信息 */
        user: {
          /** 用户姓名 */
          name: string;
        };
      }[];
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  // 获取库存预警列表查询参数
  export interface InventoryWarningListSearchParams {
    /**
     * 当前页码
     */
    page?: number;
    /**
     * 分页大小
     */
    pagesize?: number;
  }

  // 获取库存预警列表查询的响应
  export interface InventoryWarningListResponse {
    /**
     * 响应体
     */
    data: {
      /** 已申领数量 */
      appliedNum: number;
      /** 未申领数量 */
      unappliedNum: number;
      /** 当前页码 */
      page: number;
      /** 分页大小 */
      pagesize: number;
      /** 总条数 */
      total: number;
      /** 预警项列表 */
      items: {
        /** 主键ID */
        id: number;
        /** 耗材名称 */
        name: string;
        /** 耗材子编码 */
        code: string;
        /** 规格型号 */
        spec: string;
        /** 品牌 */
        brand: string;
        /** 生产厂家 */
        manufacturer: string;
        /** 状态 applied-已申领 unapplied-未申领 */
        status: Status;
        /** 创建时间 */
        createAt: string;
        /** 更新时间 */
        updateAt: string;
        /** 数量 */
        number: number;
        /** 安全库存数量 */
        safeStockQuantity: number;
      }[];
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  /**
   * 申领状态，unapplied-缺货未申领；applied-缺货已申领；normal - 库存正常
   */
  export enum Status {
    Applied = 'applied',
    Normal = 'normal',
    Unapplied = 'unapplied'
  }

  // 获取越权取用预警列表查询参数
  export interface OvertakeListSearchParams {
    /**
     * 当前页码
     */
    page?: number;
    /**
     * 分页大小
     */
    pagesize?: number;
  }

  // 获取越权取用预警列表查询的响应
  export interface OvertakeListResponse {
    /**
     * 响应体
     */
    data: {
      page: number;
      /** 分页大小 */
      pagesize: number;
      /** 总条数 */
      total: number;
      /** 预警项列表 */
      items: {
        /** 主键ID */
        id: number;
        /** 耗材名称 */
        name: string;
        /** 耗材子编码 */
        code: string;
        /** 规格型号 */
        spec: string;
        /** 品牌 */
        brand: string;
        /** 单位 */
        unit: string;
        /** 唯一码 */
        rfid: string;
        /** 批号 */
        batch: string;
        /** 越权类型 */
        overtakeType: string;
        /** 用户ID */
        userID: number;
        /** 处理方式 */
        handlingMethod: HandlingMethod;
        /** 用户信息 */
        user: {
          /** 用户姓名 */
          name: string;
        };
      }[];
    };
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }

  /**
   * 处理方式，negotiateReturn-协商退回， thisTimeAllowed - 本次允许
   */
  export enum HandlingMethod {
    NegotiateReturn = 'negotiateReturn',
    AllowThisTime = 'thisTimeAllowed '
  }

  // 越权取用预警处理提交参数
  export interface OvertakeListHandleParams {
    /**
     * thisTimeAllowed-本次允许；negotiateReturn- 协商退回
     */
    handlingMethod: string;
    /**
     * ID，ID 编号
     */
    id: number;
  }

  // 越权取用预警处理提交的响应
  export interface OvertakeListHandleResponse {
    /**
     * 响应体
     */
    data: null | string;
    /** 响应消息 */
    message: string;
    /** 状态码 */
    status: number;
  }
}
