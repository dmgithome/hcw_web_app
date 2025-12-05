import { request } from '../request';

export interface LocationItem {
  id: string;
  name: string;
  type?: string | null;
  is_active: boolean;
  is_default_inbound_return?: boolean;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface LocationListResponse {
  items: LocationItem[];
  total?: number;
}

export function listLocations(params?: {
  keyword?: string;
  is_active?: 0 | 1 | 'all';
  page?: number;
  pagesize?: number;
}) {
  return request.get<{ data?: LocationListResponse | LocationItem[]; items?: LocationItem[] }>('/api/locations/list', {
    params
  });
}

export function createLocation(body: { name: string; type?: string; is_active?: boolean; description?: string }) {
  // 兼容后端 create 接口：/api/locations/create，id 自动生成
  return request.post('/api/locations/create', body);
}

export function updateLocation(
  id: string,
  body: Partial<{ name: string; type: string; is_active: boolean; description: string }>
) {
  // 兼容后端 update 接口：/api/locations/update，要求 body 带 id
  return request.put(`/api/locations/update`, { id, ...body });
}

/**
 * 切换状态：POST /api/locations/status?id=...&is_active=0|1
 */
export function patchLocationStatus(id: string, is_active: boolean) {
  return request.post(`/api/locations/status`, undefined, { params: { id, is_active: is_active ? 1 : 0 } });
}

/** 设置/取消 全局唯一的默认入库/归还地点 */
export function setDefaultLocation(body: { location_id: string; enabled: boolean }) {
  return request.post(`/api/locations/set_default`, body);
}

/** 获取当前默认入库/归还地点（若无则返回 null） */
export function getDefaultLocation() {
  return request.get<{ id: string; name: string } | null>(`/api/locations/default`);
}
