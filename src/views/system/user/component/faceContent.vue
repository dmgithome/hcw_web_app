<template>
    <n-card title="" class="mt-0 w-[90%] mx-auto" :bordered="false">
        <n-grid cols="24" x-gap="12" class="h-[50vh]">
            <!-- 摄像头区域 -->
            <n-gi v-show="!hasCanvasContent" :span="24" :s-span="24" :m-span="12">
                <div class="relative" style="width: 100%; height: 400px;overflow: hidden">
                    <video 
                        ref="videoEl" 
                        autoplay 
                        :style="videoStyle"
                        style="overflow: hidden"
                        class="absolute top-0 left-0 object-cover" 
                        v-show="!!videoEl?.srcObject" 
                    />
                    <img src="/highvalue/user1.png" alt="人脸图片"
                        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1/2 object-contain"
                        style="transform: translate(-50%, -50%);" v-show="!videoEl?.srcObject" />
                </div>
                <div v-if="countdown > 0"
                    class="text-3xl text-white font-bold text-center absolute inset-0 flex items-center justify-center"
                    style=" width: 480px;height: 440px; text-shadow: 0 1px 1px rgba(0,0,0,0.5); background: rgba(0,0,0,0.3)"  >
                    <div class="animate-pulse">
                        {{ countdown }} 秒
                        <div class="text-sm mt-2">请保持正对摄像头</div>
                    </div>
                </div>
            </n-gi>
            <!-- 截图预览 -->
            <n-gi v-show="hasCanvasContent" :span="24" :s-span="24" :m-span="12">
                <canvas ref="canvasEl" v-if="!resultImage" style="width: 100%; height: 400px" class="object-contain" />
                <!-- <img :src="resultImage" class="mx-auto rounded-lg shadow-md "
                    style=" width: 480px;height: 400px" /> -->

            </n-gi>
        </n-grid>
        <div v-if="isRegistering" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div class="p-6 rounded-lg flex items-center space-x-3">
                <n-spin size="medium" />
                <span class="text-lg">正在注册人脸...请稍候</span>
            </div>
        </div>
    </n-card>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { registerFaceApi } from '@/service/api/system'

const videoEl = ref<HTMLVideoElement>()
const canvasEl = ref<HTMLCanvasElement>()
const stream = ref<MediaStream>()
const countdown = ref(0)
const isProcessing = ref(false)
const hasCanvasContent = ref(false)
const resultImage = ref('')


// 调用注册接口（需要根据实际接口调整参数）
const props = defineProps<{
    userId?: number
}>()

const emit = defineEmits<{
    (e: 'success', image: string): void
    (e: 'cancel'): void
}>()

// 检查摄像头权限
const checkCameraPermission = async () => {
    try {
        if (navigator.permissions) {
            const permission = await navigator.permissions.query({ name: 'camera' as PermissionName });
            console.log('摄像头权限状态:', permission.state);
            return permission.state;
        }
        return 'granted'; // 如果不支持权限API，假设已授权
    } catch (error) {
        console.warn('无法检查摄像头权限:', error);
        return 'granted'; // 降级处理
    }
}

// 摄像头控制
const startCamera = async () => {
    try {
        resultImage.value = ''

        // 检查权限状态
        const permissionState = await checkCameraPermission();
        console.log('权限检查结果:', permissionState);

        if (permissionState === 'denied') {
            window.$message?.error('摄像头权限被拒绝，请在设置中允许摄像头访问');
            emit('cancel');
            return;
        }

        // 统一使用前置摄像头配置
        const videoConfig = {
            width: 480,
            height: 400,
            facingMode: 'user'  // 所有设备默认前置
        }

        console.log('开始请求摄像头访问...');
        stream.value = await navigator.mediaDevices.getUserMedia({
            video: videoConfig
        }).catch(err => {
            console.error('摄像头访问错误详情:', err.name, err.message);
            console.error('错误对象:', err);

            // 根据错误类型提供更具体的提示
            if (err.name === 'NotAllowedError') {
                window.$message?.error('摄像头权限被拒绝，请允许访问摄像头');
            } else if (err.name === 'NotFoundError') {
                window.$message?.error('未找到摄像头设备');
            } else if (err.name === 'NotReadableError') {
                window.$message?.error('摄像头被其他应用占用');
            } else {
                window.$message?.error(`摄像头访问失败: ${err.message}`);
            }
            throw err;
        });

        console.log('摄像头访问成功');
        if (videoEl.value) {
            videoEl.value.srcObject = stream.value
            hasCanvasContent.value = false
            startFaceDetection()
        }
    } catch (err) {
        console.error('摄像头访问失败:', err);
        emit('cancel');
    }
}

