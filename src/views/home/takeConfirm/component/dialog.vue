<template>
  <!-- 异议确认对话框 -->
  <n-modal
    v-if="isObjectionDialog"
    :show="visible"
    preset="card"
    closable
    style="width: 400px; margin: 0 auto"
    @update:show="handleCancel"
  >
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">确认操作</h2>
      </div>
    </template>
    <n-card>
      <div class="text-center mb-6">
        <p class="text-lg mb-4">确定"有异议"吗？</p>
      </div>
      <div class="flex justify-end gap-3">
        <n-button @click="handleCancel">返回</n-button>
        <n-button type="primary" @click="handleConfirmObjection">确定</n-button>
      </div>
    </n-card>
  </n-modal>

  <!-- 签字确认对话框 -->
  <n-modal
    v-else-if="isSignatureDialog"
    :show="visible"
    preset="card"
    closable
    style="width: 600px; margin: 0 auto"
    @update:show="handleCancel"
  >
    <template #header>
      <div class="flex justify-between items-center w-full">
        <h2 class="text-xl font-bold">签字确认</h2>
      </div>
    </template>
    <n-card>
      <div class="mb-4">
        <p class="text-lg mb-4 text-center">请在下方区域进行签字确认</p>
        <!-- 签字画布区域 -->
        <div class="signature-container">
          <canvas
            ref="signatureCanvas"
            width="550"
            height="300"
            style="border: 2px solid #e0e0e0; border-radius: 8px; background-color: white; cursor: crosshair"
            @mousedown="startDrawing"
            @mousemove="draw"
            @mouseup="stopDrawing"
            @mouseout="stopDrawing"
            @touchstart="startDrawing"
            @touchmove="draw"
            @touchend="stopDrawing"
          ></canvas>
        </div>
        <div class="flex justify-center mt-4">
          <n-button style="margin-right: 10px" @click="clearSignature">清除</n-button>
        </div>
      </div>
      <div class="flex justify-end gap-3">
        <n-button @click="handleCancel">返回</n-button>
        <n-button type="primary" @click="handleConfirmSignature">确定</n-button>
      </div>
    </n-card>
  </n-modal>

  <!-- 原有的取用详情对话框 -->
  <n-modal
    v-else
    :show="visible"
    preset="card"
    closable
    style="width: 80%; height: 45rem; margin: 0 auto"
    @update:show="handleCancel"
  >
    <template #header></template>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { fetchOutboundRecordDetail, Type as RecordType } from '@/service/api/record'; // 导入API和类型

interface FormData {
  items: Array<{
    code: string;
    name: string;
    spec: string;
    manufacturer: string;
    brand: string;
    unit: string;
    rfid: string;
    batch: string;
    number: number;
  }>;
}

const props = defineProps<{
  visible: boolean;
  rowData: Record<string, any>;
  isObjectionDialog?: boolean; // 新增：是否为异议确认对话框
  isSignatureDialog?: boolean; // 新增：是否为签字确认对话框
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: FormData): void;
  (e: 'cancel'): void;
  (e: 'confirm-objection'): void; // 新增：确认异议事件
  (e: 'confirm-signature', signatureData: string): void; // 新增：确认签字事件
}>();

const formData = ref<FormData>({
  items: []
});

// 定义获取详情数据的函数
// 修改fetchDetailData函数中的API调用参数
const fetchDetailData = async (recordOrderNumber: number) => {
  try {
    const response = await fetchOutboundRecordDetail({
      ID: recordOrderNumber, // 使用统一的参数名
      type: RecordType.Take
    });
    if (response.error) {
      formData.value.items = [];
      return;
    }
    formData.value.items = response.data?.items || [];
  } catch (error) {
    console.error('获取详情失败:', error);
    formData.value.items = [];
  }
};

