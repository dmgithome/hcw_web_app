<template>
    <div>
        <h3>人脸登录</h3>
        <div style="position: relative;">
            <!-- 设置 canvas 样式尺寸 -->
            <video ref="videoElement" autoplay playsinline></video>
            <canvas ref="canvasElement"
                style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"></canvas>
        </div>
        <n-button @click="startFaceLogin">开始人脸识别</n-button>
        <div v-if="isLoading">识别中...</div>
        <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { NButton } from 'naive-ui';
// tracking 已经全局引入，无需再次引入

const isLoading = ref(false);
const errorMessage = ref('');
const videoElement = ref<HTMLVideoElement | null>(null);
const canvasElement = ref<HTMLCanvasElement | null>(null);
let stream: MediaStream | null = null;
let tracker: any = null;
let trackerTask: any = null;
let scaleX = 1;
let scaleY = 1;

// 打开摄像头
const openCamera = async () => {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoElement.value) {
            videoElement.value.srcObject = stream;
        }
    } catch (error) {
        errorMessage.value = '无法打开摄像头，请检查设备权限';
    }
};

// 开始人脸追踪
const startFaceTracking = () => {
    if (videoElement.value && canvasElement.value) {
        const ctx = canvasElement.value.getContext('2d');
        tracker = new tracking.ObjectTracker('face');
        tracker.setInitialScale(4);
        tracker.setStepSize(2);
        tracker.setEdgesDensity(0.1);

        if (videoElement.value) {
            trackerTask = tracking.track(videoElement.value, tracker);
        }

        tracker.on('track', (event: any) => {
            if (ctx && canvasElement.value) {
                console.log('开始绘制矩形框'); // 添加调试信息
                ctx.clearRect(0, 0, canvasElement.value.width, canvasElement.value.height);
                event.data.forEach((rect: any) => {

                    // 保存上下文状态
                    ctx.save();
                    // 设置绘制线宽
                    ctx.lineWidth = 2;
                    // 转换坐标

                    const scaledX = rect.x;
                    const scaledY = rect.y;
                    const scaledWidth = rect.width;
                    const scaledHeight = rect.height;

                    // 使用转换后的坐标绘制人脸矩形框
                    ctx.strokeStyle = '#a64ceb';
                    ctx.strokeRect(scaledX, scaledY, scaledWidth, scaledHeight);
                    // 显示人脸位置信息
                    ctx.font = '11px Helvetica';
                    ctx.fillStyle = "#fff";
                    ctx.fillText(`x: ${scaledX.toFixed(0)}px`, scaledX + scaledWidth + 5, scaledY + 11);
                    ctx.fillText(`y: ${scaledY.toFixed(0)}px`, scaledX + scaledWidth + 5, scaledY + 22);
                    // 恢复上下文状态
                    ctx.restore();
                    if (rect.width > 0) {
                        startFaceLogin();
                    }
                });
            }
        });
    }
};

// 关闭摄像头
const closeCamera = () => {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    if (trackerTask) {
        trackerTask.stop();
    }
    if (tracker) {
        tracker.removeAllListeners();
    }
};

let lastImageData = ''; // 新增变量，用于存储上一次的图像数据

// 调用截图并发送请求
const startFaceLogin = async () => {
    if (isLoading.value) return;
    isLoading.value = true;
    errorMessage.value = '';

    try {
        if (videoElement.value) {
            const canvas = document.createElement('canvas');
            canvas.width = videoElement.value.videoWidth;
            canvas.height = videoElement.value.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(videoElement.value, 0, 0, canvas.width, canvas.height);
                const imageData = canvas.toDataURL('image/jpeg', 0.8);

                // 比较当前图像数据和上一次的图像数据
                if (imageData === lastImageData) {
                    console.log('检测到相同人脸，跳过请求');
                    return;
                }

                lastImageData = imageData; // 更新上一次的图像数据

                // 调用人脸识别 API
                console.log("开始人脸识别");
                // const response = await fetch('/api/face-login', {
                //   method: 'POST',
                //   headers: {
                //     'Content-Type': 'application/json',
                //   },
                //   body: JSON.stringify({ image: imageData }),
                // });

                // if (!response.ok) {
                //   throw new Error('人脸识别失败');
                // }

                // const data = await response.json();
                // console.log('登录成功:', data);
            }
        }
    } catch (error) {
        errorMessage.value = '人脸识别失败，请重试';
    } finally {
        isLoading.value = false;
    }
};

// 组件挂载时打开摄像头
onMounted(() => {
    openCamera();
    if (videoElement.value && canvasElement.value) {
        // 监听视频元数据加载完成事件
        videoElement.value.addEventListener('loadedmetadata', () => {
            const videoWidth = videoElement.value ? videoElement.value.videoWidth : 0;
            const videoHeight = videoElement.value ? videoElement.value.videoHeight : 0;
            const canvas = canvasElement.value;
            // 获取 canvas 的样式尺寸
            // 先检查 canvas 是否为 null，避免类型错误
            const styleWidth = canvas ? parseInt(getComputedStyle(canvas).width, 10) : 0;
            // 先检查 canvas 是否为 null，避免类型错误
            const styleHeight = canvas ? parseInt(getComputedStyle(canvas).height, 10) : 0;
            // 设置 canvas 的实际绘制尺寸
            if (canvas) {
                canvas.width = styleWidth;
                canvas.height = styleHeight;
            }
            // 计算缩放比例
            scaleX = styleWidth / videoWidth;
            scaleY = styleHeight / videoHeight;

            startFaceTracking();
        });
    }
});

// 组件卸载时关闭摄像头
onUnmounted(() => {
    closeCamera();
});
</script>

<style scoped>
.error-message {
    color: red;
    margin-top: 10px;
}

video {
    max-width: 100%;
    margin-bottom: 10px;
}

canvas {
    pointer-events: none;
    /* 确保 canvas 在视频元素之上 */
    z-index: 1;
}
</style>