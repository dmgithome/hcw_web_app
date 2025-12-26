<template>
  <div>
    <record-query-header-v2
      :model="searchParams"
      :fields="headerFieldsV2"
      class="transparent-card"
      @search="search"
      @reset="resetSearch"
    >
      <template #extra-actions>
        <n-button type="primary" @click="refreshTable">刷新</n-button>
      </template>
    </record-query-header-v2>

    <!-- 批量操作区 -->
    <div class="mt-4 mb-2 flex justify-between items-center">
      <n-space>
        <n-button type="success" :disabled="selectedRowKeys.length === 0" @click="handleBatchRestore">
          批量恢复 ({{ selectedRowKeys.length }})
        </n-button>
      </n-space>
    </div>

    <!-- 表格区域 -->
    <div class="mt-2 transparent-table">
      <n-data-table
        :columns="columns"
        :data="tableData"
        :row-key="row => row.id"
        :checked-row-keys="selectedRowKeys"
        :virtual-scroll="true"
        :max-height="'65vh'"
        @update:checked-row-keys="handleCheck"
      />
    </div>

    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NButton, NTag, useMessage, useDialog } from 'naive-ui';
import { useAuthStore } from '@/store';
import { paginateSize } from '@/settings/table-paginate';
import TablePaginate from '@/components/common/table-paginate.vue';
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import { getExclusionRecordsApi, restoreWarehousingOrderApi } from '@/service/api';
import { createTableHeader } from '@/composables/table-header';

const authStore = useAuthStore();
const message = useMessage();
const dialog = useDialog();

// 表格数据（提前定义）
const tableData = ref<WarehousingExclusion.ExclusionRecord[]>([]);

// 搜索参数
const searchParams = ref<{
  orderNo: string | null;
  code: string | null;
  rfid: string | null;
  exclusionType: string | null;
  isRestored: boolean | null;
}>({
  orderNo: null,
  code: null,
  rfid: null,
  exclusionType: null,
  isRestored: null
});

const headerFieldsV2 = ref([
  { label: '订单号', prop: 'orderNo', type: 'input', lg: 3 },
  { label: '耗材子码', prop: 'code', type: 'input', lg: 3 },
  { label: '唯一码', prop: 'rfid', type: 'input', lg: 3 },
  {
    label: '移除维度',
    prop: 'exclusionType',
    type: 'select',
    options: [
      { label: '整单移除', value: 'order' },
      { label: '按耗材子码', value: 'code' },
      { label: '按唯一码', value: 'rfid' }
    ],
    lg: 3
  },
  {
    label: '状态',
    prop: 'isRestored',
    type: 'select',
    options: [
      { label: '未恢复', value: false },
      { label: '已恢复', value: true }
    ],
    lg: 3
  }
]);

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

// 选中的行
const selectedRowKeys = ref<number[]>([]);

// 查询方法（提前定义）
async function search() {
  try {
    const response = await getExclusionRecordsApi({
      orderNo: searchParams.value.orderNo || undefined,
      code: searchParams.value.code || undefined,
      rfid: searchParams.value.rfid || undefined,
      exclusionType: searchParams.value.exclusionType as WarehousingExclusion.ExclusionType | undefined,
      isRestored: searchParams.value.isRestored ?? undefined,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize
    });

    if (response.error) {
      tableData.value = [];
      pagination.value = { ...pagination.value, totalItems: 0 };
      return;
    }

    tableData.value = response.data?.items || [];
    pagination.value = { ...pagination.value, totalItems: response.data?.total || 0 };
  } catch (_error) {
    tableData.value = [];
    pagination.value = { ...pagination.value, totalItems: 0 };
  }
}

