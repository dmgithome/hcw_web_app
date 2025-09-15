<template>
  <n-card style="width: 100%" class="confirm-step">
    <div class="step-info">
      <p>手术名称：{{ data?.surgeryName }}</p>
      <p>患者名称：{{ data?.patientName }}</p>
      <p>手术时间：{{ data?.surgeryTime }}</p>
    </div>
    <div class="operation-info">
      <n-tag type="success" style="margin-top: 8px; margin-right: 8px">
        取用耗材：{{ takeList.length }}种，{{ takeTotalCount }}个
      </n-tag>
      <n-tag type="warning" style="margin-top: 8px">
        归还耗材：{{ returnList.length }}种，{{ returnTotalCount }}个
      </n-tag>
    </div>

    <n-data-table :columns="columns" :data="groupedMaterials" :bordered="true" style="margin-top: 24px" />

    <TablePaginate
      :total="pagination.totalItems"
      :page-size="pagination.pageSize"
      :current-page="pagination.currentPage"
      @page-change="handlePageChange"
    />

    <div class="action-buttons">
      <n-button type="primary" @click="handleConfirm">确认</n-button>
    </div>

    <!-- 详情弹窗 -->
    <n-modal
      v-model:show="detailModalShow"
      preset="card"
      title="耗材详情"
      :bordered="false"
      size="huge"
      closable
      style="width: 80%; height: 80vh"
    >
      <div class="detail-content">
        <n-descriptions label-placement="left" bordered>
          <n-descriptions-item label="手术名称">{{ data?.surgeryName }}</n-descriptions-item>
          <n-descriptions-item label="患者名称">{{ data?.patientName }}</n-descriptions-item>
          <n-descriptions-item label="手术时间">{{ data?.surgeryTime }}</n-descriptions-item>
          <n-descriptions-item label="耗材子编码">{{ currentMaterialCode }}</n-descriptions-item>
          <n-descriptions-item label="耗材名称">{{ currentMaterialName }}</n-descriptions-item>
          <n-descriptions-item label="规格型号">{{ currentMaterialSpec }}</n-descriptions-item>
        </n-descriptions>

        <n-data-table
          :columns="detailColumns"
          :data="currentMaterialDetails"
          :bordered="true"
          style="margin-top: 24px"
        />
      </div>
    </n-modal>
  </n-card>
</template>

<script setup lang="ts">
import { ref, computed, h, watch, onMounted, onUnmounted } from 'vue';
import { NButton, NCard, NDataTable, NModal, NDescriptions, NDescriptionsItem, NTag, useMessage } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import dayjs from 'dayjs';
import TablePaginate from '@/components/common/table-paginate.vue';
import type { ManagementTakeOrReturn } from '~/src/typings/stock';
// 导入 TablePaginate 组件
// 导入 createTakeAndReturnLogApi 接口
import { createTakeAndReturnLogApi } from '~/src/service/api';
// 添加必要的导入
import { useDeviceStore, useInventoryStore, useAuthStore } from '~/src/store';
import type { OperationRow } from './Step1SelectOperation.vue';

interface GroupedMaterial {
  no: number;
  materialCode: string;
  materialName: string;
  batch: string;
  count: number;
  factory: string;
  brand: string;
  spec: string;
  operationType: '取用' | '归还';
  details: ManagementTakeOrReturn.Consumable[];
}

interface DetailMaterialRow {
  materialCode: string;
  materialName: string;
  uniqueCode: string;
  batch: string;
  expiryDate: string;
  productionDate: string;
  factory: string;
  brand: string;
  spec: string;
}

const props = defineProps<{
  data: OperationRow;
  takeList: ManagementTakeOrReturn.Consumable[];
  returnList: ManagementTakeOrReturn.Consumable[];
}>();

// 处理数据 - 添加操作类型并合并列表
const processedMaterials = computed(() => {
  // 处理取用列表
  const takeMaterials = props.takeList.map(item => ({
    ...item,
    operationType: '取用' as const
  }));

  // 处理归还列表
  const returnMaterials = props.returnList.map(item => ({
    ...item,
    operationType: '归还' as const
  }));

  // 合并两个列表
  return [...takeMaterials, ...returnMaterials];
});

// 按耗材子编码分组
const groupedMaterials = computed(() => {
  const groups: Record<string, GroupedMaterial> = {};
  let index = 1;

  processedMaterials.value.forEach(item => {
    const key = `${item.code}-${item.operationType}`;

    if (!groups[key]) {
      groups[key] = {
        no: index++,
        materialCode: item.code,
        materialName: item.name,
        batch: item.batch,
        count: 1,
        factory: item.manufacturer,
        brand: item.brand,
        spec: item.spec,
        operationType: item.operationType,
        details: [item]
      };
    } else {
      groups[key].count++;
      groups[key].details.push(item);
    }
  });

  return Object.values(groups);
});

