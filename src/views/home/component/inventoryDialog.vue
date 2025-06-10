<template>
  <n-modal :show="visible" @update:show="$emit('update:visible', $event)" preset="dialog" style="width: auto">
    <n-card title="库存操作记录" style="width: 1400px; min-width: 1200px; max-width: 95vw"
      content-style="overflow-x: auto; padding: 20px">
      <!-- 描述信息部分 -->
      <div v-for="(info, MAC) in inventoryStore.inventoryInfo" :key="MAC">
        <div v-if="(info.consumables && info.consumables?.takeList.length > 0 ||info.consumables?.returnList.length)">
          <n-descriptions :column="3" class="mb-4" label-placement="left"
            :label-style="{ width: '100px', textAlign: 'right' }">
            <n-descriptions-item label="操作人">{{ info.userName }}</n-descriptions-item>
            <n-descriptions-item label="取用数量">{{ info.consumables?.takeList?.length ?? 0 }}</n-descriptions-item>
            <n-descriptions-item label="归还数量">{{ info.consumables?.returnList?.length ?? 0 }}</n-descriptions-item>
          </n-descriptions>
        </div>
      </div>

      <!-- 数据表格部分 -->
      <n-data-table :columns="columns" :data="tableData" :row-key="row => row.id"
        style="width: 100%; min-width: 1200px; table-layout: fixed" :scroll-x="1400" />
      <!-- 底部操作按钮 -->
      <template #footer>
        <div class="flex justify-end gap-4">
          <n-button type="primary" @click="handleSubmit">
            确认
          </n-button>
        </div>
      </template>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { DataTableColumns } from 'naive-ui'
import { useMessage } from 'naive-ui'
import { useAuthStore, useInventoryStore, useDeviceStore } from "~/src/store"
import { createTakeAndReturnLogApi } from "@/service/api"
import { ManagementTakeOrReturn } from "@/typings/stock.d"


// 更新InventoryItem接口
interface InventoryItem {
  id: string
  cabinet: string
  userID: number  // 新增用户ID字段
  userName: string  // 新增用户名称字段
  rfid: string
  name: string
  subCode: string
  spec: string
  brand: string
  batch: string
  type: 'take' | 'return' | 'error'
}

const message = useMessage();
const inventoryStore = useInventoryStore();
const deviceStore = useDeviceStore();
const deviceList = ref(deviceStore.getDevicesObj);


// 更新表格列配置
const columns: DataTableColumns<InventoryItem> = [
  { title: '序号', key: 'index', render: (_, index) => index + 1 },
  {
    title: '操作货柜', key: 'cabinet', render: (row) => {
      const device = deviceList.value[row.cabinet];
      return device ? device.name : row.cabinet;
    }
  },
  { title: '唯一码', key: 'rfid' },
  { title: '耗材名称', key: 'name' },
  { title: '耗材子编码', key: 'subCode' },
  { title: '规格型号', key: 'spec' },
  { title: '品牌', key: 'brand' },
  { title: '批号', key: 'batch' },
  { title: '用户名称', key: 'userName' },  // 新增用户名称
  {
    title: '类型',
    key: 'type',
    render: (row) => row.type === 'take' ? '取用' : '归还'
  }
]

// 示例数据（实际应从props或API获取）
const tableData = ref<InventoryItem[]>([])
const takeCount = ref(0)
const returnCount = ref(0)

// 监听数据变化
// 统一定义类型
interface CommonItem {
  rfid: string
  name: string
  code: string
  spec: string
  brand: string
  batch: string
}

interface CabinetData {
  cabinetName: string
  userID: number
  userName: string
  cabinetID: number
  openDoorTime: string
  closeDoorTime: string
  RFID: {
    errorData?: CommonItem[]
    takeList?: CommonItem[]
    returnList?: CommonItem[]
  }
}

// 数据转换函数
const transformItems = (
  items: CommonItem[] | undefined,
  type: 'take' | 'return' | 'error',
  MAC: string,
  cabinetData: CabinetData
) => {
  return items?.map((item, index) => ({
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
    type
  })) || []
}



