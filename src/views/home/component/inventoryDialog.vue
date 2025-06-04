<template>
  <n-modal :show="visible" @update:show="$emit('update:visible', $event)" preset="dialog" style="width: auto">
    <n-card title="库存操作记录" style="width: 1400px; min-width: 1200px; max-width: 95vw"
      content-style="overflow-x: auto; padding: 20px">
      <!-- 描述信息部分 -->
      <n-descriptions :column="3" class="mb-4" label-placement="left"
        :label-style="{ width: '100px', textAlign: 'right' }">
        <n-descriptions-item label="操作人">{{ }}</n-descriptions-item>
        <n-descriptions-item label="取用数量">{{ takeCount }}</n-descriptions-item>
        <n-descriptions-item label="归还数量">{{ returnCount }}</n-descriptions-item>
      </n-descriptions>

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
import { useAuthStore } from "~/src/store"
import { createTakeAndReturnLogApi } from "@/service/api"
import { ManagementTakeOrReturn } from "@/typings/stock.d"


// 更新InventoryItem接口
interface InventoryItem {
  id: string
  cabinet: string
  userID: number  // 新增用户ID字段
  rfid: string
  name: string
  subCode: string
  spec: string
  brand: string
  batch: string
  type: 'take' | 'return' | 'error'
}

const message = useMessage();

// 更新表格列配置
const columns: DataTableColumns<InventoryItem> = [
  { title: '序号', key: 'index', render: (_, index) => index + 1 },
  { title: '操作货柜', key: 'cabinet' },
  { title: '唯一码', key: 'rfid' },
  { title: '耗材名称', key: 'name' },
  { title: '耗材子编码', key: 'subCode' },
  { title: '规格型号', key: 'spec' },
  { title: '品牌', key: 'brand' },
  { title: '批号', key: 'batch' },
  { title: '用户ID', key: 'userID' },  // 新增用户ID列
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

// 优化后的watch监听
watch(() => props.inventoryData, (newVal) => {
  if (newVal) {

    // 修改监听器中的解构部分
    Object.entries(newVal).forEach(([MAC, cabinetData]) => {
      // 添加空值保护
      const { errorData, takeList, returnList } = cabinetData.RFID || {
        errorData: [],
        takeList: [],
        returnList: []
      };

      // 转换数据时添加可选链操作符
      tableData.value.push(
        ...transformItems(errorData, 'error', MAC, cabinetData),
        ...transformItems(takeList, 'take', MAC, cabinetData),
        ...transformItems(returnList, 'return', MAC, cabinetData)
      )

      // 更新统计数量时添加空值保护
      takeCount.value += takeList?.length || 0
      returnCount.value += returnList?.length || 0
    })
  }
}, { deep: true })

async function handleSubmit() {
  try {
    for (const [MAC, cabinetData] of Object.entries(props.inventoryData)) {
      console.log('处理 cabinetData:', MAC);

      const params = {
        cabinetID: cabinetData.cabinetID,
        userID: cabinetData.userID,
        openDoorTime: cabinetData.openDoorTime,
        closeDoorTime: cabinetData.closeDoorTime,
        takeList: (cabinetData.RFID?.takeList || []),
        returnList: (cabinetData.RFID?.returnList || [])
      }

      const { error } = await createTakeAndReturnLogApi(params)

      if (error) {
        message.error(`${cabinetData.cabinetName} 提交失败: ${error}`)
        continue
      }
    }

    message.success('所有操作已提交')

    // 新增清空操作
    tableData.value = [] // 清空表格数据
    takeCount.value = 0  // 重置取用数量
    returnCount.value = 0 // 重置归还数量
    emit('update:inventory-data', {}) // 清空父组件数据

    emit('update:visible', false)
  } catch (e: any) {
    message.error(`接口异常: ${e.message}`)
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
  inventoryData: Record<string, {
    MAC: string; //货柜MAC地址
    openDoorTime: string; //开门时间
    closeDoorTime: string; //关门时间
    // 耗材列表
    cabinetName: string; // 库柜名称
    cabinetID: number; // 库柜ID
    userID: number; //用户ID
    RFID: ManagementTakeOrReturn.consumeOrReturnConsumablesResponseData; // RFID 卡号列表
  }>
}>()


defineExpose({
  refreshData: () => {
    // 刷新数据的逻辑
  }
})
</script>
