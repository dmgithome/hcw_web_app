// 后端接口返回的数据类型

/** 后端返回的用户权益相关类型 */
declare namespace ApiAuth {
	/** 返回的token和刷新token */
	interface Token {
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
		gender: "0" | "1" | null;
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
		userStatus: "1" | "2" | "3" | "4" | null;
	}
}

/** 库存查询 */
declare namespace InventoryManagement {
	/** 查询库存信息列表（分页） */
	//库存查询参数
	export interface InventorySearchParams {
		code?: string; // 耗材子编码
		name?: string; // 耗材名称
		spec?: string; // 规格
		manufacturer?: string; // 厂家
		batch?: string; // 批号
		brand?: string; // 品牌
		type?: string; // 类型
		expiryDateRange: number | null; // 有效期范围
		rfid?: string; // 唯一码
		total?: number; // 总条数
		page: number; // 页码
		searchType?: string; // 搜索类型
		pagesize: number; // 每页条数
	}
	export interface Cabinet {
		name: string;// 货柜名称
	}

	export enum Type {
		Spd系统已停用 = "spd系统已停用",
		效期预警 = "效期预警",
		正常 = "正常",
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
		dictionaryID: number; // 关联所有字典ID，外键
		expiryDate?: string; // 失效日期，*
		expiryStatus: string; // 效期状态，* nearExpire-近效期；expired -已过期；normal - 正常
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
		noOperationExitLoginWaitTime: number; // 无操作退出登录等待时间
		stockInventoryCycle: number; // 库存盘点轮次
		reportCabinetDataInterval: number; // 上报货柜数据间隔
		isEnableInStationMessage: boolean; // 是否启用站内消息
		isEnableScheduledRestart: boolean; // 是否启用定时重启
		restartTime: string; // 每日重启时间
	}

	//获取 接口管理列表
	export interface getInterfaceInfoList {
		index?: number; // 序号
		key?: number; // 主键ID
		id: number;//ID编号，ID 编号
		interfaceChineseName: string;//接口中文名称
		interfaceName: string;//接口名
		status: Status;//状态，enable - 启用；stop - 停用
		type: Type;//接口类型，spd- spd接口；account-账号；password - 密码，other -其他；spdAddress - spd服务器地址
		value: string;//值
		page: number; // 页码
		pagesize: number; // 每页条数
		total?: number; // 总条数
	}	
	export interface getInterfaceInfoResponse {
		status: number;
		message: string;
		data: getInterfaceInfoList[];
	}	
	 //状态，enable - 启用；stop - 停用
	export enum Status {
		Enable = "enable",
		Stop = "stop",
	}
	export enum Type {
		Account = "account",
		Other = "other",
		Password = "password",
		Spd = "spd",
		SpdAddress = "spdAddress",
	}
	
	//新增接口
	export interface addInterfaceInfo {
		interfaceChineseName: string;//接口中文名称
		interfaceName: string;//接口名
		status: string;//状态，enable - 启用；stop - 停用
		type: string;//接口类型，spd- spd接口；account-账号；password - 密码，other -其他；spdAddress - spd服务器地址
		value: string;//值
	}
	//编辑接口
	export interface editInterfaceInfo {
		interfaceChineseName: string;//接口中文名称
		interfaceName: string;//接口名
		status: string;//状态，enable - 启用；stop - 停用
		type: string;//接口类型，spd- spd接口；account-账号；password - 密码，other -其他；spdAddress - spd服务器地址
		value: string;//值
		id: number;//ID编号，ID 编号
	}
	//删除接口
	export interface deleteInterfaceInfo {
		IDlist: number[];//id列表
	}
	//启用/停用接口
	export interface enableInterfaceInfo {
		id: number;
		status: string;//状态，enable - 启用；stop - 停用

	}



	//获取异常记录参数
	export interface ExceptionRecordSearchParams  {
		page: number;//页码
		pagesize: number;//分页大小
		total?: number; // 总条数
		date?: string[];
	}
	//异常记录列表
	export interface ExceptionRecordList {
		index?: number; // 序号
		key?: number; // 主键ID
		cabinet: Cabinet;//异常柜体ID
		cabinetID: number;//ID，ID 编号
		id: number;
		position: string;//异常位置
		reason: string;//异常原因
		status: string;//异常状态码，待总结
		time: string;//异常时间
		type: Type;//异常类型
	}
	
	export interface Cabinet {
		name: null | string;//货柜名称
	}
	
	/**
	 * 异常类型，networkException -
	 * 网络异常，mqttConnectionException-mqtt连接异常，hardwareCommunicationException-硬件连接异常，spdException-spd
	 * 连接异常
	 */
	export enum Type {
		HardwareCommunicationException = "hardwareCommunicationException",
		MqttConnectionException = "mqttConnectionException",
		NetworkException = "networkException",
		SpdException = "spdException",
	}
}


//库柜设置

declare namespace CabinetManagement {
	/**业务设置列表 */
	export interface BusinessManagement {
		isEnableAutoApplication: boolean;//是否启用自动申请
		isEnableExpiryWarning: boolean;//是否启用有效期预警
		isEnableOverprivilegeWarning: boolean;//是否启用越权预警
		isEnableStockWarning: boolean;//是否启用库存预警
		isEnableTakeUnreturnWarning: boolean;//是否启用取用未归还预警
		isShowInventoryResult: boolean;//是否显示库存结果
		onShelfInboundMethod: string;//上架入库方式
		outboundMethod: string;//退库方式
		setTakeUnconsumedPromptTime: number;//设置取用未消费提示时间
	}
	//耗材字典查询参数
	export interface ConsumablesDictionarySearchParams {
		subCode?: string;//耗材子编码
		name?: string;//耗材名称
		specifiacation?: string;//规格型号
		unit?: string;//单位
		dictionaryStatus?: string;//耗材字典使用状态
		page: number;//页码
		pagesize: number;//每页条数
		total?: number;//总条数

		manufacturer?: string;//生产厂家
		brand?: string;//品牌
		procPkgSpec?: string;//采购包装规格
		procPkgUnit?: string;//采购包装单位
		procPkgUnitNum?: number;//采购包装含量

	}
	//获取所有耗材字典列表
	export interface DictionaryTableColumn {
		id: number;//主键ID
		subCode: string;//耗材子编码
		name: string;//耗材名称
		specifiacation: string;//规格型号
		unit: string;//单位
		manufacturer: string;//生产厂家
		brand: string;//品牌
		procPkgSpec: string;//采购包装规格
		procPkgUnit: string;//采购包装单位
		procPkgUnitNum: number;//采购包装含量
		dictionaryStatus: string;//耗材字典使用状态
	}

	export interface Response {
		data: null | string;//响应替
		message: string;//响应信息
		status: number;//请求状态，200表示请求响应正常； 404: 资源不存在； 401: 用户未登录或token失效；403: 用户已登录但没有权
	}

	//从本地耗材字典中删除耗材信息
	export interface Request {
		idList: number[];//目标ID列表
	}
	export interface IdList {
		code: string;//耗材子编码
		id: number;
	}
}