// 计算取用和归还的总数量
const takeTotalCount = computed(() => {
  return props.takeList.length;
});

const returnTotalCount = computed(() => {
  return props.returnList.length;
});

const page = ref(1);
const pageSize = ref(10);

// 替换原来的分页相关代码
const pagination = ref({
  totalItems: 0,
  pageSize: 10,
  currentPage: 1
});

// 计算当前页数据
const currentPageData = computed(() => {
  const start = (pagination.value.currentPage - 1) * pagination.value.pageSize;
  const end = start + pagination.value.pageSize;
  return groupedMaterials.value.slice(start, end);
});

// 更新分页总数
const updatePaginationTotal = () => {
  pagination.value.totalItems = groupedMaterials.value.length;
};

// 处理分页变化
const handlePageChange = (newPage: number) => {
  pagination.value = {
    ...pagination.value,
    currentPage: newPage
  };
  updatePaginationTotal();
};

// 添加watch监听groupedMaterials变化
watch(
  () => groupedMaterials.value.length,
  () => {
    updatePaginationTotal();
    // 当数据变化时自动重置到第一页
    if (pagination.value.currentPage !== 1) {
      pagination.value.currentPage = 1;
    }
  }
);

// 删除原来的page、pageSize和goToPage相关代码
// const page = ref(1)
// const pageSize = ref(10)
// const totalItems = computed(() => groupedMaterials.value.length)
// const totalPages = computed(() => Math.ceil(totalItems.value / pagination.value.pageSize))
// const goToPage = (newPage: number) => {
//   if (newPage >= 1 && newPage <= totalPages.value) {
//     page.value = newPage
//   }
// }

const columns: DataTableColumns<GroupedMaterial> = [
  {
    title: 'No.',
    key: 'no',
    width: 60,
    align: 'center'
  },
  {
    title: '耗材子编码',
    key: 'materialCode',
    align: 'center'
  },
  {
    title: '耗材名称',
    key: 'materialName',
    align: 'center'
  },
  {
    title: '批号',
    key: 'batch',
    align: 'center'
  },
  {
    title: '数量',
    key: 'count',
    align: 'center'
  },
  {
    title: '生产厂家',
    key: 'factory',
    align: 'center'
  },
  {
    title: '品牌',
    key: 'brand',
    align: 'center'
  },
  {
    title: '规格型号',
    key: 'spec',
    align: 'center'
  },
  {
    title: '操作类型',
    key: 'operationType',
    align: 'center',
    render: row =>
      h(
        NTag,
        {
          type: row.operationType === '取用' ? 'success' : 'warning',
          bordered: false
        },
        { default: () => row.operationType }
      )
  },
  {
    title: '操作',
    key: 'actions',
    align: 'center',
    render: row =>
      h(
        NButton,
        {
          size: 'small',
          onClick: () => handleDetail(row)
        },
        { default: () => '详情' }
      )
  }
];

// 详情弹窗相关状态
const detailModalShow = ref(false);
const currentMaterialCode = ref('');
const currentMaterialName = ref('');
const currentMaterialSpec = ref('');
const currentMaterialDetails = ref<DetailMaterialRow[]>([]);

const detailColumns: DataTableColumns<DetailMaterialRow> = [
  { title: '耗材子编码', key: 'materialCode', align: 'center' },
  { title: '耗材名称', key: 'materialName', align: 'center' },
  { title: '批号', key: 'batch', align: 'center' },
  { title: '唯一码', key: 'uniqueCode', align: 'center' },
  { title: '生产厂家', key: 'factory', align: 'center' },
  { title: '品牌', key: 'brand', align: 'center' },
  { title: '规格型号', key: 'spec', align: 'center' },
  { title: '失效日期', key: 'expiryDate', align: 'center' },
  { title: '生产日期', key: 'productionDate', align: 'center' }
];

const handleDetail = (row: GroupedMaterial) => {
  currentMaterialCode.value = row.materialCode;
  currentMaterialName.value = row.materialName;
  currentMaterialSpec.value = row.spec;
  currentMaterialDetails.value = row.details.map(item => ({
    uniqueCode: item.rfid,
    batch: item.batch,
    expiryDate: item.expiryDate,
    productionDate: item.productionDate,
    factory: item.manufacturer,
    brand: item.brand,
    spec: item.spec,
    materialCode: item.code,
    materialName: item.name
  }));
  detailModalShow.value = true;
};

