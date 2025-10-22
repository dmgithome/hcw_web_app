<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 将 gap-6 替换为 gap-2 或 gap-4 -->
        <div class="grid grid-cols-4 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">操作人</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.userID"
              :options="userOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">操作类型</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.type"
              :options="typeOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">操作方式</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.way"
              :options="wayOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>

          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">操作结果</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.result"
              :options="resultOptions"
              placeholder="请选择"
              style="width: 180px"
            />
          </div>

          <div class="flex items-center">
            <!-- 操作日期标签和日期选择器容器 -->
            <div class="flex items-center">
              <label class="mr-2" style="width: 5rem">操作日期</label>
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
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { fetchUserSelectData, getLoginLogoutLogListApi } from '@/service/api/system';

// import { fetchCabinetSelectData } from '@/service/api/cabinet';
import { createTableHeader } from '@/composables/table-header';
import type { SystemManagement } from '~/src/typings/api';

// 搜索参数类型定义
interface SearchParams {
  userID: number | null;
  cabinetID: number | null;
  consumableName: string | null;
  date: [number, number] | null;
  way: string | null; // 添加way参数
  result: string | null; // 添加result参数
  type: string | null; // 添加type参数
}

// 搜索参数
const searchParams = ref<SearchParams>({
  userID: null,
  cabinetID: null,
  consumableName: null,
  date: null,
  way: null, // 添加way参数
  result: null, // 添加result参数
  type: null
});

// 操作人选项
const userOptions = ref<SystemManagement.UserSelectData[]>([]);

// 操作类型选项
const typeOptions = ref([
  { label: '登录', value: 'login' },
  { label: '登出', value: 'logout' }
]);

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

// 操作方式选项
const wayOptions = ref([
  { label: '账号密码', value: 'account' },
  { label: '指静脉', value: 'fingerprint' },
  { label: '人脸', value: 'face' },
  { label: 'NFC', value: 'nfc' },
  { label: '手动登出', value: 'manualogout' },
  { label: '自动退出', value: 'autologout' }
]);

// 定义获取货柜选项方法
// const fetchCabinetOptions = async () => {
//   try {
//     const response = await fetchCabinetSelectData();

//     if (response.data && Array.isArray(response.data)) {
//       cabinetOptions.value = response.data;
//     }
//   } catch (error) {
//     console.error('获取货柜数据失败:', error);
//   }
// }

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
  //   await fetchCabinetOptions();
  search();
});

// 操作结果选项
const resultOptions = ref([
  { label: '成功', value: 'success' },
  { label: '失败', value: 'fail' }
  // 可根据实际情况添加更多选项
]);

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
  {
    title: () => createTableHeader('操作人'),
    key: 'user',
    render: (row: SystemManagement.LoginLogoutLogItem) => row.user?.name || '-'
  },
  {
    title: () => createTableHeader('操作类型'),
    key: 'type',
    render: row => {
      // 使用 as const 断言确保类型安全
      const typeMap = { login: '登录', logout: '登出' } as const;
      // 显式指定类型索引
      return typeMap[row.type as keyof typeof typeMap] || row.type;
    }
  },
  {
    title: () => createTableHeader('操作方式'),
    key: 'way',
    render: row => {
      const wayMap = {
        account: '账号密码',
        fingerprint: '指静脉',
        face: '人脸',
        nfc: 'NFC',
        manualogout: '手动登出',
        autologout: '自动退出'
      } as const;
      return wayMap[row.way as keyof typeof wayMap] || row.way;
    }
  },
  {
    title: () => createTableHeader('操作结果'),
    key: 'result',
    render: row => {
      const resultMap = { success: '成功', fail: '失败' } as const;
      return resultMap[row.result as keyof typeof resultMap] || row.result;
    }
  },
  {
    title: () => createTableHeader('操作时间'),
    key: 'created_at',
    render: row => (row.created_at ? dayjs(row.created_at).format('YYYY-MM-DD HH:mm:ss') : '-')
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 定义搜索方法
const search = async () => {
  try {
    const response = await getLoginLogoutLogListApi({
      userID: searchParams.value.userID,
      type: searchParams.value.type,
      way: searchParams.value.way,
      result: searchParams.value.result,
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')
          ]
        : null,
      cabinetID: searchParams.value.cabinetID,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize
    });

    if (response.error) {
      tableData.value = [];
      pagination.value.totalItems = 0;
      return;
    }

    // 更新表格数据和分页信息以匹配新接口返回格式
    tableData.value = response.data.data;
    pagination.value.totalItems = response.data.total;
  } catch (error) {
    console.error('获取越权处理记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    userID: null,
    cabinetID: null,
    consumableName: null,
    date: null,
    way: null,
    result: null,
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
