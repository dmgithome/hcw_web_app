<template>
  <div>
    <n-drawer
      title="取用归还记录"
      :show="visible"
      placement="right"
      style="height: 100%; width: 100%"
      @update:show="$emit('update:visible', $event)"
    >
      <n-drawer-content>
        <template #header>
          <div style="display: flex; align-items: center">
            <img
              src="/highvalue/returnhome.png"
              style="width: 58px; height: 58px; margin-right: 24px; margin-top: 0px; cursor: pointer"
              @click="$emit('update:visible', false)"
            />
            取用归还记录
          </div>
        </template>
        <n-card content-style="overflow-x: auto; padding: 20px">
          <!-- 描述信息部分 -->
          <div v-for="(info, MAC) in inventoryStore.inventoryInfo" :key="MAC">
            <div
              v-if="(info.consumables && info.consumables?.takeList.length > 0) || info.consumables?.returnList.length"
            >
              <n-descriptions
                :column="3"
                class="mb-4"
                label-placement="left"
                :label-style="{ width: '100px', textAlign: 'right' }"
              >
                <n-descriptions-item label="操作人">{{ info.userName }}</n-descriptions-item>
                <n-descriptions-item label="取用数量">
                  {{ info.consumables?.takeList?.length ?? 0 }}
                </n-descriptions-item>
                <n-descriptions-item label="归还数量">
                  {{ info.consumables?.returnList?.length ?? 0 }}
                </n-descriptions-item>
              </n-descriptions>
            </div>
          </div>

          <!-- 数据表格部分 -->
          <n-data-table
            :columns="columns"
            :data="tableData"
            :row-key="row => row.id"
            style="min-width: 45vw; max-width: 95vw; table-layout: fixed"
            :virtual-scroll="true"
            :max-height="'70vh'"
          />

          <div class="mb-3">
            <LocationSelect v-model="toLocationId" auto-fill-default />
          </div>
          <template #footer>
            <div class="flex justify-between items-center">
              <div v-for="(info, MAC) in inventoryStore.inventoryInfo" :key="MAC" class="flex gap-2">
                <n-button
                  v-if="info.consumables.takeList.length > 0 || info.consumables.returnList.length > 0"
                  type="primary"
                  @click="handleSubmit(MAC)"
                >
                  提交{{ deviceStore.getDevicesObj[MAC].name || MAC }}
                </n-button>
              </div>
            </div>
          </template>
        </n-card>
        <!-- 底部操作按钮 -->
        <!-- 修改底部操作按钮 -->

        <template #footer>
          <div class="flex" style="width: 100%; justify-content: end">
            <n-button type="primary" style="margin: 0px 10px" @click="handleSubmit()">全部提交</n-button>
            <!-- <n-button @click="$emit('update:visible', false)">返回首页</n-button> -->
            <n-button
              v-if="inventoryCountingMethod"
              type="primary"
              style="margin: 0px 10px"
              @click="handleReturnByHightRfid"
            >
              归还耗材
            </n-button>
          </div>
        </template>
      </n-drawer-content>
    </n-drawer>
    <!-- 未上架耗材提示 -->
    <n-modal
      :show="showNotInStockDialog"
      title="耗材异常提示"
      preset="dialog"
      type="warning"
      style="width: auto"
      @update:show="showNotInStockDialog = $event"
    >
      <n-card title="" style="min-width: 45vw; max-width: 50vw" content-style="overflow-x: auto; padding: 2px">
        <div v-for="(info, index) in notInStockDataListofRFID" :key="index">
          <n-descriptions
            :column="2"
            class="mb-4"
            label-placement="left"
            :label-style="{ width: '100px', textAlign: 'right' }"
          >
            <n-descriptions-item :label="info.CabinetName + ' 存在未上架耗材，请及时处理'">
              <div class="flex flex-wrap gap-2">
                <div v-for="(item, i) in info.RFIDlist" :key="i" class="flex items-center gap-2">
                  <span>{{ item }}</span>
                </div>
              </div>
            </n-descriptions-item>
          </n-descriptions>
        </div>
        <template #footer>
          <div class="flex justify-end">
            <n-button type="primary" @click="handleNotInStockConfirm">确认</n-button>
          </div>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, h, nextTick, computed } from 'vue';
import type { DataTableColumns } from 'naive-ui';
import { NButton, useMessage } from 'naive-ui';
import { debounce } from 'lodash-es';
import dayjs from 'dayjs';
import { createTakeAndReturnLogApi } from '@/service/api';
import LocationSelect from '@/components/location/LocationSelect.vue';
import { ManagementTakeOrReturn } from '@/typings/stock.d';
import { useAuthStore, useInventoryStore, useDeviceStore, useSystemStore } from '~/src/store';

