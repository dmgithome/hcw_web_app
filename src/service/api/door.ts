import { request } from '../request';

// 开门
export const openDoor = (deviceId: string) => {
  return request.post(`/api/door/openDoor?IP=${deviceId}`);
};

// 高频 -落锁 /highFrequencyUnlock
export const highFrequencyUnlock = (IP: string) => {
  return request.post(`/api/inventory/highFrequencyUnlock`, { IP });
};

// 高频 -落锁 /highFrequencyUnlock
export const highFrequencyLock = (IP: string) => {
  return request.post(`/api/inventory/highFrequencyLock`, { IP });
};
