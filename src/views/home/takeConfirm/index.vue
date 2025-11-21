<template>
  <n-drawer v-model:show="showDrawer" placement="right" :auto-focus="false" style="width: 100%">
    <n-drawer-content title="取用归还确认">
      <template #header>
        <div class="flex items-center justify-between" style="width: 100%; height: 45px">
          <div class="flex items-center">
            <img
              src="/highvalue/returnhome.png"
              style="width: 58px; height: 58px; margin-right: 24px; margin-top: 0px; cursor: pointer"
              @click="takeConfirmStore.toggleDrawer(false)"
            />
            <h2 class="text-white text-base font-semibold">取用归还确认</h2>
          </div>
          <div v-if="headerUserName" class="flex items-center text-white text-base font-semibold leading-tight pr-4">
            <span>{{ headerUserName }}</span>
            <span v-if="headerUserRoleLabel" class="ml-2">- {{ headerUserRoleLabel }}</span>
          </div>
        </div>
      </template>
      <n-tabs v-model:value="activeTab" type="line" @update:value="handleTabChange">
        <n-tab-pane v-for="tab in tabs" :key="tab.key" :name="tab.key" :tab="tab.label">
          <!-- 操作区域 -->
          <div class="operation-area">
            <div class="flex justify-between items-center">
              <!-- 按钮显示在左侧 -->
              <div class="flex items-center">
                <n-button type="primary" @click="handleObjection">有异议</n-button>
                <n-button type="primary" style="margin-left: 10px" @click="handleSignature">签字确认</n-button>
              </div>
              <!-- 统计信息显示在整行的最右侧 -->
              <div class="flex items-center text-gray-600 text-sm">
                <n-icon color="#F0A020" size="16" class="mr-1">
                  <WarningOutline />
                </n-icon>
                <span>取用耗材{{ takeNum }}个，归还耗材{{ returnNum }}个</span>
              </div>
            </div>
          </div>
          <!-- 表格区域 -->
          <div class="mt-4">
            <n-data-table :columns="columns" :data="tableData" />
          </div>
          <!-- 分页组件区域 -->
          <TablePaginate
            :total="pagination.totalItems"
            :page-size="pagination.pageSize"
            :current-page="pagination.currentPage"
            @page-change="handlePageChange"
          />
        </n-tab-pane>
      </n-tabs>
      <!-- 添加对话框组件 -->
      <HandleDialog v-model:visible="dialogVisible" :row-data="currentRow" />
      <!-- 有异议确认对话框 -->
      <HandleDialog
        v-model:visible="objectionDialogVisible"
        :row-data="{}"
        :is-objection-dialog="true"
        @confirm-objection="handleConfirmObjection"
      />
      <!-- 签字确认对话框 -->
      <HandleDialog
        v-model:visible="signatureDialogVisible"
        :row-data="{}"
        :is-signature-dialog="true"
        @confirm-signature="handleConfirmSignature"
      />
    </n-drawer-content>
  </n-drawer>
</template>

<script setup lang="tsx">
import { ref, h, onMounted, computed, watch, nextTick } from 'vue';
import { NButton, NDataTable, useMessage } from 'naive-ui';
import { WarningOutline } from '@vicons/ionicons5';
import dayjs from 'dayjs';
import { userRoleLabels } from '@/constants';
import { useAuthStore, useTakeConfirmStore } from '@/store';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import {
  fetchPreviousDateTakeAndReturnList,
  confirmOrDenyTakeAndReturn,
  fetchTakeOrReturnConfirmRecordList
} from '@/service/api/record';
import HandleDialog from './component/dialog.vue';
// 新增代码（假设使用Pinia）

const takeConfirmStore = useTakeConfirmStore();
const showDrawer = computed({
  get: () => takeConfirmStore.showDrawer,
  set: value => takeConfirmStore.toggleDrawer(value)
});

