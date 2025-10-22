<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 将 gap-6 替换为 gap-2 或 gap-4 -->
        <div class="grid grid-cols-5 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">退库人</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.userID"
              :options="userOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">退库货柜</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.cabinetID"
              :options="cabinetOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">退库类型</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.type"
              :options="typeOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">退库原因</label>
            <n-select
              v-model:value="searchParams.returnReason"
              :options="reasonOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">退库单号</label>
            <!-- 设置输入框宽度 -->
            <n-input v-model:value="searchParams.orderNo" placeholder="请输入" style="width: 180px" />
          </div>
          <div class="flex items-center">
            <!-- 退库日期标签和日期选择器容器 -->
            <div class="flex items-center">
              <label class="mr-2" style="width: 5rem">退库日期</label>
              <!-- 修改 type 为 daterange -->
              <n-date-picker
                v-model:value="searchParams.date"
                type="daterange"
                placeholder="请选择日期范围"
                :disabled-date="disableFutureDate"
                style="width: 265px"
              />
            </div>
            <!-- 今日和昨日按钮容器 -->
            <div class="flex items-center ml-4">
              <n-button type="primary" style="margin-left: 10px" @click="setTodayRange">今日</n-button>
              <n-button type="primary" style="margin-left: 5px" @click="setYesterdayRange">昨日</n-button>
            </div>
          </div>
        </div>
        <!-- 将查询和重置按钮移到新的一行并右对齐 -->
        <div class="flex justify-end mt-18">
          <n-button type="primary" @click="search">查询</n-button>
          <n-button type="primary" style="margin-left: 8px" @click="resetSearch">重置</n-button>
        </div>
      </n-form>
    </div>
    <!-- 添加刷新按钮 -->
    <div class="mt-2">
      <n-button type="primary" @click="refreshTable">刷新</n-button>
    </div>
    <!-- 表格区域 -->
    <div class="mt-4">
      <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
    </div>
    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />
    <!-- 添加对话框组件 -->
    <HandleDialog v-model:visible="dialogVisible" :row-data="currentRow" />
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker } from 'naive-ui';
import dayjs from 'dayjs';
import { paginateSize } from '@/settings/table-paginate';
import TablePaginate from '@/components/common/table-paginate.vue';
import { fetchInboundOrReturnOrderRecordList, OperationType } from '@/service/api/record';
import { fetchUserSelectData } from '@/service/api/system';
import { fetchCabinetSelectData } from '@/service/api/cabinet';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';
import HandleDialog from './component/dialog.vue';

// 搜索参数类型定义
interface SearchParams {
  userID: number | null;
  cabinetID: number | null;
  orderNo: string | null;
  returnReason: string | null;
  operationType: 'return';
  date: [number, number] | null;
  type: string | null; // 单据类型
}

// 搜索参数
const searchParams = ref<SearchParams>({
  userID: null,
  cabinetID: null,
  orderNo: null,
  returnReason: null,
  operationType: 'return',
  date: null,
  type: null
});

// 退库人选项
const userOptions = ref<SystemManagement.UserSelectData[]>([]);

// 定义获取用户选项方法
const fetchUserOptions = async () => {
  try {
    const response = await fetchUserSelectData();

    if (response.data && Array.isArray(response.data)) {
      userOptions.value = response.data;
    }
  } catch (error) {
    console.error('获取用户数据失败:', error);
  }
};
// 退库货柜选项
const cabinetOptions = ref<CabinetManagement.CabinetSelectData[]>([]);

// 定义获取货柜选项方法
const fetchCabinetOptions = async () => {
  try {
    const response = await fetchCabinetSelectData();

    if (response.data && Array.isArray(response.data)) {
      cabinetOptions.value = response.data;
    }
  } catch (error) {
    console.error('获取货柜数据失败:', error);
  }
};

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  await fetchCabinetOptions();
  search();
});

