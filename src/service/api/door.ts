import { request } from "../request";


// 开门
export const openDoor = (deviceId: string) => {
    return request.post(`/api/door/openDoor?IP=${deviceId}`);
}