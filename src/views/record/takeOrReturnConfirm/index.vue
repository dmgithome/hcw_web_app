<template>
  <div>
    <!-- 搜索框区域 -->
    <div class="query-area">
      <n-form :model="searchParams" :label-width="100" label-placement="left" inline>
        <!-- 将 gap-6 替换为 gap-2 或 gap-4 -->
        <div class="grid grid-cols-5 gap-6">
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">确认类型</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.confirmType"
              :options="ConfirmTypeOptions"
              placeholder="请选择"
              style="width: 180px"
              clearable
            />
          </div>
          <div class="flex items-center">
            <label class="mr-2" style="width: 5rem">确认人</label>
            <!-- 设置下拉框宽度 -->
            <n-select
              v-model:value="searchParams.userID"
              :options="userOptions"
              placeholder="请选择"
              style="width: 180px"
              clearable
            />
          </div>

          <div class="flex items-center">
            <!-- 处理日期标签和日期选择器容器 -->
            <div class="flex items-center">
              <label class="mr-2" style="width: 5rem">确认日期</label>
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

    <!-- 说明查看对话框 -->
    <n-modal v-model:show="descriptionDialogVisible" preset="card" title="校正说明" style="width: 600px">
      <n-textarea v-model:value="currentDescription" :rows="8" readonly placeholder="暂无说明内容" />
    </n-modal>
  </div>
</template>

<script setup lang="tsx">
import { ref, h, onMounted } from 'vue';
import { NForm, NInput, NButton, NSelect, NDataTable, NDatePicker, NModal, NCard, NInput as NTextarea } from 'naive-ui';
import dayjs from 'dayjs';
import { paginateSize } from '@/settings/table-paginate';
import TablePaginate from '@/components/common/table-paginate.vue';
import { fetchTakeOrReturnConfirmRecordList } from '@/service/api/record';
import { fetchUserSelectData } from '@/service/api/system';
import { createTableHeader } from '@/composables/table-header';
import HandleDialog from './component/dialog.vue';

// 搜索参数类型定义
interface SearchParams {
  confirmType: string | null; // 改为string类型以兼容n-select组件
  userID: number | undefined;
  date: [number, number] | null;
}

// 搜索参数
const searchParams = ref<SearchParams>({
  confirmType: null,
  userID: undefined,
  date: null
});

// 确认类型选项
const ConfirmTypeOptions = ref([
  { label: '有异议', value: 'true' }, // 使用字符串"true"表示有异议
  { label: '确认无误', value: 'false' } // 使用字符串"false"表示确认无误
  // 可根据实际情况添加更多选项
]);

// 确认人选项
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

// 删除货柜选项，因为取用归还确认记录不需要货柜筛选