// 新增：当弹窗从不可见变为可见，并且 rowData 有效时，也触发一次数据加载
watch(
  () => props.visible,
  (isVisible, wasVisible) => {
    // 仅在非异议对话框且非签字对话框且弹窗从不可见变为可见时触发数据加载
    if (isVisible && !wasVisible && props.rowData && !props.isObjectionDialog && !props.isSignatureDialog) {
      const recordId = Number(props.rowData.id);
      fetchDetailData(recordId);
    } else if (!isVisible) {
      // 可选：当弹窗关闭时，清空数据，避免下次打开时闪现旧数据
      formData.value.items = [];
      // 清空签字画布
      if (props.isSignatureDialog) {
        clearSignature();
      }
    }
  }
);

const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
};

// 处理确认异议操作
const handleConfirmObjection = () => {
  emit('confirm-objection');
};

// 签字相关功能
const signatureCanvas = ref<HTMLCanvasElement | null>(null);
const isDrawing = ref(false);
const lastX = ref(0);
const lastY = ref(0);

// 获取鼠标或触摸位置
const getEventPos = (event: MouseEvent | TouchEvent) => {
  if (!signatureCanvas.value) return { x: 0, y: 0 };

  const rect = signatureCanvas.value.getBoundingClientRect();
  let clientX;
  let clientY;

  if (event.type.startsWith('touch')) {
    const touchEvent = event as TouchEvent;
    clientX = touchEvent.touches[0]?.clientX || touchEvent.changedTouches[0]?.clientX;
    clientY = touchEvent.touches[0]?.clientY || touchEvent.changedTouches[0]?.clientY;
  } else {
    const mouseEvent = event as MouseEvent;
    clientX = mouseEvent.clientX;
    clientY = mouseEvent.clientY;
  }

  return {
    x: clientX - rect.left,
    y: clientY - rect.top
  };
};

// 开始绘制
const startDrawing = (event: MouseEvent | TouchEvent) => {
  event.preventDefault();
  isDrawing.value = true;
  const pos = getEventPos(event);
  lastX.value = pos.x;
  lastY.value = pos.y;
};

// 绘制
const draw = (event: MouseEvent | TouchEvent) => {
  if (!isDrawing.value || !signatureCanvas.value) return;

  event.preventDefault();
  const ctx = signatureCanvas.value.getContext('2d');
  if (!ctx) return;

  const pos = getEventPos(event);

  ctx.beginPath();
  ctx.moveTo(lastX.value, lastY.value);
  ctx.lineTo(pos.x, pos.y);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  lastX.value = pos.x;
  lastY.value = pos.y;
};

// 停止绘制
const stopDrawing = () => {
  isDrawing.value = false;
};

// 清除签字
const clearSignature = () => {
  if (!signatureCanvas.value) return;
  const ctx = signatureCanvas.value.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, signatureCanvas.value.width, signatureCanvas.value.height);
  }
};

// 检查画布是否为空
const isCanvasEmpty = () => {
  if (!signatureCanvas.value) return true;
  const ctx = signatureCanvas.value.getContext('2d');
  if (!ctx) return true;

  const imageData = ctx.getImageData(0, 0, signatureCanvas.value.width, signatureCanvas.value.height);
  for (let i = 0; i < imageData.data.length; i += 4) {
    if (imageData.data[i + 3] !== 0) {
      // 检查alpha通道
      return false;
    }
  }
  return true;
};

// 处理确认签字操作
const handleConfirmSignature = () => {
  // 确认签字前，先检查签字内容是否为空
  if (isCanvasEmpty()) {
    alert('签字内容不能为空');
    return;
  }
  if (!signatureCanvas.value) return;

  // 将画布内容转换为base64格式
  const signatureData = signatureCanvas.value.toDataURL('image/png');
  emit('confirm-signature', signatureData);
};
</script>

<style>
/* 确保关闭按钮可见，改为全局样式 */
.n-modal__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}

/* 签字容器样式 */
.signature-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
}

/* 防止移动端滚动 */
.signature-container canvas {
  touch-action: none;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  -khtml-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
}
</style>