// 人脸检测逻辑
let faceDetectionInterval: number
const detectFace = (video: HTMLVideoElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)

    // 简单的人脸区域检测（实际项目建议使用专业库）
    let faceDetected = false
    for (let i = 0; i < imageData.data.length; i += 4) {
        const [r, g, b] = imageData.data.slice(i, i + 3)
        // 简单肤色检测
        if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15) {
            faceDetected = true
            break
        }
    }
    return faceDetected
}

const startFaceDetection = () => {

    faceDetectionInterval = window.setInterval(async () => {
        if (!videoEl.value || !canvasEl.value) return
        const hasFace = detectFace(videoEl.value)
        if (hasFace && !isProcessing.value) {
            // 新增：清除可能存在的旧定时器
            clearInterval(faceDetectionInterval)
            isProcessing.value = true // 锁定处理状态

            countdown.value = 10
            const timer = setInterval(() => {
                if (countdown.value <= 0) {
                    clearInterval(timer)
                    captureAndSubmit()
                    isProcessing.value = false // 重置处理状态
                    return
                }
                countdown.value--
            }, 1000)
        }
    }, 1000)
}
const isRegistering = ref(false) // 新增注册状态变量
// 截图并提交
// 新增store引用和样式计算
import { useSystemStore } from '@/store/modules/system'

const systemStore = useSystemStore()

const videoStyle = computed(() => {
    const direction = systemStore.systemSettings?.cameraDirection || 'up'
    return {
        transform: getTransformByDirection(direction),
        transition: 'transform 0.3s ease'
    }
})

const getTransformByDirection = (direction: string) => {
    switch(direction) {
        case 'up': return 'rotate(0deg)'
        case 'down': return 'rotate(180deg)'
        case 'left': return 'rotate(270deg) scaleX(-1)'
        case 'right': return 'rotate(90deg) scaleX(-1)'
        default: return ''
    }
}

// 修改截图方法
const captureAndSubmit = async () => {
    if (!videoEl.value || !canvasEl.value) return

    const ctx = canvasEl.value.getContext('2d')
    if (ctx) {
        canvasEl.value.width = videoEl.value.videoWidth
        canvasEl.value.height = videoEl.value.videoHeight
        
        // 应用方向变换
        ctx.save()
        const direction = systemStore.systemSettings?.cameraDirection || 'up'
        applyCanvasTransform(ctx, direction, canvasEl.value.width, canvasEl.value.height)
        
        ctx.drawImage(videoEl.value, 0, 0)
        ctx.restore()

        try {           
            isProcessing.value = true
            isRegistering.value = true // 开始注册时显示提示
            const imageBase64 = canvasEl.value.toDataURL('image/jpeg', 0.8)

            // 新增状态更新
            hasCanvasContent.value = true
            stopCamera()

            // 修改接口调用参数
            const { error, data } = await registerFaceApi({
                userId: props.userId || 0, // 使用传入的userId
                image: "data:image/jpeg;base64," + imageBase64.split(',')[1]
            })
            if (error) {
                return
            }

            emit('success', imageBase64) // 确保触发success事件
            // }
            resultImage.value = imageBase64
            stopCamera()
        } finally {
            isRegistering.value = false // 关闭提示
            isProcessing.value = false
            countdown.value = 0
        }
    }
}

const applyCanvasTransform = (ctx: CanvasRenderingContext2D, direction: string, width: number, height: number) => {
    switch(direction) {
        case 'down':
            ctx.translate(width, height)
            ctx.rotate(Math.PI)
            break
        case 'left':
            ctx.translate(0, height)
            ctx.rotate(-Math.PI/2)
            break
        case 'right':
            ctx.translate(width, 0)
            ctx.rotate(Math.PI/2)
            ctx.scale(-1, 1)
            break
    }
}
// 清理资源
const stopCamera = () => {
    stream.value?.getTracks().forEach(track => track.stop())
    clearInterval(faceDetectionInterval)
}

onUnmounted(stopCamera)
defineExpose({ startCamera, stopCamera })
</script>