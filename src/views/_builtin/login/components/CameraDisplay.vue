<template>
  <div class="camera-display">
    <select v-if="cameras.values.length > 1" v-model="selectedCameraId" @change="switchCamera">
      <option v-for="camera in cameras" :key="camera.deviceId" :value="camera.deviceId">
        {{ camera.label }}
      </option>
    </select>
    <video ref="videoElement" autoplay playsinline></video>
    <canvas ref="canvasElement"></canvas>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, reactive, onUnmounted } from 'vue';
// import {  request } from '@/service/request';//'../request';
// tracking 库改为按需动态加载，避免阻塞首屏
import { useAuthStore } from '@/store';
const { loginByface } = useAuthStore();

const videoElement = ref<HTMLVideoElement | null>(null);
const canvasElement = ref<HTMLCanvasElement | null>(null);
let streamRef: MediaStream | null = null;
// New state for cameras and selected camera ID
const cameras = ref<MediaDeviceInfo[]>([]);
const selectedCameraId = ref('');
// 提交状态
const state = reactive({
  isSubmitting: false
});
onUnmounted(() => {
  stopVideoStream();
});
onMounted(async () => {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    cameras.value = devices.filter(device => device.kind === 'videoinput');
    if (cameras.value.length > 1) {
      selectedCameraId.value = cameras.value[1].deviceId; // Default to the first camera
      await getCameraStream();
    } else if (cameras.value.length > 0) {
      selectedCameraId.value = cameras.value[0].deviceId; // Default to the first camera
      await getCameraStream();
    }
  } catch (error) {
    console.error('Error listing the cameras:', error);
  }
});

async function getCameraStream() {
  if (selectedCameraId.value) {
    stopVideoStream(); // Stop any existing video stream
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: selectedCameraId.value } }
      });
      streamRef = stream;
      if (videoElement.value) {
        videoElement.value.srcObject = stream;
        videoElement.value?.addEventListener('canplay', initializeTracking);
      }
    } catch (error) {
      console.error('Error accessing the camera:', error);
    }
  }
}

function switchCamera() {
  getCameraStream();
}

async function initializeTracking() {
  if (typeof (window as any).tracking === 'undefined') {
    await import('@/assets/tracking/tracking-min.js');
    await import('@/assets/tracking/data/face-min.js');
  }
  const tracker = new tracking.ObjectTracker(['face']);
  tracker.setInitialScale(4);
  tracker.setStepSize(2);
  tracker.setEdgesDensity(0.1);
  if (videoElement.value) {
    tracking.track(videoElement.value, tracker);
  }
  tracker.on('track', (event: { data: any[] }) => {
    const context = canvasElement.value?.getContext('2d');
    if (canvasElement.value) {
      context?.clearRect(0, 0, canvasElement.value.width, canvasElement.value.height);

      event.data.forEach(rect => {
        if (context) {
          context.strokeStyle = '#a64ceb';
          context.strokeRect(rect.x, rect.y, rect.width, rect.height);
          context.font = '11px Helvetica';
          context.fillStyle = '#fff';
          context.lineWidth = 6;
          // context.fillText('x: ' + rect.x + 'px', rect.x + rect.width + 5, rect.y + 11);
          // context.fillText('y: ' + rect.y + 'px', rect.x + rect.width + 5, rect.y + 22);
        }
      });

      // 检测到人脸时获取截图并发送请求
      if (event.data.length > 0) {
        sendFaceSnapshot();
      }
    }
  });

  // 调整画布大小以匹配视频尺寸
  if (videoElement.value && canvasElement.value) {
    canvasElement.value.width = videoElement.value.offsetWidth;
    canvasElement.value.height = videoElement.value.offsetHeight;
  }
}
async function sendFaceSnapshot() {
  if (!videoElement.value || !canvasElement.value || state.isSubmitting) {
    return;
  }
  state.isSubmitting = true; // 开始提交，设置标志为 true
  const canvas = document.createElement('canvas');
  canvas.width = videoElement.value.videoWidth;
  canvas.height = videoElement.value.videoHeight;
  const context = canvas.getContext('2d');

  context?.drawImage(videoElement.value, 0, 0, canvas.width, canvas.height);
  // canvas.toBlob(async (blob) => {
  //   if (!blob) {
  //     state.isSubmitting = false; // 如果没有 Blob 对象，则重置提交标志
  //     return;
  //   }
  const faceDataUrl = canvas.toDataURL('image/png');
  if (!faceDataUrl) {
    state.isSubmitting = false; // 如果没有 faceDataUrl 对象，则重置提交标志
    return;
  }
  // const formData = new FormData();
  // formData.append('snapshot', blob);

  try {
    // 使用 fetch 发送 POST 请求
    // const response = await fetch('/api/face-detection/get-first-face', {
    //   method: 'POST',
    //   body: formData,
    // });
    // const response =request.post<ApiAuth.Token>('/api/face-detection/login-by-image', { baseUrl:"http://localhost:7282", img: faceDataUrl });
    // 如果使用 axios，则如下：
    // const response = await axios.post('/api/face-detection/get-first-face', formData);
    const success = await loginByface('http://localhost:7282', faceDataUrl);
    if (success) {
      // stopVideoStream(); // 关闭视频流
      state.isSubmitting = false;
    }
    // const data = (await response);
    // console.log("人脸登录返回：",response); // 处理返回的数据
  } catch (error) {
    console.error('Error posting the face snapshot:', error);
  } finally {
    state.isSubmitting = false; // 请求完成后，无论成功或失败，都重置提交标志
  }
}
function stopVideoStream() {
  if (streamRef) {
    streamRef.getTracks().forEach(track => track.stop());
    streamRef = null;
  }
}
</script>

<style scoped>
.camera-display {
  position: relative;
}

.camera-display video,
.camera-display canvas {
  width: 100%;
  border-radius: 20px; /* Match the n-card border-radius */
}

.camera-display canvas {
  position: absolute;
  top: 0;
  left: 0;
}
.select-camera {
  margin-bottom: 10px;
}
</style>