async function handleSubmit() {
  try {
    const processedMACs: string[] = [];

    for (const [MAC, cabinetData] of Object.entries(inventoryStore.inventoryInfo)) {
      // 修正后的参数结构
      // 获取当前时间  
      const params = {
        cabinetID: Number(cabinetData.consumables?.cabinetID),
        userID: Number(cabinetData.userId),
        userName: cabinetData.userName,
        openDoorTime: cabinetData.openDoorTime || new Date().toISOString(),  // 确保 string 类型
        closeDoorTime: cabinetData.closeDoorTime || new Date().toISOString(), // 确保 string 类型
        takeList: (cabinetData.consumables?.takeList || []), // 修正字段来源
        returnList: (cabinetData.consumables?.returnList || [])
      }

      const { error } = await createTakeAndReturnLogApi(params)

      if (!error) {
        processedMACs.push(MAC); // 记录成功提交的MAC
      }
    }

    message.success('所有操作已提交');

    // 清空store中对应MAC的数据
    processedMACs.forEach(MAC => {
      inventoryStore.clearInventoryInfo(MAC);
    });

    // 清空表格和计数
    tableData.value = [];
    takeCount.value = 0;
    returnCount.value = 0;
    emit('update:inventory-data', {});
    emit('update:visible', false);

  } catch (e: any) {
    message.error(`接口异常: ${e.message}`);
  }
}

// 更新emit部分
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'update:inventory-data', value: Record<string, any>): void // 新增emit类型
  (e: 'update:visible', value: boolean): void
}>()

// 通过props控制显示
const props = defineProps<{
  visible: boolean,

}>()


// 提取数据加载逻辑为独立方法
// 新增已处理MAC集合
const processedMACs = ref(new Set<string>());

function loadInventoryData(isInitialLoad = false) {
  if (isInitialLoad) {
    // 初次加载清空所有数据
    tableData.value = [];
    takeCount.value = 0;
    returnCount.value = 0;
    processedMACs.value.clear();
  }


  Object.entries(inventoryStore.inventoryInfo).forEach(([MAC, info]) => {
    // 跳过已处理且非初次加载的MAC
    if (!isInitialLoad && processedMACs.value.has(MAC)) return;

    if (info.consumables) {
      // 标记为已处理
      processedMACs.value.add(MAC);

      const { takeList, returnList, errorData } = info.consumables;

      // 转换各类型数据
      const takeItems = transformItems(takeList, 'take', MAC, {
        cabinetName: info.MAC,
        userName: info.userName || '',
        userID: Number(info.userId),
        cabinetID: Number(info.cabinetId),
        openDoorTime: info.openDoorTime || '',
        closeDoorTime: info.closeDoorTime || '',
        RFID: { takeList }
      });

      const returnItems = transformItems(returnList, 'return', MAC, {
        cabinetName: info.MAC,
        userID: Number(info.userId),
        userName: info.userName || '',
        cabinetID: Number(info.cabinetId),
        openDoorTime: info.openDoorTime || '',
        closeDoorTime: info.closeDoorTime || '',
        RFID: { returnList }
      });

      const errorItems = transformItems(errorData, 'error', MAC, {
        cabinetName: info.MAC,
        userID: Number(info.userId),
        userName: info.userName || '',
        cabinetID: Number(info.cabinetId),
        openDoorTime: info.openDoorTime || '',
        closeDoorTime: info.closeDoorTime || '',
        RFID: { errorData }
      });
    
      // 新增数据更新逻辑
      const updateOrAddItem = (newItem: InventoryItem) => {
        const existingIndex = tableData.value.findIndex(item => 
          item.rfid === newItem.rfid && 
          item.cabinet === newItem.cabinet
        );
        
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
    }
  });
}

// 修改watch监听逻辑
watch(
  () => props.visible,
  (newVisible) => {
    if (newVisible) {
      loadInventoryData(true); // 强制初始化加载
    }
  },
  { immediate: true }
);

watch(
  () => inventoryStore.inventoryInfo,
  () => {
    if (props.visible) {
      loadInventoryData(); // 增量追加
    }
  },
  { deep: true }
);

defineExpose({
  refreshData: () => {
    // 刷新数据的逻辑
  }
})
</script>
