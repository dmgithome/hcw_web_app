import { request } from "../request";


// 开门
export const openDoor = (deviceId: string) => {
    return request.get(`/api/door/open?IP=${deviceId}`);
}