declare namespace CabinetManagement {

    // 货柜信息
    interface CabinetParams {
        // 货柜组ID
        cabinetGroup: CabinetGroup;
        // ID，ID 编号
        id: number;
        // IP地址
        ipAddress: string;
        // Mac地址
        macAddress: string;
        // 货柜名称
        name: string;
        // 状态，online-在线，offline-离线
        status: "online" | "offline";
        // 类型，main-主柜，secondary-副柜
        type: "main" | "secondary";
    }
    /**
     * 货柜组信息
     */
    export interface CabinetGroup {
        /**
         * ID，ID 编号
         */
        id: number;
        /**
         * 耗材名称，名称
         */
        name: string;
    }

    //获取货柜信息（下拉选择）
    interface CabinetSelectData {
        label: string;// 货柜名称
        value: number;//货柜ID
    }


    // 批量添加货柜接口参数
    export interface CabinetList {
        // 货柜组ID
        cabinetGroupID: number;
        // IP地址
        ipAddress: string;
        // Mac地址
        macAddress: string;
        // 货柜名称
        name: string;
        // 状态，online-在线，offline-离线
        status: Status;
    }
    // 货柜状态，online-在线，offline-离线
    export enum Status {
        Offline = "offline",
        Online = "online",
    }

}