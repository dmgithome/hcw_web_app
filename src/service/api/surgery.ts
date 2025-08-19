import { request } from '../request';


//获取手术与患者信息列表
export const getSurgeryAndPatientList = () => {
    return request.get<SurgeryManagement.SurgeryAndPatientList>("/api/surgery/getSurgeryList");
}
