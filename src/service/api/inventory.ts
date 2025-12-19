import { adapter } from '~/src/utils';
import { request } from '../request';
import { adapterOfFetchInventoryList } from './inventory.adapter';

type responseType = { items: Array<any>; page: number; pagesize: number; total: number };

/* 查询库存信息列表（分页） */
/* 按照耗材子编码、批号和唯一码展示 */
export const fetchInventoryList = async (data: InventoryManagement.InventorySearchParams) => {
  const response = await request.post<responseType>('/api/stock/getInventoryInfoList', data);

  return adapter(adapterOfFetchInventoryList, response);
};

/** 导出库存信息（Excel/CSV），导出条件与列表查询保持一致，最多 5 万条 */
export const exportInventoryListExcel = async (data: InventoryManagement.InventorySearchParams) => {
  const pageSizeForExport = 1000; // 后端单页最大1000，导出时固定使用
  const basePayload: InventoryManagement.InventorySearchParams = {
    ...data,
    page: 1,
    pagesize: pageSizeForExport
  } as any;

  // 先拉第一页，获取 total 和实际 pagesize
  const firstResult = await fetchInventoryList(basePayload as any);
  const firstPageItems = firstResult.data?.items ?? [];
  const total = firstResult.data?.total ?? 0;
  const pageSize = firstResult.data?.pagesize ?? pageSizeForExport;

  if (!firstPageItems.length || !total) {
    // 当前筛选条件下没有任何记录时，不生成空文件
    // eslint-disable-next-line no-console
    console.warn('[库存查询导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  const maxRows = 50000;
  const effectiveTotal = Math.min(total, maxRows);
  const totalPages = Math.ceil(effectiveTotal / pageSize);

  const allItems: InventoryManagement.InventoryTableColumn[] = [...firstPageItems];

  // 若有多页，继续按页拉取直到达到有效总数或页数上限
  for (let page = 2; page <= totalPages; page++) {
    const pageResult = await fetchInventoryList({ ...basePayload, page } as any);
    const pageItems = pageResult.data?.items ?? [];
    if (!pageItems.length) break;
    allItems.push(...pageItems);
    if (allItems.length >= effectiveTotal) break;
  }

  const tableData = allItems.slice(0, effectiveTotal);

  // 构造 CSV 表头与数据行（导出 InventoryTableColumn 的全字段，以免丢失明细）
  const headers = [
    '序号',
    '存放地点',
    '货柜名称',
    '货柜ID',
    '存放地点ID',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '生产厂家',
    '品牌',
    '单位',
    '库存状态',
    '耗材状态',
    '失效日期',
    '效期状态',
    '近效期天数',
    '生产日期',
    '唯一码',
    '数量',
    '批号',
    '价格',
    '字典ID',
    '主键ID'
  ];

  const escapeCell = (val: unknown, forceText = false) => {
    const s = val == null ? '' : String(val);
    // forceText: 强制作为文本处理（用于长数字如RFID），避免Excel精度丢失
    if (forceText && s) {
      return `"\t${s.replace(/"/g, '""')}"`;
    }
    // 若单元格中包含逗号、引号或换行，则用双引号包裹并转义内部双引号
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const statusLabelMap: Record<string, string> = {
    inStock: '在库',
    taken: '取用',
    consumed: '已消耗',
    usedReturn: '消耗退回'
  };

  // rfid字段索引（从0开始，对应"唯一码"列）
  const rfidColIndex = 17;

  const rows = tableData.map(item => [
    item.index ?? '',
    item.locationName ?? '',
    item.cabinet?.name ?? '',
    item.cabinetID ?? '',
    item.current_location_id ?? '',
    item.code ?? '',
    item.name ?? '',
    item.spec ?? '',
    item.manufacturer ?? '',
    item.brand ?? '',
    item.unit ?? '',
    statusLabelMap[String(item.status)] ?? item.status ?? '',
    (item as any).type ?? '',
    item.expiryDate ?? '',
    item.expiryStatus ?? '',
    item.nearExpiryDays ?? '',
    item.productionDate ?? '',
    item.rfid ?? '',
    item.number ?? '',
    item.batch ?? '',
    item.price ?? '',
    item.dictionaryID ?? '',
    item.id ?? ''
  ]);

  const csvLines = [headers, ...rows].map(cols =>
    cols.map((cell: unknown, idx: number) => escapeCell(cell, idx === rfidColIndex)).join(',')
  );
  // Excel 兼容：在 UTF-8 文本前添加 BOM
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const MM = pad(now.getMinutes());
  const SS = pad(now.getSeconds());
  const filename = `库存查询_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

  const url = window.URL || (window as any).webkitURL;
  const downloadUrl = url.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    url.revokeObjectURL(downloadUrl);
    document.body.removeChild(a);
  }, 100);
};