const authStore = useAuthStore();
const userId = computed(() => authStore.userInfo?.userId);
const message = useMessage();
const headerUserName = computed(() => authStore.userInfo?.userName || '');
const headerUserRoleLabel = computed(() => {
  const role = authStore.userInfo?.userRole;
  return role && userRoleLabels[role as Auth.RoleType] ? userRoleLabels[role as Auth.RoleType] : role || '';
});
// 新增标签页相关状态
const activeTab = ref('');
const tabs = ref<Array<{ key: string; label: string; data: any[] }>>([]);

// 存储API返回的id，后续会用到
const recordId = ref<any>(null);
// 添加请求控制器
const abortController = ref<AbortController | null>(null);

// 存储统计数据
const takeNum = ref<number>(0); // 取用耗材个数
const returnNum = ref<number>(0); // 归还耗材个数

// 对话框状态管理
const objectionDialogVisible = ref(false);
const signatureDialogVisible = ref(false);

watch(
  () => takeConfirmStore.showDrawer,
  newVal => {
    if (newVal) {
      // 仅在登录状态、抽屉真正打开时触发
      if (authStore.isLogin) {
        setTimeout(() => {
          fetchUnconfirmedRecords();
        }, 100);
      }
    } else {
      // 抽屉关闭时重置数据
      tableData.value = [];
      pagination.value.currentPage = 1;
    }
  },
  {
    immediate: false
  }
);

// 分页配置
const pagination = ref({
  totalItems: 0,
  pageSize: paginateSize,
  currentPage: 1
});

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search(activeTab.value);
};

// 表格列配置
const columns = ref([
  {
    title: '序号',
    key: 'index',
    render: (row: any, index: number) => index + 1
  },
  {
    title: '耗材名称',
    key: 'name'
  },
  {
    title: '耗材编码',
    key: 'code'
  },
  {
    title: '取货人',
    key: 'userName'
  },
  {
    title: '操作类型',
    key: 'type',
    render: (row: { type: string }) => {
      // 根据type的值显示对应的中文文本
      if (row.type === 'take') {
        return '取用';
      } else if (row.type === 'return') {
        return '归还';
      }
      return row.type; // 如果是其他值，直接显示原值
    }
  },
  {
    title: '规格型号',
    key: 'spec'
  },
  {
    title: '单位',
    key: 'unit'
  },
  {
    title: '数量',
    key: 'number'
  },
  {
    title: '批号',
    key: 'batch'
  },
  {
    title: '效期',
    key: 'expiryDate'
  }
]);

// 表格数据
const tableData = ref<any[]>([]);

