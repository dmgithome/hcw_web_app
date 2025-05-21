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
	//耗材子编码、批号和唯一码展示
	export  interface InventoryList {
		page: number; // 页码
		pagesize: number; // 每页条数
		code: string; // 耗材子编码
		name: string; // 耗材名称
		spec: string; // 规格
		manufacturer: string; // 厂家
		batch: string; // 批号
		brand: string; // 品牌
		type: string; // 类型
		expiryDateRange: string; // 有效期范围
		uniqueCode: string; // 唯一码
		total: number; // 总条数
	}
}