// 在组件挂载时调用获取用户选项方法和search方法
onMounted(async () => {
  await fetchUserOptions();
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
  search();
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('取用日期'), key: 'takeDate' },
  { title: () => createTableHeader('取用数量'), key: 'takeNum' },
  { title: () => createTableHeader('确认时间'), key: 'confirmDate' },
  {
    title: () => createTableHeader('确认类型'),
    key: 'confirmType',
    // 自定义渲染函数，将确认类型字符串值转换为中文显示
    render: (row: { confirmType: string }) => {
      const statusMap = {
        true: '有异议', // "true"表示有异议
        false: '确认无误' // "false"表示确认无误
      } as const; // 添加类型断言确保类型安全
      return h('span', statusMap[row.confirmType as 'true' | 'false']); // 返回对应的中文显示
    }
  },
  // {
  //   title: "说明",
  //   key: "description",
  //   render: (row: TakeOrReturnConfirmRecordItem) => {
  //     return h(
  //       NButton,
  //       {
  //         type: 'info',
  //         size: 'small',
  //         onClick: () => handleViewDescription(row)
  //       },
  //       '查看'
  //     );
  //   }
  // },
  { title: () => createTableHeader('确认人'), key: 'user.name' },

  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: (row: TakeOrReturnConfirmRecordItem) => {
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
interface TakeOrReturnConfirmRecordItem {
  id: string;
  key: string;
  index: number;
  takeDate: string;
  takeNum: number;
  confirmDate: string;
  confirmType: string; // 字符串类型："true"表示有异议，"false"表示确认无误
  description: string;
  user: {
    name: string;
  };
}

// 类型转换工具函数
// 设计说明：为了兼容前端UI组件(n-select)和后端API的不同数据类型要求
// 前端UI使用字符串类型以兼容n-select组件的Value类型
// 后端API使用boolean类型保持数据的语义准确性

/**
 * 将前端字符串类型的confirmType转换为后端API需要的boolean类型
 * @param value - 前端字符串值："true"表示有异议，"false"表示确认无误，null表示未选择
 * @returns boolean类型值或null
 */
const convertStringToBoolean = (value: string | null): boolean | null => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
};

/**
 * 将后端API返回的boolean类型转换为前端显示需要的字符串类型
 * @param value - 后端boolean值：true表示有异议，false表示确认无误
 * @returns 字符串类型值："true"或"false"
 */
const convertBooleanToString = (value: boolean): string => {
  return value.toString();
};

// 定义搜索方法
const search = async () => {
  try {
    const response = await fetchTakeOrReturnConfirmRecordList({
      userID: searchParams.value.userID,
      confirmStatus: 'confirmed',
      confirmType: convertStringToBoolean(searchParams.value.confirmType),
      date: searchParams.value.date
        ? [
            dayjs(searchParams.value.date[0]).format('YYYY-MM-DD'),
            dayjs(searchParams.value.date[1]).format('YYYY-MM-DD')
          ]
        : null,
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize
    });

    // 检查响应是否包含错误
    if (response.error) {
      // 存在错误，清空数据
      tableData.value = [];
      pagination.value.totalItems = 0;
      return;
    }

    // 更新表格数据和分页信息，同时转换confirmType类型
    tableData.value = response.data.items.map(item => ({
      ...item,
      confirmType: convertBooleanToString(item.confirmType) // 将后端返回的boolean转换为字符串
    }));
    pagination.value.totalItems = response.data.total;
  } catch (error) {
    console.error('获取取用归还确认记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
  }
};

// 重置方法
const resetSearch = () => {
  searchParams.value = {
    confirmType: null,
    userID: undefined,
    date: null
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
// 定义说明查看对话框状态
const descriptionDialogVisible = ref(false);
// 当前查看的说明内容
const currentDescription = ref('');
// 定义详情数据类型
interface DetailData {
  items: any[];
  total: number;
}

// 定义当前行数据的响应值类型
// 修改类型定义，使用交叉类型结合TakeOrReturnConfirmRecordItem和DetailData
const currentRow = ref<TakeOrReturnConfirmRecordItem & Partial<DetailData>>(
  {} as TakeOrReturnConfirmRecordItem & Partial<DetailData>
);

// 处理详情点击
// 简化handleDetail函数，直接传递行数据
const handleDetail = (row: TakeOrReturnConfirmRecordItem) => {
  // 直接传递行数据
  currentRow.value = row;
  dialogVisible.value = true;
};

// 处理查看说明点击
const handleViewDescription = (row: TakeOrReturnConfirmRecordItem) => {
  // 设置当前说明内容，如果没有说明则显示模拟内容
  currentDescription.value =
    row.description ||
    '这是一个模拟的校正说明内容。用户在此次操作中进行了相关的确认和校正，具体包括物品的核对、数量的确认以及相关异议的处理。本次操作已按照标准流程执行完毕。';
  descriptionDialogVisible.value = true;
};
// 添加刷新表格的方法
const refreshTable = () => {
  console.log('执行表格刷新逻辑');
  search();
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
