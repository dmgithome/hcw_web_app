<template>
  <div class="flex items-center mb-4">
    <h2 class="text-xl font-bold" style="font-size: 24px !important">RFID库存盘点</h2>
  </div>
  <!-- 使用 flex 布局 -->
  <div class="flex h-screen">
    <!-- 现有页面内容，占 4/5 -->
    <div class="flex-4 p-4">
      <div class="flex justify-end mb-4">
        <n-button type="primary" @click="handleFullInventory">整库盘点</n-button>
      </div>

      <div class="-ml-4 mr-0">
        <!-- 重置右边距，与整库盘点对齐 -->
        <n-data-table :columns="columns" :data="tableData" :virtual-scroll="true" :max-height="'70vh'" />
      </div>
      <!-- 添加对话框组件 -->
      <Dialog
        v-model:visible="dialogVisible"
        :row-data="currentRow"
        @submit="handleDialogSubmit"
        @update:rowData="handleRowDataUpdate"
      />
    </div>
    <!-- 显示当前货柜的在线情况，占 1/5 -->
    <div class="flex-1 p-4 border-l">
      <h2 class="mb-7">货柜在线情况</h2>
      <!-- 使用 NCard 组件展示货柜在线情况 -->
      <div class="space-y-2">
        <n-card
          v-for="(cabinet, index) in cabinetOnlineStatus"
          :key="index"
          :footer-style="{ padding: 0, borderTop: 'none' }"
          class="relative rounded-lg overflow-hidden h-30"
          @click.stop="handleCabinetClick(cabinet)"
        >
          <template #header>
            <div class="flex flex-col items-center gap-1 px-4 pt-2 relative">
              <n-spin
                v-if="cabinet.isLoading"
                size="medium"
                class="absolute -top-0 -right-0"
                :style="{ transform: 'scale(0.8)' }"
              >
                <template #description>
                  <span class="text-sm font-medium text-primary">正在盘点中...</span>
                </template>
              </n-spin>
              <span class="text-gray-600 text-lg">{{ cabinet.name }}</span>
              <span class="text-gray-500 text-sm">{{ cabinet.ipAddress }}</span>
              <n-badge
                :color="cabinet.status === 'online' ? '#09bb07' : '#ff4d4f'"
                :value="cabinet.status === 'online' ? '在线' : '离线'"
                size="large"
                class="absolute -right-5 -top-3 text-sm"
                :style="{ fontSize: '14px' }"
              />
            </div>
          </template>
        </n-card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, h, onMounted, onUnmounted, computed } from 'vue';
import { NDataTable, NButton, useMessage } from 'naive-ui';
// 引入对话框组件
import { debounce } from 'lodash-es';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '@/store';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { ManagementInventory } from '@/typings/stock.d';
import { batchInventoryAPI, stockCheckApi, highFrequencyInventoryAPI } from '@/service/api';
import { createTableHeader } from '@/composables/table-header';
import { TranscodingUtils } from '~/src/utils/transcoding';
import Dialog from './component/dialog.vue';

const deviceStore = useDeviceStore();
const authStore = useAuthStore();
const mqttStore = useMqttStore();
const systemStore = useSystemStore();
const message = useMessage();
const duration = computed(() => {
  return systemStore.systemSettings?.inventoryCountingTime || 5;
});

const EPCList = ref<string[]>([]);
// 新增货柜RFID存储结构
const cabinetRFIDMap = ref<{
  [mac: string]: ManagementInventory.InventoryApiParams;
}>({});

// 定义对话框显示状态
const dialogVisible = ref(false);
// 定义当前行数据
// 在文件顶部添加类型导入

// 修改 currentRow 初始化
const currentRow = ref<ManagementInventory.InventoryResult>({
  cabinetName: '',
  stockNum: 0,
  realStockNum: 0,
  validateResult: ManagementInventory.ValidateResult.Normal,
  detailData: [] // 需要明确数组元素类型
});

// 添加事件处理函数
const handleDialogSubmit = (validatedData: ManagementInventory.InventoryResult) => {
  // 通过ID查找对应记录
};

// 定义重新盘点方法
const handleReInventory = (row: any) => {
  console.log(`开始对 ${row.cabinetName} 进行重新盘点`);

  // 根据货柜名称查找对应的 货柜信息
  const cabinet = cabinetOnlineStatus.value.find(cabinet => cabinet.name === row.cabinetName);
  handleCabinetClick(cabinet);
};

// 处理查看明细点击事件
const handleDetail = (row: ManagementInventory.InventoryResult) => {
  currentRow.value = row;
  dialogVisible.value = true;
};

