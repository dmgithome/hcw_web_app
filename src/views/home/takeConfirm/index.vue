<template>
  <n-drawer v-model:show="showDrawer" placement="right" :auto-focus="false" style="width: 100%">
    <n-drawer-content title="取用归还确认" closable>
      <!-- 操作区域 -->
      <div class="operation-area">
        <div class="flex justify-between items-center">
          <!-- 按钮显示在左侧 -->
          <div class="flex items-center">
            <n-button :disabled="tableData.length <= 0" type="primary" @click="handleObjection">有异议</n-button>
            <n-button :disabled="tableData.length <= 0" type="primary" style="margin-left: 10px"
              @click="handleSignature">签字确认</n-button>
          </div>
          <!-- 统计信息显示在整行的最右侧 -->
          <div class="flex items-center text-gray-600 text-sm">
            <n-icon color="#F0A020" size="16" class="mr-1">
              <WarningOutline />
            </n-icon>
            <span>出库耗材{{ takeNum }}种，归还耗材{{ returnNum }}种</span>
          </div>
        </div>
      </div>

      <!-- 表格区域 -->
      <div class="mt-4">
        <n-data-table :columns="columns" :data="tableData" />
      </div>
      <!-- 分页组件区域 -->
      <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
        :current-page="pagination.currentPage" @page-change="handlePageChange" />
      <!-- 添加对话框组件 -->
      <HandleDialog v-model:visible="dialogVisible" :rowData="currentRow" />
      <!-- 有异议确认对话框 -->
      <HandleDialog v-model:visible="objectionDialogVisible" :rowData="{}" :isObjectionDialog="true"
        @confirm-objection="handleConfirmObjection" />
      <!-- 签字确认对话框 -->
      <HandleDialog v-model:visible="signatureDialogVisible" :rowData="{}" :isSignatureDialog="true"
        @confirm-signature="handleConfirmSignature" />

      <template #footer>
        <n-button type="primary" style="margin-right: 8px" @click="takeConfirmStore.toggleDrawer(false)">
          返回
        </n-button>
      </template>
    </n-drawer-content>
  </n-drawer>
</template>

<script setup lang="tsx">
import { ref, h, onMounted, computed, watch } from 'vue';
import { NButton, NDataTable, useMessage } from 'naive-ui';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import HandleDialog from "./component/dialog.vue";
import dayjs from 'dayjs';
import { fetchPreviousDateTakeAndReturnList, confirmOrDenyTakeAndReturn, } from '@/service/api/record';
// 新增代码（假设使用Pinia）
import { useAuthStore, useTakeConfirmStore } from '@/store';


const takeConfirmStore = useTakeConfirmStore();
const showDrawer = computed({
  get: () => takeConfirmStore.showDrawer,
  set: (value) => takeConfirmStore.toggleDrawer(value)
});

const authStore = useAuthStore();
const userId = computed(() => authStore.userInfo?.userId);
const message = useMessage();

// 存储API返回的id，后续会用到
const recordId = ref<any>(null);

// 存储统计数据
const takeNum = ref<number>(0); // 出库耗材种数
const returnNum = ref<number>(0); // 归还耗材种数

// 对话框状态管理
const objectionDialogVisible = ref(false);
const signatureDialogVisible = ref(false);


watch(() => takeConfirmStore.showDrawer, (newVal) => {
  if (newVal) {
    search();
  } else {
    // 可选：关闭时重置数据
    tableData.value = [];
    pagination.value.currentPage = 1;
  }
});

// 分页配置
const pagination = ref({
  totalItems: 100,
  pageSize: paginateSize,
  currentPage: 1
});

const handlePageChange = (newPage: number) => {
  pagination.value.currentPage = newPage;
  search();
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
    title: '生产厂家',
    key: 'manufacturer'
  },
  {
    title: '入库时间',
    key: 'inboundTime'
  },
  {
    title: '效期',
    key: 'expiryDate'
  },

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

//定义搜索方法 - 使用新的API函数
const search = async () => {
  try {
    // 计算前一天的日期
    const previousDate = dayjs().subtract(1, 'day').format('YYYY-MM-DD');

    const response = await fetchPreviousDateTakeAndReturnList({
      // 根据新API的参数要求设置
      page: pagination.value.currentPage,
      pagesize: pagination.value.pageSize,
      previousDate: previousDate, // 当前日期的前一天
      type: 'take' // 操作类型
    });

    // 检查响应是否包含错误
    if (response.error) {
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
    tableData.value = response.data.items; // 将processedItems赋值到表格
    pagination.value.totalItems = response.data.total; // total赋值到相应变量
    pagination.value.pageSize = response.data.pagesize; // pagesize赋值到相应变量
    pagination.value.currentPage = response.data.page; // page赋值到相应变量
    recordId.value = response.data.id; // id进行储存，在之后会用到

    // 更新统计数据
    takeNum.value = response.data.takeNum || 0; // 出库耗材种数
    returnNum.value = response.data.returnNum || 0; // 归还耗材种数
  }
  catch (error) {
    console.error('获取当日取用归还记录列表失败:', error);
    tableData.value = [];
    pagination.value.totalItems = 0;
    recordId.value = null;
    takeNum.value = 0;
    returnNum.value = 0;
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

// 处理确认有异议操作
const handleConfirmObjection = async () => {
  try {
    if (!recordId.value) {
      console.error('记录ID不存在');
      return;
    }

    if (!userId.value) {
      console.error('用户ID不存在');
      return;
    }

    const response = await confirmOrDenyTakeAndReturn({
      id: recordId.value, // 前一日取用归还记录的表的ID
      isObjection: true, // 有异议设置为true
      userID: Number(userId.value) // 确认人ID
    });

    if (response.error) {
      console.error('提交异议失败:', response.error);
      return;
    }
    message.success('提交异议成功');
    // 关闭对话框
    objectionDialogVisible.value = false;
    takeConfirmStore.toggleDrawer(false);
  } catch (error) {
    console.error('提交异议时发生错误:', error);
  }
};

// 处理"签字确认"按钮点击事件
const handleSignature = () => {
  signatureDialogVisible.value = true;
};

// 处理确认签字操作
const handleConfirmSignature = async (signatureData: string) => {
  try {
    if (!recordId.value) {
      console.error('记录ID不存在');
      return;
    }

    if (!userId.value) {
      console.error('用户ID不存在');
      return;
    }

    const response = await confirmOrDenyTakeAndReturn({
      id: recordId.value, // 前一日取用归还记录的表的ID
      isObjection: false, // 签字确认设置为false（无异议）
      signImage: signatureData, // 签字图片的base64数据
      userID: Number(userId.value) // 确认人ID
    });

    if (response.error) {
      console.error('签字确认失败:', response.error);
      return;
    }
    message.success('签字确认成功');
    // 关闭对话框
    signatureDialogVisible.value = false;
    takeConfirmStore.toggleDrawer(false);
  } catch (error) {
    console.error('签字确认时发生错误:', error);
  }
};

</script>

<style scoped>
.query-area {
  margin-bottom: 20px;
}
</style>
