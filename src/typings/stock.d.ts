// 库存相关接口类型定义

// 待入库上架列表接口类型定义
export namespace ApiWarehousingOrder {

    export type Datum = {
        children: DatumChild[];
        // 待上架总数量
        number: number;
        // 订单名称
        orderNo: string;
        shelfedNumber?: number;
    }

    export type DatumChild = {
        children: ChildChild[];
        // 耗材名称，名称
        name: string;
        // 耗材数量
        number: number;
        shelfedNumber?: number;

    }

    export type ChildChild = {
        // 批号
        batch: string;
        // 品牌
        brand: string;
        // 耗材子编码
        code: string;
        // 失效日期
        expiryDate: string;
        // ID，ID 编号
        id: number;
        // 生产厂家
        manufacturer: string;
        // 待上架耗材名称，名称
        name: string;
        // 生产日期
        productionDate: string;
        // 数量
        number: number;
        // 唯一码
        rfid: string;
        // 规格型号
        spec: string;
        isShelfed?: boolean; // 新增字段，用于标记是否已上架

    }

}



// 有单入库相关类型定义
export namespace ManagementSingle {
    // 有单入库耗材信息
    // 有单入库耗材信息
    export type Consumable = {
        // 批号，*
        batch: string;
        // 品牌
        brand: string;
        // 摆放货柜ID，*外键，关联货柜表
        cabinetID: number;
        // 耗材子编码，
        code: string;
        // 失效日期，*
        expiryDate: string;
        // 生产厂家
        manufacturer: string;
        // 耗材名称
        name: string;
        // 数量
        number: number;
        // 价格
        price: null | string;
        // 生产日期，*
        productionDate: string;
        // 唯一码，*
        rfid: string;
        // 规格型号
        spec: string;
        // 单位
        unit: null | string;
    }


}

// 库存盘点相关类型定义
export namespace ManagementInventory {
    // 库存盘点API接口请求参数
    export type InventoryApiParams = {
        // 货柜ID
        cabinetID: number;
        // 货柜名称
        cabinetName: string;
        // 唯一码列表
        rfidList: string[];
    }
    // 校验结果
    export enum ValidateResult {
        Exception = "exception",
        Normal = "normal",
    }

    // 盘点结果状态
    export enum CheckStatus {
        MissingData = "missingData",
        Normal = "normal",
        OverData = "overData",
    }

    export type DetailDatum = {
        // 批号
        batch: string;
        // 品牌
        brand: string;
        // 盘点结果状态
        checkStatus: CheckStatus;
        // 耗材子编码
        code: string;
        // 关联字典ID
        dictionaryID: number;
        id: number;
        // 生产厂家
        manufacturer: string;
        // 耗材名称
        name: string;
        // 价格
        price: null | string;
        // 唯一码
        rfid: string;
        // 规格型号
        spec: string;
        // 单位
        unit: null | string;
    }

    // 盘点结果类型定义

    export type InventoryResult = {
        // 货柜名称
        cabinetName: string;
        // 校验结果详情
        detailData: DetailDatum[];
        // 实盘库存数量
        realStockNum: number;
        // 库存数量
        stockNum: number;
        // 校验结果
        validateResult: ValidateResult;
    }


}

// 取用归还
export namespace ManagementTakeOrReturn {
    // 取用归还耗材信息接口参数定义
    export type consumeOrReturnConsumablesRequestParams = {
        // 用户ID
        userID?: number;
        // 货柜ID
        cabinetID: number;
        // 关门时间
        closeDoorTime?: string;
        // 盘点院内码
        dataList: string[];
        // 开门时间
        openDoorTime?: string;

    }
    interface CommonConsumable {
        // 批号
        batch: string
        // 品牌
        brand: string
        // 耗材子编码
        code: string
        // 失效日期
        expiryDate: string
        id: number
        // 生产厂家
        manufacturer: string
        // 耗材名称
        name: string
        // 生产日期
        productionDate: string
        // 唯一码
        rfid: string
        // 规格型号
        spec: string
    }
    // 取用归还耗材信息接口返回数据定义
    export type consumeOrReturnConsumablesResponseData = {
        // 取用货柜ID
        cabinetID: number
        // 异常数据（已消耗/已退库）
        errorData: CommonConsumable[]
        // 未入库耗材信息
        notInStockData: string[]
        returnList: CommonConsumable[]
        takeList: CommonConsumable[]
    }

    // 创建取用归还日志接口参数定义
    export type createTakeAndReturnLogRequestParams = {
        // 关门时间
        closeDoorTime: string;
        // 开门时间
        openDoorTime: string;
        // 归还耗材列表
        returnList: ReturnList[];
        // 取用耗材列表
        takeList: TakeList[];
        // 用户ID
        userID: number;
    }

    export type ReturnList = {
        // 批号，*
        batch: string;
        // 品牌
        brand: string;
        // 耗材子编码，
        code: string;
        // 失效日期，*
        expiryDate: string;
        id: number;
        // 生产厂家
        manufacturer: string;
        // 耗材名称
        name: string;
        // 价格
        price?: null | string;
        // 生产日期，*
        productionDate: string;
        // 唯一码，*
        rfid: string;
        // 规格型号
        spec: string;
    }

