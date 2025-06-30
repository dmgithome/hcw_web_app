declare namespace CabinetHomeInfo {

    interface CabinetInfo {
        data: {
            /** 库存预警 */      
            inventoryAlert: {
                /** 耗材种数 */
                consumableTypeCount: number;
            };
            /** 近效期提醒 */
            nearExpiryAlert: {
                /** 耗材种数 */
                consumableTypeCount: number;
                /** 总计 */
                totalNum: number;
            };
            /** 今日入库 */
            todayInbound: {
                /** 耗材种数 */
                consumableTypeCount: number;
                /** 金额 */
                price: number;
                /** 总计 */
                totalNum: number;
            };
            /** 今日出库 */
            todayOutbound: {
                /** 耗材总数 */
                consumableTypeCount: number;
                /** 金额 */
                price: number;
                /** 总计 */
                totalNum: number;
            };
            /** 耗材展示 */   
                items:{
                    /** 耗材名称 */
                    name: string;
                    /** 耗材数量 */
                    number: number;
                    /** 耗材图片 */
                    picture: any[] | boolean | number | number | { [key: string]: any } | null | string;
                    /** 耗材单位 */
                    unit: string;
                };
        }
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

}