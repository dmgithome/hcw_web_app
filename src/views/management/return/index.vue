<template>
    <div>
      <!-- 添加标题和图标 -->
    <div class="flex items-center mb-4">
      <n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
      <h2 class="text-xl font-bold">新建退库单</h2>
    </div>
    <div class="table-container mt-4 relative">
      <!-- 添加提示文字 -->
      <div class="mb-4">点击【开始退库】按钮，根据提示，打开柜门，取出退库耗材。</div>
      <n-tooltip
      placement="bottom"
      trigger="click"
      @update:show="exposedData.handleUpdateShow"
    >
    <template #trigger>
      <!-- 修正：将 showDialog 赋值为布尔值 true 以显示弹窗，同时可以考虑使用消息提示来显示操作说明 -->
      <n-button type="primary" @click="showDialog = true; message.info('请打开柜门,取出要退库的耗材')">开始退库</n-button>
    </template>
    </n-tooltip>
      <!-- 为 Dialog 组件添加 rowData 属性，这里假设初始值为空对象 -->
      <Dialog :visible="showDialog" :rowData="{}" @update:visible="showDialog = $event" />
    </div>
    </div>
  
  </template>

  <script setup lang="ts">
  import { ShoppingOutlined } from '@vicons/antd'; // 导入图标
  import { ref, } from 'vue';
  import { Dialog } from '@/views/management/return/component/dialog.vue';
  import { useMessage } from 'naive-ui'

const message = useMessage()

const exposedData = {
          showPopover: ref(false),
          handleUpdateShow(show: boolean) {
            message.success(`${show}`)
          }
        }
  // 控制弹窗显示与隐藏的变量
  const showDialog = ref(false);
  </script>

  <style scoped>
  </style>