// 更新InventoryItem接口
interface InventoryItem {
  id: string;
  cabinet: string;
  userID: number; // 新增用户ID字段
  userName: string; // 新增用户名称字段
  rfid: string;
  name: string;
  subCode: string;
  spec: string;
  brand: string;
  batch: string;
  type: 'take' | 'return' | 'error';
}

const message = useMessage();
const inventoryStore = useInventoryStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const toLocationId = ref<string>('');
// 新增状态
const pendingTimers = ref<Record<string, NodeJS.Timeout>>({});
const showNotInStockDialog = ref<boolean>(false);
const authStore = useAuthStore();
// inventoryCountingMethod computed
const inventoryCountingMethod = computed(() => {
  // 仅保留读码器/扫码两种方式，高频判断恒为false
  return false;
});

// 更新表格列配置
const columns: DataTableColumns<InventoryItem> = [
  { title: '序号', key: 'index', render: (_, index) => index + 1 },
  {
    title: '操作货柜',
    key: 'cabinet'
  },
  { title: '唯一码', key: 'rfid' },
  { title: '耗材名称', key: 'name' },
  { title: '耗材子编码', key: 'subCode' },
  { title: '规格型号', key: 'spec' },
  { title: '品牌', key: 'brand' },
  { title: '批号', key: 'batch' },
  { title: '用户名称', key: 'userName' }, // 新增用户名称
  {
    title: '类型',
    key: 'type',
    render: row => (row.type === 'take' ? '取用' : '归还')
  },
  {
    title: '操作',
    key: 'actions',
    render: row =>
      h(
        NButton,
        {
          size: 'small',
          type: 'error',
          onClick: () => handleRemove(row)
        },
        { default: () => '移除' }
      )
  }
];

// 示例数据（实际应从props或API获取）
const tableData = ref<InventoryItem[]>([]);
const takeCount = ref(0);
const returnCount = ref(0);
// 未上架耗材院内码信息列表
const notInStockDataListofRFID = ref<{ RFIDlist: string[]; CabinetName: string }[]>([]);

// 监听数据变化
// 统一定义类型
interface CommonItem {
  rfid: string;
  name: string;
  code: string;
  spec: string;
  brand: string;
  batch: string;
}

interface CabinetData {
  cabinetName: string;
  userID: number;
  userName: string;
  cabinetID: number;
  openDoorTime: string;
  closeDoorTime: string;
  RFID: {
    errorData?: CommonItem[];
    takeList?: CommonItem[];
    returnList?: CommonItem[];
  };
}

// 数据转换函数
const transformItems = (
  items: CommonItem[] | undefined,
  type: 'take' | 'return' | 'error',
  MAC: string,
  cabinetData: CabinetData
) => {
  return (
    items?.map((item, index) => ({
      id: `${MAC}-${type}-${index}`,
      cabinet: cabinetData.cabinetName,
      userID: cabinetData.userID,
      userName: cabinetData.userName,
      cabinetID: cabinetData.cabinetID,
      rfid: item.rfid,
      name: item.name,
      subCode: item.code,
      spec: item.spec,
      brand: item.brand,
      batch: item.batch,
      type,
      timestamp: Date.now() // 添加时间戳(自动提交)
    })) || []
  );
};

// 未上架耗材提示确认按钮
const handleNotInStockConfirm = () => {
  showNotInStockDialog.value = false;
  notInStockDataListofRFID.value = [];
};

// 移除处理方法
function handleRemove(row: InventoryItem) {
  // 从表格数据中移除
  const index = tableData.value.findIndex(item => item.id === row.id);
  if (index > -1) {
    tableData.value.splice(index, 1);
  }

  // 从store中移除对应数据
  const [MAC, type] = row.id.split('-');
  const targetList = type === 'take' ? 'takeList' : type === 'return' ? 'returnList' : 'errorData';

  // 更新inventoryInfo数据
  // if (inventoryStore.inventoryInfo[MAC]?.consumables?.[targetList]) {
  //   const list = inventoryStore.inventoryInfo[MAC].consumables[targetList]
  //   const itemIndex = list.findIndex((item: CommonItem) => item.rfid === row.rfid)
  //   if (itemIndex > -1) {
  //     list.splice(itemIndex, 1)
  //   }
  // }

  // 更新takeOrReturnResult数据
  const resultEntries = Array.from(inventoryStore.takeOrReturnResult.entries());
  resultEntries.forEach(([mac, result]) => {
    const updatedResult = { ...result };

    ['takeList', 'returnList', 'errorData'].forEach(listType => {
      updatedResult[listType as 'takeList' | 'returnList' | 'errorData'] = (
        updatedResult[listType as 'takeList' | 'returnList' | 'errorData'] as CommonItem[]
      ).filter(item => item.rfid !== row.rfid);
    });

    const isEmpty = ['takeList', 'returnList', 'errorData'].every(
      listType => (updatedResult[listType as 'takeList' | 'returnList' | 'errorData'] as CommonItem[]).length === 0
    );
    if (isEmpty) {
      inventoryStore.takeOrReturnResult.delete(mac);
      inventoryStore.setInventoryVisibility(false);
    } else {
      inventoryStore.takeOrReturnResult.set(mac, updatedResult);
    }
  });

  // 清除对应MAC的定时器
  if (pendingTimers.value[MAC]) {
    clearTimeout(pendingTimers.value[MAC]);
    delete pendingTimers.value[MAC];
  }
}

