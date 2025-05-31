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