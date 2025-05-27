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

//记录查询（取用、归还、入库、退库、申领、唯一码追溯）
declare namespace RecordManagement {
	/** 查询归还记录信息列表（分页） */
	//归还记录查询参数
	export interface InboundRecordSearchParams {
    /**
     * 查询货柜
     */
    cabinetId?: string;
    /**
     * 日期范围
     */
    date?: string[];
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
    recordOrderNumber?: string;
    /**
     * 查询类型
     */
    type?: string;
    /**
     * 操作人名称
     */
    userID?: number;
		}
	
/** 查询取用记录信息列表（分页） */
	//取用记录查询参数
	export interface OutboundRecordSearchParams {
    /**
     * 货柜id
     */
    cabinetId?: null | string;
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
		Return = "return",// 归还
		Take = "take",// 取用
		Auto = "auto",
		Manual = "manual",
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
					[property: string]: any;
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
					[property: string]: any;
				};
				[property: string]: any;
			}[];
			/** 当前页码 */
			page: number;
			/** 每页条数 */
			pagesize: number;
			/** 总记录数 */
			total: number;
			[property: string]: any;
		};
		/** 响应消息 */
		message: string;
		/** 状态码 */
		status: number;
		[property: string]: any;
	}

/** 根据归还/取用订单ID获取归还/取用记录详情列表（分页） */
	//归还/取用订单ID获取归还记录详情查询参数
	export interface InboundOrOutboundRecordDetailSearchParams {
    /**
     * 取用/归还记录订单ID
     */
    ID?: number;
    /**
     * 操作类型
     */
    type?: Type;
    [property: string]: any;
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
			[property: string]: any;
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
			
		}



	/** 查询入库/退库记录信息列表（分页） */
	//入库/退库记录查询参数
	export interface InboundOrReturnRecordSearchParams {
    /**
     * 货柜ID
     */
    cabinetID?: number | null;
	/**
     * 耗材子编码
     */
	code: string;
    /**
     * 申领日期范围
     */
    date: string[];
	/**
     * 耗材名称，名称
     */
	name: string;
    /**
     * 查询类型，inbound - 入库；return - 退库
     */
    operationType: string;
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
    type?: Type;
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
					[property: string]: any;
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
					[property: string]: any;
				};
				/** 操作用户ID */
				userID: number;
				[property: string]: any;
			}[];
			/** 当前页码 */
			page: number;
			/** 分页大小 */
			pagesize: number;
			/** 总条数 */
			total: number;
			[property: string]: any;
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
		[property: string]: any;
	}
/**
 * 类型，hasOrder-有单；noOrder - 无单
 */
export enum OrderType {
    HasOrder = "hasOrder",
    NoOrder = "noOrder",
}

	
	//根据入库/退库单ID获取入库/退库记录详情查询参数
	export interface InboundOrReturnOrderDetailSearchParams {
    /**
     * 退库单ID
     */
    ID: number;
    /**
     * 操作类型
     */
    operationType?: OperationType;
    [property: string]: any;
		}

		/**
 * 操作类型
 */
export enum OperationType {
    Inbound = "inbound",
    Return = "return",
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
			[property: string]: any;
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
			[property: string]: any;
		}

		/** 
		 * 退库货柜
		 */
		interface Cabinet {
			/** 
			 * 退库货柜名称
			 */
			name: string;
			[property: string]: any;
		}





	// 获取申领单
	export interface ApplicationOrderSearchParams {
		/** 
		 * 唯一码
		 */
		date: string;
		/**
		 * 申领单号
		 */
		orderNo: string;
		/**
		 * 当前页码
		 */
		page: number;
		/**
		 * 分页大小
		 */
		pagesize: number;
		/**
		 * 申领类型
		 */
		type: Type;
		/**
		 * 申领人ID
		 */
		userID: number;		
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
				/** ID，ID 编号 */
				id: number;
				/** 申领数量 */
				number: number;
				/** 备注 */
				remark: string;
				/** 申领结果，true - 成功；false - 失败 */
				result: boolean;
				/** 申领结果注释，填写申领失败的原因 */
				resultComment: string;
				/** 申领类型，manual -手动申领；auto - 自动申领 */
				type: Type;
				/** 申领人ID */
				userID: number;
				/** 申领人名称 */
				userName: string;
				[property: string]: any;
			}[];
			/** 当前页码 */
			page: number;
			/** 分页大小 */
			pagesize: number;
			/** 总条数 */
			total: number;
			[property: string]: any;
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
		[property: string]: any;
	}

	//根据申领单ID获取申领详情搜索参数
	export interface ApplicationOrderRecordSearchParams {
    /**
     * ID，ID 编号
     */
    id?: number;
    [property: string]: any;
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
			[property: string]: any;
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


	//唯一码追溯搜索参数
	export interface searchByrfidSearchParams {
		/** 
		 * 唯一码
		 */
		rfid?: string;
		[property: string]: any;
	}

	// 唯一码查询表格
	export interface searchByrfidTableColumn {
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
				[property: string]: any;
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
			[property: string]: any;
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
		[property: string]: any;
	}













}