async function handleSubmit(mac?: string) {
  try {
    // 将 from/to 注入 store 的提交流程（若 store 内部落到 createTakeAndReturnLogApi）
    await inventoryStore.submitTakeOrResult(mac, { to_location_id: toLocationId.value });
    // 清空表格和计数
    // tableData.value = [];
    // takeCount.value = 0;
    // returnCount.value = 0;
    // emit('update:inventory-data', {});
    emit('update:visible', false);
  } catch (e: any) {
    console.log(`接口异常: ${e.message}`);
  }
}

// 更新emit部分
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  // (e: 'update:inventory-data', value: Record<string, any>): void // 新增emit类型
  (e: 'update:visible', value: boolean): void;
}>();

// 通过props控制显示
const props = defineProps<{
  visible: boolean;
}>();

// 提取数据加载逻辑为独立方法
// 新增已处理MAC集合
const processedMACs = ref(new Set<string>());

async function loadInventoryData(isInitialLoad = false) {
  if (isInitialLoad) {
    // 初次加载清空所有数据
    tableData.value = [];
    takeCount.value = 0;
    returnCount.value = 0;
    processedMACs.value.clear();
  }
  for (const [MAC, info] of Array.from(inventoryStore.takeOrReturnResult.entries())) {
    // 跳过已处理且非初次加载的MAC
    // if (!isInitialLoad && processedMACs.value.has(MAC)) return;

    // 标记为已处理
    // processedMACs.value.add(MAC);
    const { takeList, returnList, errorData, notInStockData } = info;
    // 转换各类型数据
    const takeItems = transformItems(takeList, 'take', MAC, {
      cabinetName: info.cabinetName || '未知货柜',
      userName: info.userName || '',
      userID: Number(info.userID),
      cabinetID: Number(info.cabinetID),
      openDoorTime: info.openDoorTime || '',
      closeDoorTime: info.closeDoorTime || '',
      RFID: { takeList }
    });

    const returnItems = transformItems(returnList, 'return', MAC, {
      cabinetName: info.cabinetName || '未知货柜',
      userID: Number(info.userID),
      userName: info.userName || '',
      cabinetID: Number(info.cabinetID),
      openDoorTime: info.openDoorTime || '',
      closeDoorTime: info.closeDoorTime || '',
      RFID: { returnList }
    });

    const errorItems = transformItems(errorData, 'error', MAC, {
      cabinetName: info.cabinetName || '',
      userID: Number(info.userID),
      userName: info.userName || '',
      cabinetID: Number(info.cabinetID),
      openDoorTime: info.openDoorTime || '',
      closeDoorTime: info.closeDoorTime || '',
      RFID: { errorData }
    });

    // 增强数据更新逻辑
    const currentRFIDs = new Set<string>();

    // 收集当前所有有效RFID
    takeItems.concat(returnItems, errorItems).forEach(item => currentRFIDs.add(`${item.rfid}-${item.cabinet}`));

    // 移除不存在于当前数据中的条目
    const currentDataMap = new Map();
    takeItems.concat(returnItems, errorItems).forEach(item => {
      const compositeKey = `${item.rfid}-${item.cabinet}`;
      currentDataMap.set(compositeKey, item);
    });
    tableData.value = Array.from(currentDataMap.values());

    await nextTick();
    // tableData.value = [...tableData.value];
    // 新增数据更新逻辑
    const updateOrAddItem = (newItem: InventoryItem) => {
      const compositeKey = `${newItem.rfid}-${newItem.cabinet}`;
      const existingIndex = tableData.value.findIndex(item => `${item.rfid}-${item.cabinet}` === compositeKey);

      if (existingIndex > -1) {
        // 更新已存在项
        tableData.value[existingIndex] = newItem;
      } else {
        // 添加新项
        tableData.value.push(newItem);
      }
    };

    // 修改数据添加方式
    takeItems.forEach(updateOrAddItem);
    returnItems.forEach(updateOrAddItem);
    errorItems.forEach(updateOrAddItem);

    // 处理未上架耗材信息
    if (notInStockData?.length) {
      // 如果这个MAC的未上架耗材信息已经存在，则更新，否则添加新的信息
      const existingIndex = notInStockDataListofRFID.value.findIndex(
        item => item.CabinetName === (deviceStore.getDeviceBymac(MAC)?.name || MAC)
      );
      if (existingIndex > -1) {
        // 更新已存在的信息
        notInStockDataListofRFID.value[existingIndex].RFIDlist = notInStockData;
      } else {
        notInStockDataListofRFID.value.push({
          RFIDlist: notInStockData,
          CabinetName: deviceStore.getDeviceBymac(MAC)?.name || MAC
        });
      }

      // 显示未上架耗材提示
      showNotInStockDialog.value = true;
    }
  }
}

