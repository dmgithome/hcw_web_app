<template>
  <div>
    <n-tabs v-model:value="activeTab" type="line" animated>
      <n-tab-pane name="cabinet" tab="货柜越权处理记录">
        <!-- 搜索框区域 -->
        <record-query-header-v2
          :model="searchParams"
          :fields="headerFields"
          :date-config="{
            type: 'datetimerange',
            shortcuts: true,
            shortcutsList: rangeShortcuts,
            actions: ['confirm'],
            disabledDate: disableFutureDateTime
          }"
          class="transparent-card"
          use-grid-actions
          :grid-action-span="3"
          :grid-action-lg="3"
          :grid-action-md="4"
          :grid-action-sm="6"
          @search="search"
          @reset="resetSearch"
        />
        <!-- 表格区域 -->
        <div class="mt-4 transparent-table">
          <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
        </div>
        <TablePaginate
          :total="pagination.totalItems"
          :page-size="pagination.pageSize"
          :current-page="pagination.currentPage"
          @page-change="handlePageChange"
        />
      </n-tab-pane>

      <n-tab-pane name="gate" tab="通道门未取用记录">
        <GateUnclaimedPanel mode="record" />
      </n-tab-pane>
    </n-tabs>
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted, reactive } from 'vue';
import { NDataTable } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchovertakeHandleRecordList } from '@/service/api/record';
import { fetchUserSelectData } from '@/service/api/system';
import { fetchCabinetSelectData } from '@/service/api/cabinet';
import { createTableHeader } from '@/composables/table-header';
import RecordQueryHeaderV2 from '@/components/common/record-query-header-v2.vue';
import type { SystemManagement, CabinetManagement } from '~/src/typings/api';
import GateUnclaimedPanel from './component/gate-unclaimed-panel.vue';

const activeTab = ref<'cabinet' | 'gate'>('cabinet');

// 搜索参数类型定义
interface SearchParams {
  userID: number | null;
  handlingMethod: string | null;
  cabinetID: number | null;
  consumableName: string | null;
  date: [number, number] | null;
}

// 搜索参数
const searchParams = ref<SearchParams>({
  userID: null,
  handlingMethod: null,
  cabinetID: null,
  consumableName: null,
  date: null
});

// 处理方式选项
const typeOptions = [
  { label: '协商退回', value: 'negotiateReturn' },
  { label: '本次允许', value: 'thisTimeAllowed' }
];

// 头部字段配置
const headerFields = reactive([
  { label: '取用人', prop: 'userID', type: 'select', options: [], lg: 3, placeholder: '请选择取用人' },
  { label: '取用货柜', prop: 'cabinetID', type: 'select', options: [], lg: 3, placeholder: '请选择货柜' },
  { label: '取用耗材', prop: 'consumableName', type: 'input', lg: 3, placeholder: '请输入耗材名称' },
  { label: '处理方式', prop: 'handlingMethod', type: 'select', options: typeOptions, lg: 3, placeholder: '请选择' },
  { label: '处理日期', prop: 'date', type: 'datetimerange', lg: 6 }
]);

// 禁用未来时间
const disableFutureDateTime = (ts: number) => ts > Date.now();

// 快捷时间选项
const rangeShortcuts = [
  {
    label: '近24小时',
    value: () => [dayjs().subtract(24, 'hour').valueOf(), dayjs().valueOf()]
  },
  {
    label: '今天',
    value: () => [dayjs().startOf('day').valueOf(), dayjs().endOf('day').valueOf()]
  },
  {
    label: '昨天',
    value: () => [
      dayjs().subtract(1, 'day').startOf('day').valueOf(),
      dayjs().subtract(1, 'day').endOf('day').valueOf()
    ]
  },
  {
    label: '近7天',
    value: () => [dayjs().subtract(6, 'day').startOf('day').valueOf(), dayjs().endOf('day').valueOf()]
  },
  {
    label: '本月',
    value: () => [dayjs().startOf('month').valueOf(), dayjs().endOf('month').valueOf()]
  }
];

// 取用货柜选项
const fetchCabinetOptions = async () => {
  try {
    const response = await fetchCabinetSelectData();
    if (response.data && Array.isArray(response.data)) {
      // 更新配置中的选项
      headerFields[1].options = response.data as any;
    }
  } catch (error) {
    console.error('获取货柜数据失败:', error);
  }
};

// 取用人选项
const fetchUserOptions = async () => {
  try {
    const response = await fetchUserSelectData();
    if (response.data && Array.isArray(response.data)) {
      // 更新配置中的选项
      headerFields[0].options = response.data as any;
    }
  } catch (error) {
    console.error('获取用户数据失败:', error);
  }
};

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  await fetchCabinetOptions();
  search();
});

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search(); // 页码变化时重新搜索数据
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('耗材子编码'), key: 'code' }, // 耗材的子编码标识
  { title: () => createTableHeader('耗材名称'), key: 'name' }, // 耗材的名称
  { title: () => createTableHeader('规格型号'), key: 'spec' }, // 耗材的规格型号信息
  { title: () => createTableHeader('单位'), key: 'unit' }, // 耗材的计量单位
  { title: () => createTableHeader('唯一码'), key: 'rfid' }, // 耗材的RFID唯一标识码
  { title: () => createTableHeader('取用人'), key: 'userName' }, // 越权取用的用户姓名
  { title: () => createTableHeader('取用时间'), key: 'takeTime' }, // 越权取用时间
  {
    title: () => createTableHeader('处理方式'), // 处理方式列
    key: 'handlingMethod',
    // 自定义渲染函数，将处理方式代码转换为中文显示
    render: (row: { handlingMethod: 'negotiateReturn' | 'thisTimeAllowed' }) => {
      const statusMap = {
        negotiateReturn: '协商退回', // 协商退回处理方式
        thisTimeAllowed: '本次允许' // 本次允许处理方式
      } as const; // 添加类型断言确保类型安全
      return h('span', statusMap[row.handlingMethod]); // 返回对应的中文显示
    }
  },
  { title: () => createTableHeader('处理人'), key: 'handler' }, // 处理人姓名
  { title: () => createTableHeader('处理时间'), key: 'handleTime' } // 处理时间
]);

// 表格数据
const tableData = ref<any[]>([]);

// 定义搜索方法
const search = async () => {
  try {
    const response = await fetchovertakeHandleRecordList({
      userID: searchParams.value.userID,
      cabinetID: searchParams.value.cabinetID,
      consumable: searchParams.value.consumableName,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD HH:mm:ss'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD HH:mm:ss')
          ]
        : undefined,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      handlingMethod: searchParams.value.handlingMethod as any // 处理方式参数
    });

    // 检查响应是否包含错误
    if (response.error) {
      // 存在错误，清空数据
      tableData.value = [];
      pagination.value.totalItems = 0;
      return;
    }

    // 更新表格数据和分页信息
    tableData.value = response.data.items;
    pagination.value.totalItems = response.data.total;
  } catch (error) {
    console.error('获取越权处理记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value.userID = null;
  searchParams.value.handlingMethod = null;
  searchParams.value.cabinetID = null;
  searchParams.value.consumableName = null;
  searchParams.value.date = null;
  pagination.value.currentPage = 1;
  search();
};

// 添加刷新表格的方法
const refreshTable = () => {
  search(); // 重新执行搜索获取最新数据
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