const emit = defineEmits(['back', 'complete', 'resetSteps']);

const message = useMessage();
const loading = ref(false);
// 新增：自动提交定时器
const autoSubmitTimer = ref<NodeJS.Timeout | null>(null);

// 监听数据加载完成后启动定时器
watch(
  [() => props.takeList, () => props.returnList],
  ([newTakeList, newReturnList]) => {
    // 当取用列表或归还列表有数据时开始计时
    if ((newTakeList.length > 0 || newReturnList.length > 0) && !autoSubmitTimer.value) {
      autoSubmitTimer.value = setTimeout(() => {
        if (!loading.value) {
          message.warning('30秒内未操作，自动提交取用归还记录');
          handleConfirm();
        }
      }, 30000);
    }
  },
  { immediate: true }
);

// 组件挂载时仅初始化，不启动定时器
onMounted(() => {
  // 清空定时器变量
  autoSubmitTimer.value = null;
});

// 组件卸载时清除定时器
onUnmounted(() => {
  if (autoSubmitTimer.value) {
    clearTimeout(autoSubmitTimer.value);
  }
});

// 更新接口定义
export interface CreateTakeAndReturnLogParams {
  takeList: ManagementTakeOrReturn.Consumable[];
  returnList: ManagementTakeOrReturn.Consumable[];
  cabinetID: number;
  userID: number;
  openDoorTime: string;
  closeDoorTime: string;
  mode: 'surgery' | 'normal';
  surgeryInfo: {
    surgeryId: string;
    surgeryCode: string;
    pentientId: string;
    patientName: string;
  };
}

const handleConfirm = async () => {
  // 清除自动提交定时器
  if (autoSubmitTimer.value) {
    clearTimeout(autoSubmitTimer.value);
    autoSubmitTimer.value = null;
  }
  // 获取必要的store
  const authStore = useAuthStore();
  const deviceStore = useDeviceStore();
  const inventoryStore = useInventoryStore();

  // 获取当前用户信息
  const userID = Number(authStore.userInfo?.userId);

  // 获取当前设备信息（根据实际场景调整）
  const mainCabinet = deviceStore.getMainCabinet;
  const cabinetID = Number(mainCabinet?.id || 0);

  // 获取开门和关门时间 (参考scanDialog.vue的方式)
  const macAddress = mainCabinet?.macAddress || '';
  const openDoorTime = inventoryStore.inventoryInfo[macAddress]?.openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss');
  const closeDoorTime =
    inventoryStore.inventoryInfo[macAddress]?.closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss');

  console.log('手术信息', props.data);
  // 准备接口参数
  const params: CreateTakeAndReturnLogParams = {
    surgeryInfo: {
      surgeryId: props.data.surgeryId,
      surgeryCode: props.data.surgeryCode,
      pentientId: props.data.patientId,
      patientName: props.data.patientName
    },
    mode: 'surgery',
    takeList: props.takeList,
    returnList: props.returnList,
    cabinetID,
    userID,
    openDoorTime,
    closeDoorTime
  };

  try {
    loading.value = true;
    const { error, message: msg } = await createTakeAndReturnLogApi(params);
    if (error) {
      message.error(`创建记录失败: ${error.msg || '未知错误'}`);
      return;
    }
    message.success(`${msg}`);
    emit('complete');
    // 新增：触发重置事件
    // emit('resetSteps')
  } catch (e) {
    message.error(`创建记录异常: ${e instanceof Error ? e.message : '未知异常'}`);
  } finally {
    loading.value = false;
  }
};

// 删除 handleCancel 函数
// const handleCancel = () => {
//   emit('back')
// }
</script>

<style scoped>
/* 删除自定义分页样式 */
/* .custom-pagination { ... } */
.step-info {
  display: flex;
  justify-content: space-between;
}
.step-info p {
  margin: 8px 0;
}
.custom-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: 16px;
  padding: 8px 0;
}

/* .page-info {
  margin-left: 16px;
  color: #666;
  font-size: 14px;
} */
.confirm-step {
  width: 1000px;
  margin: 0 auto;
  padding: 24px;
}

.operation-info {
  margin: 16px 0;
  padding: 12px;
  background-color: #f8f8f8;
  border-radius: 4px;
}

.action-buttons {
  display: flex;
  justify-content: flex-end;
  margin-top: 24px;
}

.detail-content {
  padding: 12px;
  height: calc(100% - 24px); /* 减去padding的高度 */
  overflow-y: auto; /* 垂直方向溢出时显示滚动条 */
}
</style>