// 定义详情页的接口类型
interface OutboundRecordItem {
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

// 定义搜索方法 - 使用新的API函数
const search = async (previousDate?: string) => {
  try {
    // 取消之前的请求
    if (abortController.value) {
      abortController.value.abort();
    }
    // 创建新的AbortController
    abortController.value = new AbortController();

    if (!previousDate) {
      // 计算前一天的日期
      previousDate = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
    }
    const { data, error } = await fetchPreviousDateTakeAndReturnList(
      {
        // 根据新API的参数要求设置
        page: pagination.value.currentPage,
        pagesize: pagination.value.pageSize,
        previousDate // 当前日期的前一天
      },
      { signal: abortController.value.signal }
    );

    // 检查响应是否包含错误
    if (error) {
      // 存在错误，清空数据
      tableData.value = [];
      pagination.value.totalItems = 0;
      recordId.value = null;
      takeNum.value = 0;
      returnNum.value = 0;
      return;
    }
    // 更新表格数据和分页信息
    // 适配器返回的数据结构：{ items: processedItems, page, total, pagesize, id, takeNum, returnNum }
    tableData.value = data.items; // 将processedItems赋值到表格
    pagination.value.totalItems = data.total; // total赋值到相应变量
    pagination.value.pageSize = data.pagesize; // pagesize赋值到相应变量
    pagination.value.currentPage = data.page; // page赋值到相应变量
    recordId.value = data.id; // id进行储存，在之后会用到

    // 更新统计数据
    takeNum.value = data.takeNum || 0; // 取用耗材个数
    returnNum.value = data.returnNum || 0; // 归还耗材个数
  } catch (error) {
    console.error('获取当日取用归还记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
    recordId.value = null;
    takeNum.value = 0;
    returnNum.value = 0;
  } finally {
    abortController.value = null;
  }
};

// 获取未确认的取用归还记录列表
const fetchUnconfirmedRecords = async () => {
  try {
    const { data, error } = await fetchTakeOrReturnConfirmRecordList({
      confirmStatus: 'unconfirmed',
      page: 1,
      pagesize: 100
    });
    if (error) {
      return;
    }
    if (data && data.items.length > 0) {
      // 生成标签页数据
      tabs.value = data.items.map(item => ({
        key: item.takeDate,
        label: item.takeDate,
        data: [item] // 根据实际数据结构调整
      }));
      if (tabs.value.length > 0) {
        setTimeout(() => {
          activeTab.value = tabs.value[0].key;
          tableData.value = tabs.value[0].data;
          search(activeTab.value);
        }, 100);
      }
    }
  } catch (error) {
    console.error('获取待确认记录失败:', error);
  }
};
// 添加标签页切换处理器
const handleTabChange = (tabKey: string) => {
  const selectedTab = tabs.value.find(tab => tab.key === tabKey);
  if (selectedTab) {
    // 更新表格数据为当前标签页数据
    tableData.value = selectedTab.data;
    // 调用搜索接口并传递当前标签页的日期
    search(selectedTab.label);
  }
};

// 定义对话框显示状态和当前行数据
const dialogVisible = ref(false);
// 定义详情数据类型
interface DetailData {
  items: any[];
  total: number;
}

// 定义当前行数据的响应值类型
// 修改类型定义，使用交叉类型结合OutboundRecordItem和DetailData
const currentRow = ref<OutboundRecordItem & Partial<DetailData>>({} as OutboundRecordItem & Partial<DetailData>);

// 处理"有异议"按钮点击事件
const handleObjection = () => {
  objectionDialogVisible.value = true;
};

// 处理"签字确认"按钮点击事件
const handleSignature = () => {
  signatureDialogVisible.value = true;
};

// 处理确认签字操作
// 统一确认处理方法
const handleConfirmation = async (type: 'signature' | 'objection', signatureData?: string) => {
  try {
    if (!recordId.value || !userId.value) {
      console.error('缺少必要参数');
      return;
    }

    const response = await confirmOrDenyTakeAndReturn({
      id: recordId.value,
      isObjection: type === 'objection',
      signImage: signatureData,
      userID: Number(userId.value)
    });

    if (response.error) {
      console.error(`${type === 'signature' ? '签字' : '异议'}处理失败:`, response.error);
      return;
    }

    message.success(`${type === 'signature' ? '签字确认' : '提交异议'}成功`);

    // 标签页处理逻辑
    const currentIndex = tabs.value.findIndex(tab => tab.key === activeTab.value);
    if (currentIndex > -1) {
      tabs.value.splice(currentIndex, 1);

      if (tabs.value.length === 0) {
        takeConfirmStore.toggleDrawer(false);
      } else {
        nextTick(() => {
          activeTab.value = tabs.value[0].key;
          tableData.value = tabs.value[0].data;
          search(tabs.value[0].label);
        });
      }
    }

    // 关闭对应对话框
    if (type === 'signature') {
      signatureDialogVisible.value = false;
    } else {
      objectionDialogVisible.value = false;
    }
  } catch (error) {
    console.error(`${type === 'signature' ? '签字确认' : '提交异议'}时发生错误:`, error);
  }
};

// 原方法调整为调用统一处理方法
const handleConfirmSignature = (signatureData: string) => {
  handleConfirmation('signature', signatureData);
};

const handleConfirmObjection = () => {
  handleConfirmation('objection');
};
</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
