<template>
    <n-card style="width: 100%;" class="material-step">
      <div class="step-info">
        <p>手术名称：{{ data?.surgeryName }}</p>
      <p>患者名称：{{ data?.patientName }}</p>
      <p>手术时间：{{ data?.surgeryTime }}</p>
      </div>
      <n-alert
        title="提示"
        type="info"
        style="margin-top: 16px;"
      >
        请直接从货柜中取用耗材，取用完成关闭柜门，确认耗材数量。如果不进行确认，系统将在30秒内自动确认。
      </n-alert>
      <n-button
        type="primary"
        style="margin-top: 24px;"
        @click="handleNextStep"
      >进入确认数量</n-button>
    </n-card>
  </template>
  
  <script setup lang="ts">
  
  // 定义接收的props类型
const props = defineProps<{
  data?: {
    surgeryName: string;
    patientName: string;
    surgeryTime: string;
  }
}>();
  const emit = defineEmits<{
    (e: 'next'): void
  }>()
  const handleNextStep = () => {
    emit('next')
  }
  </script>
  
  <style scoped>
  .material-step {
    width: 900px;
    margin: 24px auto 0;
  }
  .step-info { display: flex;justify-content: space-between; }
  .step-info p {
    margin: 8px 0;
  }
  </style>