// 退库类型选项
const typeOptions = ref([
  { label: '有单退库', value: 'hasOrder' },
  { label: '无单退库', value: 'noOrder' }
  // 可根据实际情况添加更多选项
]);
// 退库原因选项
const reasonOptions = ref([
  { label: '近效期', value: 'nearExpiry' },
  { label: '已过期', value: 'expired' },
  { label: '其他', value: 'other' }
]);

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const handlePageChange = (newPage: number) => {
  console.log('当前页码:', newPage);
  pagination.value.currentPage = newPage;
  // 这里执行数据加载逻辑
  search();
};

// 表格列配置
const columns = ref([
  {
    title: () => createTableHeader('序号'),
    key: 'index',
    render: (row: any, index: number) => index + 1
  },
  {
    title: () => createTableHeader('退库单号'),
    key: 'orderNo'
  },
  {
    title: () => createTableHeader('退库人'),
    key: 'user.name'
  },
  {
    title: () => createTableHeader('退库时间'),
    key: 'time'
  },
  {
    title: () => createTableHeader('退库类型'),
    key: 'orderType',
    render: row => {
      // 根据orderType的值显示对应的文本
      return row.orderType === 'hasOrder' ? '有单退库' : '无单退库';
    }
  },
  {
    title: () => createTableHeader('退库总数'),
    key: 'number'
  },
  {
    title: () => createTableHeader('退库原因'),
    key: 'reason',
    render: row => {
      const reasonMap = {
        nearExpiry: '近效期',
        expired: '已过期',
        other: '其他'
      };
      const reasonKey = row.reason as keyof typeof reasonMap;
      return reasonMap[reasonKey] || '其他';
    }
  },
  {
    title: () => createTableHeader('退库货柜'),
    key: 'cabinet.name'
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: row => {
      return h(
        NButton,
        {
          type: 'primary',
          onClick: () => handleDetail(row)
        },
        '详情'
      );
    }
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 查询方法
// 定义接口类型
interface InboundOrReturnOrderRecordItem {
  id: string;
  key: string;
  index: number;
  user: {
    name: string;
  };
  cabinet: {
    name: string;
  };
  openDoorTime: string;
  closeDoorTime: string;
  outboundNum: number;
}

// 定义搜索方法
const search = async () => {
  console.log('搜索参数:', searchParams.value);
  try {
    const response = await fetchInboundOrReturnOrderRecordList({
      userID: searchParams.value.userID,
      cabinetID: searchParams.value.cabinetID,
      orderNo: searchParams.value.orderNo,
      returnReason: searchParams.value.returnReason,
      // 修改这里：确保date始终是一个数组，即使searchParams.value.date为null也提供空数组
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')
          ]
        : null,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      operationType: OperationType.Return,
      type: searchParams.value.type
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
    console.error('获取退库记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    userID: null,
    cabinetID: null,
    orderNo: null,
    returnReason: null,
    operationType: 'return',
    date: null,
    type: null
  };
  search();
};

// 设置日期范围为今日
const setTodayRange = () => {
  const today = dayjs().startOf('day');
  searchParams.value.date = [today.valueOf(), today.valueOf()];
};

// 设置日期范围为昨日
const setYesterdayRange = () => {
  const yesterday = dayjs().subtract(1, 'day').startOf('day');
  searchParams.value.date = [yesterday.valueOf(), yesterday.valueOf()];
};

// 修改禁用未来日期函数以支持日期范围
const disableFutureDate = (timestamp: number) => {
  const today = new Date().setHours(0, 0, 0, 0);
  return timestamp > today;
};

// 定义对话框显示状态和当前行数据
const dialogVisible = ref(false);
// 定义详情数据类型
interface DetailData {
  items: any[];
  total: number;
}

// 定义当前行数据的响应值类型
// 修改类型定义，使用交叉类型结合InboundOrReturnOrderRecordItem和DetailData
const currentRow = ref<InboundOrReturnOrderRecordItem & Partial<DetailData>>(
  {} as InboundOrReturnOrderRecordItem & Partial<DetailData>
);

// 处理详情点击
// 简化handleDetail函数，直接传递行数据
const handleDetail = (row: InboundOrReturnOrderRecordItem) => {
  // 直接传递行数据
  currentRow.value = row;
  dialogVisible.value = true;
};
// 添加刷新表格的方法
const refreshTable = () => {
  search(); // 假设search方法用于重新加载数据
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
