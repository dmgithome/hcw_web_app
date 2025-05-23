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
	/** 更新系统设置 */
	export interface updateSystemSetting {
		noOperationExitLoginWaitTime?: number; // 无操作退出登录等待时间
		stockInventoryCycle?: number; // 库存盘点轮次
		reportCabinetDataInterval?: number; // 上报货柜数据间隔
		isEnableInStationMessage?: boolean; // 是否启用站内消息
		isEnableScheduledRestart?: boolean; // 是否启用定时重启
		restartTime?: string; // 每日重启时间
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

		onShelfInboundMethod: BoundMethod;//上架入库方式
		
		outboundMethod: BoundMethod;//退库方式

		setTakeUnconsumedPromptTime: number;//设置取用未消费提示时间
	}
	
	/**
	 * 上架入库方式，hasOrder -有单入库；noOrder - 无单入库
	 *
	 * 退库方式，hasOrder -有单入库；noOrder - 无单入库
	 */
	export enum BoundMethod {
		HasOrder = "hasOrder",
		NoOrder = "noOrder",
	}
}