    export type TakeList = {
        // 批号，*
        batch: string;
        // 品牌
        brand: string;
        // 耗材子编码，
        code: string;
        // 失效日期，*
        expiryDate: string;
        id: number;
        // 生产厂家
        manufacturer: string;
        // 耗材名称
        name: string;
        // 价格
        price?: null | string;
        // 生产日期，*
        productionDate: string;
        // 唯一码，*
        rfid: string;
        // 规格型号
        spec: string;
    }

    interface Consumable {
        id: number,
        rfid: string,
        batch: string,
        expiryDate: string,
        productionDate: string,
        code: string,
        name: string,
        spec: string,
        manufacturer: string,
        brand: string,

    }

    interface TakeAndReturnResponse {
        cabinetID?: number; // 取用货柜ID
        cabinetName?: string; // 取用货柜名称
        errorData: Consumable[]; // 异常数据（已消耗/已退库）
        notInStockData: string[]; // 未入库耗材信息
        returnList: Consumable[]; // 归还耗材列表
        takeList: Consumable[]; // 取用耗材列表
        timeStamp?: string; // 时间戳
        userID?: number | string; // 用户ID
        userName?: string; // 用户姓名
        openDoorTime?: string; // 开门时间
        closeDoorTime?: string; // 关门时间
    }

    interface scanConsumable {
        id: number,
        rfid: string,
        batch: string,
        expiryDate: string,
        productionDate: string,
        code: string,
        name: string,
        spec: string,
        manufacturer: string,
        brand: string,
        cabinetID: number,
        cabinetName: string
    }

    interface scanTakeAndReturnResponse {
        errorData: string[]; // 异常数据（已消耗/已退库）
        notInStockData: string[]; // 未入库耗材信息
        returnList: scanConsumable[]; // 归还耗材列表
        takeList: scanConsumable[]; // 取用耗材列表
    }

    // 根据时间获取当日所有取用归还操作记录（分页）查询参数
    export interface previousDateTakeAndReturnListSearchParams {
        /**
         * 当前页码
         */
        page: number;
        /**
         * 分页大小
         */
        pagesize: number;
        /**
         * 前一天日期
         */
        previousDate: string;
    }

    // 根据时间获取当日所有取用归还操作记录（分页）查询响应内容
    export interface previousDateTakeAndReturnListResponse {
        /** 
         * 响应体
         */
        data: {
            /** 表单ID，前一日取用归还记录的表的ID */
            id: number;
            /** 当前页码 */
            page: number;
            /** 分页大小 */
            pagesize: number;
            /** 总条数 */
            total: number;
            /**
             * 归还种数
             */
            returnNum: number;
            /**
             * 取用种数
             */
            takeNum: number;
            /** 列表 */
            items: {
                /**
                 * 批号
                 */
                batch: string;
                /**
                 * 耗材子编码
                 */
                code: string;
                /**
                 * 失效日期
                 */
                expiryDate: string;
                /**
                 * 入库时间
                 */
                inboundTime: string;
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
                number: string;
                /**
                 * 操作类型，take-取用；
                 * return-归还
                 */
                operationType: string;
                /**
                 * 规格型号
                 */
                spec: string;
                /**
                 * 单位
                 */
                unit: string;
                /**
                 * 操作人姓名
                 */
                userName: string;
            }[];
        };
        /** 响应消息 */
        message: string;
        /** 状态码 */
        status: number;

    }

    // 创建取用归还确认操作记录请求参数
    export interface confirmOrDenyTakeAndReturnParams {
        /**
         * 表单ID，前一日取用归还记录的表的ID
         */
        id: number;
        /**
         * 是否有异议，0-否；1-是
         */
        isObjection: boolean;
        /**
         * 签字确认图片 - Base64编码格式
         * 格式：data:image/[jpeg|png|gif];base64,[base64数据]
         */
        signImage?: null | string;
        /**
         * 确认人ID
         */
        userID: number;
    }






}


// 退库相关接口定义


declare namespace ManagementOutbound {
    //获取（有单）退库单信息接口返回数据定义
    export type hasOrderReturnDetailResponse = {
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
         * 退库单创建时间
         */
        create_At: string;
        /**
         * 退库单号
         */
        orderNo: string;
        /**
         * 退回仓库
         */
        warehouse: string;
        /** 退库单列表 */
        items: {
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
            unit: null | string;
        }[];


    }

    //提交有单退库请求参数定义
    export type HasOrderReturnParams = {
        /**
         * 退库单号
         */
        orderNo: string;
        /**
         * 退库类型，hasOrder-有单
         */
        type: string;
        /**
         * 退库人ID
         */
        userID: number;
        /**
         * 退库单物品列表
         */
        items: {
            /**
             * 摆放货柜ID，*外键，关联货柜表
             */
            cabinetID: number;
            /**
             * id!=0
             */
            id: number;
            /**
             * 数量
             */
            number: number;
            /**
             * 唯一码，*
             */
            rfid: string;
        }[];

    }




}
