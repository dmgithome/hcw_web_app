<template>
  <n-modal
    :show="visible"
    class="custom-modal"
    :auto-focus="false"
    :aria-label="'盘点加载中'"
    @update:show="$emit('update:visible', $event)"
  >
    <n-card style="width: 400px" title="实时盘点中" :bordered="false" size="small" role="dialog">
      <div class="flex flex-col items-center gap-4 p-4">
        <n-spin size="large" :stroke-width="14" class="text-blue-600" />
        <div class="text-center space-y-2">
          <h3 class="text-lg font-semibold text-gray-800">实时扫描统计</h3>
          <div class="text-3xl font-bold text-blue-600 animate-pulse">
            {{ rfidCount }}
            <span class="text-sm text-gray-500">个耗材</span>
          </div>
        </div>
      </div>
    </n-card>
  </n-modal>
</template>

<script setup lang="tsx">
defineProps({
  visible: Boolean,
  rfidCount: Number
});

defineEmits(['update:visible']); // 新增事件声明
</script>

<style scoped>
/* Remove the position:absolute hidden element */
.custom-modal {
  animation:
    fadeIn 0.3s ease,
    slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes slideIn {
  from {
    transform: translateY(20px);
  }

  to {
    transform: translateY(0);
  }
}

.n-card {
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease;
}

.n-card:hover {
  transform: translateY(-2px);
}
</style>