// 恢复操作（提前定义）
function handleRestore(idList: number[]) {
  dialog.warning({
    title: '确认恢复',
    content: `确定要恢复选中的 ${idList.length} 条记录吗？恢复后，相关单据/明细将重新出现在待上架列表中。`,
    positiveText: '确认恢复',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        const { error } = await restoreWarehousingOrderApi({
          idList,
          userID: Number(authStore.userInfo.userId)
        });

        if (error) {
          message.error(error.msg || '恢复失败');
          return;
        }

        message.success('恢复成功');
        selectedRowKeys.value = [];
        search();
      } catch (_e) {
        message.error('恢复失败');
      }
    }
  });
}

function handleCheck(keys: number[]) {
  const validKeys = keys.filter(key => {
    const row = tableData.value.find(item => item.id === key);
    return row && !row.isRestored;
  });
  selectedRowKeys.value = validKeys;
}

function handlePageChange(newPage: number) {
  pagination.value.currentPage = newPage;
  search();
}

// 移除维度映射
const exclusionTypeMap: Record<string, string> = {
  order: '整单移除',
  code: '按耗材子码',
  rfid: '按唯一码'
};

// 表格列配置
const columns = ref([
  {
    type: 'selection',
    disabled: (row: WarehousingExclusion.ExclusionRecord) => row.isRestored
  },
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    width: 70,
    render: (_row: any, index: number) => (pagination.value.currentPage - 1) * pagination.value.pageSize + index + 1
  },
  {
    title: () => createTableHeader('订单号'),
    key: 'orderNo',
    width: 150
  },
  {
    title: () => createTableHeader('移除维度'),
    key: 'exclusionType',
    width: 100,
    render: (row: WarehousingExclusion.ExclusionRecord) => exclusionTypeMap[row.exclusionType] || row.exclusionType
  },
  {
    title: () => createTableHeader('耗材子码'),
    key: 'code',
    width: 120,
    render: (row: WarehousingExclusion.ExclusionRecord) => row.code || '-'
  },
  {
    title: () => createTableHeader('唯一码'),
    key: 'rfid',
    width: 150,
    render: (row: WarehousingExclusion.ExclusionRecord) => row.rfid || '-'
  },
  {
    title: () => createTableHeader('移除原因'),
    key: 'reason',
    width: 150,
    ellipsis: { tooltip: true },
    render: (row: WarehousingExclusion.ExclusionRecord) => row.reason || '-'
  },
  {
    title: () => createTableHeader('操作人'),
    key: 'operatorName',
    width: 100
  },
  {
    title: () => createTableHeader('移除时间'),
    key: 'createdAt',
    width: 160
  },
  {
    title: () => createTableHeader('状态'),
    key: 'isRestored',
    width: 100,
    render: (row: WarehousingExclusion.ExclusionRecord) => {
      return row.isRestored
        ? h(NTag, { type: 'success', size: 'small' }, () => '已恢复')
        : h(NTag, { type: 'warning', size: 'small' }, () => '未恢复');
    }
  },
  {
    title: () => createTableHeader('恢复时间'),
    key: 'restoredAt',
    width: 160,
    render: (row: WarehousingExclusion.ExclusionRecord) => row.restoredAt || '-'
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    width: 100,
    fixed: 'right',
    render: (row: WarehousingExclusion.ExclusionRecord) => {
      if (row.isRestored) {
        return h('span', { class: 'text-gray-400' }, '已恢复');
      }
      return h(
        NButton,
        {
          type: 'success',
          size: 'small',
          onClick: () => handleRestore([row.id])
        },
        () => '恢复'
      );
    }
  }
]);

// 重置方法
function resetSearch() {
  searchParams.value.orderNo = null;
  searchParams.value.code = null;
  searchParams.value.rfid = null;
  searchParams.value.exclusionType = null;
  searchParams.value.isRestored = null;
  pagination.value.currentPage = 1;
  selectedRowKeys.value = [];
  search();
}

// 刷新表格
function refreshTable() {
  search();
}

// 批量恢复
function handleBatchRestore() {
  if (selectedRowKeys.value.length === 0) {
    message.warning('请先选择要恢复的记录');
    return;
  }
  handleRestore(selectedRowKeys.value);
}

onMounted(() => {
  search();
});
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
