<template>
  <div class="p-4">
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFields"
      class="transparent-card"
      @search="handleSearch"
      @reset="handleReset"
    />

    <div class="mt-4 transparent-table">
      <n-data-table
        :columns="columns"
        :data="tableData"
        :loading="loading"
        :virtual-scroll="true"
        :max-height="'70vh'"
      />
    </div>

    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />

    <!-- 移库明细抽屉 -->
    <n-drawer v-model:show="showDetailDrawer" style="width: 100%" placement="right" :auto-focus="false">
      <n-drawer-content>
        <template #header>
          <div class="flex items-center gap-4">
            <img
              src="/highvalue/returnhome.png"
              style="width: 48px; height: 48px; cursor: pointer"
              @click="showDetailDrawer = false"
            />
            <span class="text-lg font-semibold">移库单详情</span>
            <n-tag type="success" size="small" round>已完成</n-tag>
          </div>
        </template>

        <div v-if="currentDetail" class="detail-content">
          <n-collapse :default-expanded-names="['order-info']" class="mb-4">
            <n-collapse-item title="移库单信息" name="order-info">
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">移库单号</span>
                  <span class="info-value highlight">{{ currentDetail.orderNo || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">源中心库</span>
                  <span class="info-value">
                    {{ currentDetail.from_location_name || locationName(currentDetail.from_location_id) }}
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">目标中心库</span>
                  <span class="info-value">
                    {{ currentDetail.to_location_name || locationName(currentDetail.to_location_id) }}
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">移库原因</span>
                  <span class="info-value">{{ currentDetail.reason || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">操作人</span>
                  <span class="info-value">
                    {{ currentDetail.created_by_name || userName(currentDetail.created_by) }}
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">创建时间</span>
                  <span class="info-value">{{ currentDetail.created_at || '-' }}</span>
                </div>
              </div>
            </n-collapse-item>
          </n-collapse>

          <n-card size="small" title="移库明细">
            <template #header-extra>
              <n-input
                v-model:value="detailKeyword"
                size="small"
                placeholder="搜索名称/编码/RFID"
                clearable
                style="width: 200px"
              />
            </template>
            <n-data-table
              :loading="detailLoading"
              :columns="detailColumns"
              :data="filteredDetailItems"
              :virtual-scroll="true"
              :max-height="'50vh'"
            />
          </n-card>
        </div>

        <template #footer>
          <div class="flex items-center justify-between w-full">
            <span class="text-sm" style="color: rgba(255, 255, 255, 0.6)">
              共
              <span style="color: #2080f0; font-weight: 600; font-size: 16px">{{ detailItems.length }}</span>
              件耗材
            </span>
            <n-button @click="showDetailDrawer = false">关闭</n-button>
          </div>
        </template>
      </n-drawer-content>
    </n-drawer>
  </div>
</template>

<script setup lang="tsx">
import { ref, onMounted, h, computed } from 'vue';
import { NButton, NTag, NDrawer, NDrawerContent, NCard, NCollapse, NCollapseItem, useMessage } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import dayjs from 'dayjs';
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { createTableHeader } from '@/composables/table-header';
import { getTransferListApi, getTransferDetailApi } from '@/service/api/transfer';
import { request } from '@/service/request';
import { fetchUserSelectData } from '@/service/api/system';

const message = useMessage();

type DateRange = [number, number] | null;

interface SearchParams {
  dateRange: DateRange;
  fromLocationId?: string;
  toLocationId?: string;
}

const searchParams = ref<SearchParams>({
  dateRange: null,
  fromLocationId: undefined,
  toLocationId: undefined
});

const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const locMap = ref<Record<string, string>>({});
const usrMap = ref<Record<string, string>>({});
const locationOptions = ref<{ label: string; value: string }[]>([]);

const locationName = (id?: number | string) => (id && locMap.value[String(id)]) || (id ? `#${id}` : '-');
const userName = (id?: number | string) => (id && usrMap.value[String(id)]) || (id ? `#${id}` : '-');

const headerFields = computed(() => [
  { label: '日期范围', prop: 'dateRange', type: 'daterange', lg: 6 },
  {
    label: '源中心库',
    prop: 'fromLocationId',
    type: 'select',
    options: [{ label: '全部', value: '' }, ...locationOptions.value],
    filterable: true,
    lg: 3
  },
  {
    label: '目标中心库',
    prop: 'toLocationId',
    type: 'select',
    options: [{ label: '全部', value: '' }, ...locationOptions.value],
    filterable: true,
    lg: 3
  }
]);

type TransferRow = {
  id: number;
  orderNo: string;
  from_location_id: number;
  to_location_id: number;
  reason?: string;
  source_type?: string;
  status?: string;
  created_by?: number;
  device_id?: string;
  created_at?: string;
};

const tableData = ref<TransferRow[]>([]);
const loading = ref(false);

const columns: DataTableColumns<TransferRow> = [
  {
    title: () => createTableHeader('移库单号'),
    key: 'orderNo',
    width: 180,
    render: row => h('span', { style: 'font-family: monospace; font-weight: 600; color: #18a058;' }, row.orderNo || '-')
  },
  {
    title: () => createTableHeader('源中心库'),
    key: 'from_location_id',
    width: 140,
    render: row => locationName(row.from_location_id)
  },
  {
    title: () => createTableHeader('目标中心库'),
    key: 'to_location_id',
    width: 140,
    render: row => locationName(row.to_location_id)
  },
  {
    title: () => createTableHeader('移库原因'),
    key: 'reason',
    width: 120,
    ellipsis: { tooltip: true },
    render: row => row.reason || '-'
  },
  {
    title: () => createTableHeader('状态'),
    key: 'status',
    width: 90,
    render: () => h(NTag, { type: 'success', size: 'small', round: true }, { default: () => '已完成' })
  },
  {
    title: () => createTableHeader('操作人'),
    key: 'created_by',
    width: 100,
    render: row => userName(row.created_by)
  },
  {
    title: () => createTableHeader('创建时间'),
    key: 'created_at',
    width: 160
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    width: 100,
    fixed: 'right',
    render: row =>
      h(
        NButton,
        { size: 'small', type: 'primary', tertiary: true, onClick: () => handleViewDetail(row) },
        { default: () => '查看明细' }
      )
  }
];

const showDetailDrawer = ref(false);
const currentDetail = ref<any>(null);
const detailItems = ref<any[]>([]);
const detailLoading = ref(false);
const detailKeyword = ref('');

const filteredDetailItems = computed(() => {
  if (!detailKeyword.value.trim()) return detailItems.value;
  const kw = detailKeyword.value.trim().toLowerCase();
  return detailItems.value.filter(
    item =>
      (item.name && item.name.toLowerCase().includes(kw)) ||
      (item.code && item.code.toLowerCase().includes(kw)) ||
      (item.rfid && item.rfid.toLowerCase().includes(kw))
  );
});

const detailColumns: DataTableColumns<any> = [
  { title: () => createTableHeader('序号'), key: 'index', width: 60, render: (_, i) => i + 1 },
  { title: () => createTableHeader('RFID'), key: 'rfid', width: 160, ellipsis: { tooltip: true } },
  { title: () => createTableHeader('耗材编码'), key: 'code', width: 120 },
  { title: () => createTableHeader('耗材名称'), key: 'name', width: 150, ellipsis: { tooltip: true } },
  { title: () => createTableHeader('规格型号'), key: 'spec', width: 120, ellipsis: { tooltip: true } },
  { title: () => createTableHeader('单位'), key: 'unit', width: 70, render: row => row.unit || '-' },
  { title: () => createTableHeader('批号'), key: 'batch', width: 100, render: row => row.batch || '-' },
  {
    title: () => createTableHeader('生产厂家'),
    key: 'manufacturer',
    width: 150,
    ellipsis: { tooltip: true },
    render: row => row.manufacturer || '-'
  },
  {
    title: () => createTableHeader('生产日期'),
    key: 'productionDate',
    width: 110,
    render: row => row.productionDate || '-'
  },
  { title: () => createTableHeader('有效期'), key: 'expiryDate', width: 110, render: row => row.expiryDate || '-' }
];

async function handleViewDetail(row: TransferRow) {
  currentDetail.value = row;
  detailItems.value = [];
  detailKeyword.value = '';
  showDetailDrawer.value = true;
  detailLoading.value = true;

  try {
    const resp: any = await getTransferDetailApi(row.orderNo);
    if (!resp || resp.status !== 200) {
      if (resp?.message) {
        message.error(String(resp.message));
      }
      return;
    }
    const data = resp.data || {};
    if (data.orderNo) {
      currentDetail.value = { ...row, ...data };
    }
    let items: any[] = [];
    if (Array.isArray(data.items)) {
      items = data.items;
    } else if (Array.isArray(data.details)) {
      items = data.details;
    }
    detailItems.value = items;
  } catch (e) {
    console.error('获取移库明细失败:', e);
    message.error('获取移库明细失败');
  } finally {
    detailLoading.value = false;
  }
}

function buildQueryParams() {
  const params: any = {
    page: pagination.value.currentPage,
    pagesize: pagination.value.pageSize
  };
  const [start, end] = searchParams.value.dateRange || [];
  if (start && end) {
    params.fromDate = dayjs(start).format('YYYY-MM-DD');
    params.toDate = dayjs(end).format('YYYY-MM-DD');
  }
  if (searchParams.value.fromLocationId) {
    params.fromLocationId = searchParams.value.fromLocationId;
  }
  if (searchParams.value.toLocationId) {
    params.toLocationId = searchParams.value.toLocationId;
  }
  return params;
}

async function fetchList() {
  loading.value = true;
  try {
    const resp: any = await getTransferListApi(buildQueryParams());
    if (!resp || resp.status !== 200) {
      tableData.value = [];
      pagination.value.totalItems = 0;
      if (resp && resp.message) {
        message.error(String(resp.message));
      }
      return;
    }
    const pageData = resp.data || {};
    let items: TransferRow[] = [];
    if (Array.isArray(pageData.items)) {
      items = pageData.items;
    } else if (Array.isArray(pageData.data)) {
      items = pageData.data;
    }
    tableData.value = items;
    pagination.value.totalItems = Number(pageData.total ?? items.length ?? 0);
  } catch (e) {
    console.error('获取移库记录失败:', e);
    tableData.value = [];
    pagination.value.totalItems = 0;
    message.error('获取移库记录失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  pagination.value.currentPage = 1;
  fetchList();
}

function handleReset() {
  searchParams.value = {
    dateRange: null,
    fromLocationId: undefined,
    toLocationId: undefined
  };
  pagination.value.currentPage = 1;
  fetchList();
}

function handlePageChange(page: number) {
  pagination.value.currentPage = page;
  fetchList();
}

onMounted(async () => {
  try {
    const [locRes, usrRes] = await Promise.all([
      request.get<{ items: { id: string | number; name: string }[] }>('/api/locations/list'),
      fetchUserSelectData()
    ]);
    const litems = (locRes?.data?.items || []) as { id: string | number; name: string }[];
    locMap.value = litems.reduce(
      (acc, it) => {
        acc[String(it.id)] = it.name;
        return acc;
      },
      {} as Record<string, string>
    );
    locationOptions.value = litems.map(it => ({ label: it.name, value: String(it.id) }));

    const uitems = ((usrRes as any)?.data || []) as { label: string; value: number }[];
    usrMap.value = uitems.reduce(
      (acc, it) => {
        acc[String(it.value)] = it.label;
        return acc;
      },
      {} as Record<string, string>
    );
  } catch (e) {
    console.warn('字典加载失败:', e);
  }
  fetchList();
});
</script>

<style scoped>
.detail-content {
  padding: 16px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.info-value {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.info-value.highlight {
  font-weight: 600;
  color: #18a058;
  font-family: monospace;
}
</style>