async function handleReturnByHightRfid() {
  // 提交本次取用记录
  message.info('正在提交所有取用记录...');
  await handleSubmit();
  // 调用全盘接口
  try {
    // 获取所有货柜MAC地址
    const allCabinets = deviceStore.devices.map(d => d.macAddress);

    // 并行调用所有货柜的高频盘点
    await Promise.all(allCabinets.map(mac => inventoryStore.startHighFrequencyInventory(mac, 'Full')));
    // message.success("已启动所有货柜的高频盘点");
  } catch (e) {
    console.error('高频盘点启动失败:', e);
    message.error('高频盘点启动失败，请检查设备连接状态');
  }
}

// 修改watch监听逻辑
watch(
  () => props.visible,
  newVisible => {
    if (newVisible) {
      loadInventoryData(true); // 强制初始化加载
    }
  },
  { immediate: true }
);
const takeOrReturnEntries = computed(() => Array.from(inventoryStore.takeOrReturnResult.entries()));
// 新增对takeOrReturnResult的监听
watch(
  takeOrReturnEntries,
  (newVal, oldVal) => {
    if (props.visible) {
      // 通用监听所有MAC地址的变化
      const hasChanges = newVal.some(([mac, currItem]) => {
        const prevItem = oldVal.find(([m]) => m === mac)?.[1];
        return (
          prevItem?.returnList?.length !== currItem?.returnList?.length ||
          prevItem?.takeList?.length !== currItem?.takeList?.length ||
          dayjs(prevItem?.timeStamp).valueOf() !== dayjs(currItem?.timeStamp).valueOf()
        );
      });

      if (hasChanges) {
        if (inventoryStore.takeOrReturnResult.size === 0) {
          emit('update:visible', false);
          return;
        }
        loadInventoryData(false);
      }
      // 判断是否为空
      if (newVal.length === 0) {
        emit('update:visible', false);
      }
    }
  },
  { deep: true }
);

// watch(
//   () => inventoryStore.inventoryInfo,
//   (newVal) => {
//     if (props.visible) {
//       message.info("增量追加数据")
//       loadInventoryData(); // 增量追加
//     }
//   },
//   { deep: true }
// );

// // 监听表格数据变化
// watch(tableData, (newVal) => {
//   console.log('表格数据变化:', newVal);
//   newVal.forEach(item => {
//     const mac = item.id.split('-')[0];
//     if (!pendingTimers.value[mac]) {
//       pendingTimers.value[mac] = setTimeout(() => autoSubmit(mac), 30000);
//     }
//   });
// }, { deep: true });
</script>

<style scoped>
/* 优化弹窗容器 */
.n-modal {
  max-width: 90vw;
  min-width: 1280px;
}

/* 卡片标题样式 */
.n-card__header {
  padding: 20px 24px;
  border-bottom: 1px solid rgba(224, 224, 224, 0.6);
}

/* 描述信息区块 */
.n-descriptions {
  margin: 16px 0;
  border-radius: 8px;
  padding: 12px;

  :deep(.n-descriptions-table) {
    width: 100%;

    .n-descriptions-table-row {
      td,
      th {
        padding: 8px 12px;
      }
    }
  }
}

/* 数据表格优化 */
.n-data-table {
  margin: 16px 0;
  border: 1px solid #f0f0f0;

  :deep(th) {
    background: #fafafa;
    font-weight: 600;
    color: rgba(0, 0, 0, 0.85);
  }

  :deep(td) {
    vertical-align: middle;
  }
}

/* 底部按钮组 */
.n-card__footer {
  padding: 16px 24px;
  border-top: 1px solid rgba(224, 224, 224, 0.6);

  .flex {
    gap: 12px;

    .n-button {
      min-width: 120px;
      transition: all 0.3s;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }
    }
  }
}

/* 响应式优化 */
@media (max-width: 1366px) {
  .n-modal {
    min-width: 90vw;
    max-width: 90vw;
  }

  .n-data-table {
    min-width: auto;
  }
}
</style>
