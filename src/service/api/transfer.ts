import { request } from '../request';

/** RFID 扫描预览入参 */
export interface TransferPreviewByRfidParams {
  rfid: string;
  to_location_id: string | number;
  current_transfer_from_location_id?: string | number | null;
}

/** 条码扫描预览入参 */
export interface TransferPreviewByBarcodeParams {
  barcode: string;
  to_location_id: string | number;
  current_transfer_from_location_id?: string | number | null;
}

/** 提交 PDA 移库入参 */
export interface SubmitTransferFromPdaParams {
  from_location_id: string | number;
  to_location_id: string | number;
  rfid_list: string[];
  reason?: string;
  operator_id: number;
  device_id?: string;
}

/** RFID 预览移库耗材 */
export function previewTransferByRfidApi(params: TransferPreviewByRfidParams) {
  return request.post<any>('/api/transfer/preview_by_rfid', params);
}

/** 条码预览移库耗材 */
export function previewTransferByBarcodeApi(params: TransferPreviewByBarcodeParams) {
  return request.post<any>('/api/transfer/preview_by_barcode', params);
}

/** 提交 PDA 移库 */
export function submitTransferFromPdaApi(params: SubmitTransferFromPdaParams) {
  return request.post<any>('/api/transfer/submit_from_pda', params);
}

/** 移库记录列表（简易版） */
export function getTransferListApi(params: {
  fromDate?: string;
  toDate?: string;
  fromLocationId?: string | number;
  toLocationId?: string | number;
  page?: number;
  pagesize?: number;
}) {
  return request.get<any>('/api/transfer/list', { params });
}

/** 移库明细查询 */
export function getTransferDetailApi(orderNo: string) {
  return request.get<any>('/api/transfer/detail', { params: { order_no: orderNo } });
}
