<template>
  <n-modal
    v-model:show="inventoryStore.showHighFrequencyInventoryDialog"
    preset="dialog"
    title="操作提示"
    positive-text="归还耗材"
    negative-text="返回"
    @positive-click="handleFullInventory"
    @negative-click="handleCancel"
  >
    <div class="p-4">
      <n-alert type="warning" class="mb-4">
        本次操作无取用操作，是否需要归还耗材？
      </n-alert>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
import { useInventoryStore } from '@/store/modules/inventory'

const inventoryStore = useInventoryStore()

const handleFullInventory = async () => {
  try {
    // 获取当前设备的MAC地址（示例代码，需根据实际业务调整）
    const currentMAC = Object.keys(inventoryStore.inventoryInfo)[0]
    if (currentMAC) {
      await inventoryStore.startHighFrequencyInventory(currentMAC, 'Full')
    }
  } finally {
    inventoryStore.showHighFrequencyInventoryDialog = false
  }
}

const handleCancel = () => {
  inventoryStore.showHighFrequencyInventoryDialog = false
}
</script>