// 表格列配置
const columns = ref([
  { title: () => createTableHeader('货柜名称'), key: 'cabinetName' },
  {
    title: () => createTableHeader('库存数量'),
    key: 'stockNum',
    render: (row: ManagementInventory.InventoryResult) => h('span', row.stockNum)
  },
  {
    title: () => createTableHeader('实盘数量'),
    key: 'realStockNum',
    render: (row: ManagementInventory.InventoryResult) => h('span', row.realStockNum)
  },
  {
    title: () => createTableHeader('校验结果'),
    key: 'validateResult',
    render: (row: ManagementInventory.InventoryResult) => {
      const color = row.validateResult === ManagementInventory.ValidateResult.Normal ? 'green' : 'orange';
      const text = row.validateResult === ManagementInventory.ValidateResult.Normal ? '正常' : '异常';
      return h('span', { style: { color } }, text);
    }
  },
  {
    title: () => createTableHeader('差异明细'),
    key: 'detailData',
    render: (row: ManagementInventory.InventoryResult) => {
      return h(
        'span',
        {
          onClick: () => handleDetail(row),
          style: {
            color: 'green',
            textDecoration: 'underline',
            cursor: 'pointer'
          }
        },
        `查看 ${row.detailData.length} 条明细`
      );
    }
  },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    render: (row: any) => {
      return h(
        NButton,
        {
          type: 'primary',
          onClick: e => {
            e.stopPropagation(); // 阻止事件冒泡
            handleReInventory(row);
          }
        },
        '重新盘点'
      );
    }
  }
]);

// 表格数据示例
const tableData = ref<ManagementInventory.InventoryResult[]>([]);

// 模拟货柜在线情况数据
const cabinetOnlineStatus = ref(
  deviceStore.devices.map(device => {
    return {
      ...device,
      isLoading: false
    };
  })
);

const handleFullInventory = async () => {
  try {
    message.info('开始正在启动盘点程序...');
    // 遍历所有货柜
    for (const cabinet of cabinetOnlineStatus.value) {
      if (cabinet.status === 'online') {
        // 使用 await 会阻塞循环，形成同步执行
        cabinet.isLoading = true;
        // 已移除全盘盘点，仅保留读码器/扫码方式
        message.warning('当前仅支持读码器/扫码方式，已不支持全盘盘点');
        cabinet.isLoading = false;
      }
    }
    // message.success('整库盘点指令已发送');
  } catch (error: any) {
    message.error(`整库盘点失败: ${error.message}`);
  } finally {
  }
};

// 根据单个货柜进行盘点
const handleCabinetClick = async (cabinet: any) => {
  // cabinet.status === 'online'
  if (cabinet.status !== 'online') {
    message.error(`${cabinet.name} 处于离线状态，无法进行库存盘点`);
    return;
  }
  message.warning('当前仅支持读码器/扫码方式，已不支持全盘盘点');
};

onMounted(() => {
  systemStore.updateInventoryType('validate');
  // 监听盘点消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, payload => {
    let { EPC, IP } = payload;
    console.log('收到库存盘点开始消息：', EPC, IP);
    try {
      EPC = EPC.replace(/\s+/g, '');

      if (EPC) {
        console.log('EPC:', EPC);
        // 检查IP地址是否存在
        if (IP) {
          // 如果IP地址已存在，更新对应的rfidList
          const decodedEPC = EPC;

          if (cabinetRFIDMap.value[IP]) {
            if (!cabinetRFIDMap.value[IP].rfidList.includes(decodedEPC)) {
              cabinetRFIDMap.value[IP].rfidList.push(decodedEPC);
            }
          } else {
            // 从deviceStore获取货柜信息（假设有对应方法）
            const cabinetInfo = deviceStore.getDeviceBymac(IP);
            console.log('标签:cabinetInfo:', cabinetInfo);
            if (cabinetInfo?.id && cabinetInfo?.name) {
              // 添加空值检查
              cabinetRFIDMap.value[IP] = {
                cabinetID: cabinetInfo.id,
                cabinetName: cabinetInfo.name,
                rfidList: [decodedEPC]
              };
            } else {
              console.error(`未找到IP为${IP}的货柜信息`); // 改为console.error避免阻塞流程
              return; // 新增return防止后续操作
            }
          }
        }
      } else {
        message.error('mqtt数据中未携带IP地址，请检查消息体结构');
      }

      // 更新EPC列表（保持原有逻辑）
      if (!EPCList.value.includes(EPC)) {
        EPCList.value.push(EPC);
      }
    } catch (e) {
      console.error('数据处理异常:', e);
    }
  });

  // 在防抖函数中添加空值检查
  // 已移除全盘盘点结果监听
});

// 添加处理函数
const handleRowDataUpdate = (updatedData: ManagementInventory.InventoryResult) => {
  const index = tableData.value.findIndex(item => item.cabinetName === updatedData.cabinetName);
  if (index !== -1) {
    tableData.value.splice(index, 1, updatedData);
  }
};
onUnmounted(() => {
  systemStore.updateInventoryType('other');
});
</script>

<style scoped>
/* 定义 flex 布局 */
.flex-4 {
  flex: 4;
}

.flex-1 {
  flex: 1;
}

.border-l {
  border-left: 1px solid #e5e7eb;
  /* 修改此处颜色值 */
}

/* 深色模式覆盖 */
.dark .border-l {
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  border-right: 1px solid #3f3f44;
}
</style>
