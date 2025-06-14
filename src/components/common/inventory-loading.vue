<template>
  <n-modal 
    :show="modelValue" 
    @update:show="$emit('update:modelValue', $event)"
    preset="dialog" 
    title="" 
    :show-icon="false"
  >
    <div class="loading-content">
      <n-spin size="large" :stroke="'#409eff'" :rotate="true" />
      <div class="loading-text">
        <n-gradient-text type="info" :size="18">
          已扫描到 {{ currentCount }} 件耗材...
        </n-gradient-text>
        <div class="progress-bar"></div>
      </div>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
defineProps({
  modelValue: Boolean,
  currentCount: Number
});

defineEmits(['update:modelValue']);
</script>

<style scoped>
.loading-content {
  display: flex;
  align-items: center;
  padding: 24px;
  gap: 16px;
}

.loading-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.progress-bar {
  height: 4px;
  background: #e8e8e8;
  border-radius: 2px;
  overflow: hidden;
  position: relative;
}

.progress-bar::after {
  content: '';
  position: absolute;
  left: -50%;
  width: 200%;
  height: 100%;
  background: linear-gradient(90deg,
      transparent 0%,
      #409eff 50%,
      transparent 100%);
  animation: progress 2s linear infinite;
}

@keyframes progress {
  0% { left: -50%; }
  100% { left: 50%; }
}
</style>