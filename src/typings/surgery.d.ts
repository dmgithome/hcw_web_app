

declare namespace SurgeryManagement {
    export interface SurgeryAndPatientList {
        /**
         * 手术说明
         */
        comment: string;
        /**
         * 患者性别
         */
        patientGender: string;
        /**
         * 患者id
         */
        patientId: string;
        /**
         * 患者姓名
         */
        patientName: string;
        /**
         * 手术编号
         */
        surgeryCode: string;
        /**
         * 手术表id
         */
        surgeryId: string;
        /**
         * 手术名称
         */
        surgeryName: string;
        /**
         * 手术时间
         */
        surgeryTime: string;
    }
}
