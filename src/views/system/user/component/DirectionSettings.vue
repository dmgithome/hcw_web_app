<template>
    <n-drawer v-model:show="visible" style="width: 100%;" placement="right">
        <n-drawer-content title="方向设置" closable>
            <div class="direction-settings">
                <n-space vertical size="large">
                    <!-- 视频流方向设置 -->
                    <n-card title="视频流方向设置" size="small">
                        <div class="setting-section">
                            <div class="preview-container">
                                <div class="video-preview" :style="videoPreviewStyle">
                                    <video
                                        ref="videoElement"
                                        autoplay
                                        playsinline
                                        muted
                                        class="preview-video"
                                    ></video>
                                    <div class="direction-label">视频流预览</div>
                                </div>
                            </div>
                            <div class="direction-controls">
                                <n-space>
                                    <n-button
                                        v-for="direction in directions"
                                        :key="direction.value"
                                        :type="cameraDirection === direction.value ? 'primary' : 'default'"
                                        @click="setCameraDirection(direction.value)"
                                    >
                                        {{ direction.label }}
                                    </n-button>
                                </n-space>
                            </div>
                        </div>
                    </n-card>

                    <!-- 截图方向设置 -->
                    <n-card title="截图方向设置" size="small">
                        <div class="setting-section">
                            <div class="preview-container">
                                <canvas
                                    ref="captureCanvas"
                                    class="capture-preview"
                                    width="300"
                                    height="300"
                                ></canvas>
                                <div class="direction-label">截图预览</div>
                            </div>
                            <div class="direction-controls">
                                <n-space>
                                    <n-button
                                        v-for="direction in directions"
                                        :key="direction.value"
                                        :type="imageDirection === direction.value ? 'primary' : 'default'"
                                        @click="setImageDirection(direction.value)"
                                    >
                                        {{ direction.label }}
                                    </n-button>
                                </n-space>
                            </div>
                        </div>
                    </n-card>

                    <!-- 操作按钮 -->
                    <n-space justify="center">
                        <n-button @click="testCapture" type="info">测试截图</n-button>
                        <n-button @click="saveSettings" type="primary" :loading="saving">保存设置</n-button>
                        <n-button @click="closeDrawer">取消</n-button>
                    </n-space>
                </n-space>
            </div>
        </n-drawer-content>
    </n-drawer>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useMessage } from 'naive-ui'
import { useSystemStore } from '~/src/store'
import { updateSystemSettingList } from '~/src/service'

interface Props {
    visible: boolean
}

interface Emits {
    (e: 'update:visible', value: boolean): void
    (e: 'settings-saved'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const message = useMessage()
const systemStore = useSystemStore()

// 响应式数据
const visible = computed({
    get: () => props.visible,
    set: (value) => emit('update:visible', value)
})

const videoElement = ref<HTMLVideoElement>()
const captureCanvas = ref<HTMLCanvasElement>()
const saving = ref(false)
let stream: MediaStream | null = null

// 方向选项
const directions = [
    { value: 'up', label: '上方' },
    { value: 'right', label: '右侧' },
    { value: 'down', label: '下方' },
    { value: 'left', label: '左侧' }
]

// 当前设置
const cameraDirection = ref(systemStore.systemSettings?.cameraDirection || 'up')
const imageDirection = ref(systemStore.systemSettings?.imageDirection || 'up')

// 方向变换函数
const getTransformByDirection = (direction: string) => {
    switch (direction) {
         case 'up': return 'rotate(0deg)'
        case 'down': return 'rotate(180deg)'
        case 'left': return 'rotate(270deg) scaleX(-1)'
        case 'right': return 'rotate(90deg) scaleX(-1)'
        default: return ''
    }
}

// Canvas变换函数 - 修复right方向空白问题
const applyCanvasTransform = (ctx: CanvasRenderingContext2D, direction: string, canvasWidth: number, canvasHeight: number) => {
    console.log(`🔧 DirectionSettings Canvas变换: ${direction}, 尺寸: ${canvasWidth}x${canvasHeight}`)

    switch (direction) {
        case 'down':
            ctx.translate(canvasWidth, canvasHeight)
            ctx.rotate(Math.PI)
            console.log('   down变换: translate(' + canvasWidth + ', ' + canvasHeight + ') + rotate(180deg)')
            break
        case 'left':
            ctx.translate(0, canvasHeight)
            ctx.rotate(-Math.PI / 2)
            console.log('   left变换: translate(0, ' + canvasHeight + ') + rotate(-90deg)')
            break
        case 'right':
            // 修复right变换，确保中心对齐
            console.log('   🔍 修复right变换，确保中心对齐')
            ctx.translate(canvasWidth, 0)    // 移动到右上角
            ctx.rotate(Math.PI/2)            // 顺时针旋转90度
            console.log('   right变换: translate(' + canvasWidth + ', 0) + rotate(90deg)')
            break
    }
}

// 视频预览样式
const videoPreviewStyle = computed(() => ({
    transform: getTransformByDirection(cameraDirection.value),
    transition: 'transform 0.3s ease'
}))

// 设置摄像头方向
const setCameraDirection = (direction: string) => {
    cameraDirection.value = direction
}

// 设置截图方向
const setImageDirection = (direction: string) => {
    imageDirection.value = direction
    nextTick(() => {
        updateCapturePreview()
    })
}

// 开启摄像头
const startCamera = async () => {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 }
        })
        if (videoElement.value) {
            videoElement.value.srcObject = stream
        }
    } catch (error) {
        console.error('摄像头开启失败:', error)
        message.error('摄像头开启失败')
    }
}

// 关闭摄像头
const stopCamera = () => {
    if (stream) {
        stream.getTracks().forEach(track => track.stop())
        stream = null
    }
    if (videoElement.value) {
        videoElement.value.srcObject = null
    }
}

// 更新截图预览 - 增强版本，修复right方向空白问题
const updateCapturePreview = () => {
    console.log('开始更新截图预览...')

    if (!videoElement.value || !captureCanvas.value) {
        console.log('视频元素或Canvas元素不存在')
        return
    }

    const video = videoElement.value
    const canvas = captureCanvas.value
    const ctx = canvas.getContext('2d')

    if (!ctx) {
        console.log('无法获取Canvas上下文')
        return
    }

    if (video.videoWidth === 0 || video.videoHeight === 0) {
        console.log('视频尺寸无效:', video.videoWidth, 'x', video.videoHeight)
        return
    }

    console.log('视频尺寸:', video.videoWidth, 'x', video.videoHeight)
    console.log('截图方向:', imageDirection.value)

    try {
        // 创建临时Canvas进行原始截取
        const tempCanvas = document.createElement('canvas')
        const originalCanvasWidth = imageDirection.value === 'left' || imageDirection.value === 'right'
            ? video.videoHeight
            : video.videoWidth
        const originalCanvasHeight = imageDirection.value === 'left' || imageDirection.value === 'right'
            ? video.videoWidth
            : video.videoHeight

        tempCanvas.width = originalCanvasWidth
        tempCanvas.height = originalCanvasHeight
        const tempCtx = tempCanvas.getContext('2d')

        console.log('临时Canvas尺寸:', tempCanvas.width, 'x', tempCanvas.height)

        if (tempCtx) {
            // 清除临时Canvas
            tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height)

            tempCtx.save()
            applyCanvasTransform(tempCtx, imageDirection.value, tempCanvas.width, tempCanvas.height)
            tempCtx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight)
            tempCtx.restore()

            console.log('临时Canvas绘制完成')

            // 从临时Canvas中心截取到预览Canvas
            const scale = Math.min(300 / tempCanvas.width, 300 / tempCanvas.height)
            const scaledWidth = tempCanvas.width * scale
            const scaledHeight = tempCanvas.height * scale
            const offsetX = (300 - scaledWidth) / 2
            const offsetY = (300 - scaledHeight) / 2

            console.log('缩放参数:', { scale, scaledWidth, scaledHeight, offsetX, offsetY })

            ctx.clearRect(0, 0, 300, 300)
            ctx.fillStyle = '#f0f0f0'
            ctx.fillRect(0, 0, 300, 300)

            ctx.drawImage(
                tempCanvas,
                0, 0, tempCanvas.width, tempCanvas.height,
                offsetX, offsetY, scaledWidth, scaledHeight
            )

            console.log('截图预览更新完成')
        }
    } catch (error) {
        console.error('更新截图预览失败:', error)
    }
}

// 测试截图
const testCapture = () => {
    updateCapturePreview()
    message.info('截图预览已更新')
}

// 保存设置
const saveSettings = async () => {
    if (!systemStore.systemSettings) {
        message.error('系统设置未加载')
        return
    }

    saving.value = true
    try {
        // 更新系统设置
        systemStore.systemSettings.cameraDirection = cameraDirection.value
        systemStore.systemSettings.imageDirection = imageDirection.value

        // 调用接口保存到数据库
        const { error } = await updateSystemSettingList(systemStore.systemSettings)
        if (!error) {
            emit('settings-saved')
        } else {
            message.error('保存设置失败')
        }
    } catch (error) {
        console.error('保存设置失败:', error)
        message.error('保存设置失败')
    } finally {
        saving.value = false
    }
}

// 关闭drawer
const closeDrawer = () => {
    visible.value = false
}

// 监听drawer显示状态
watch(visible, (newVisible) => {
    if (newVisible) {
        // 初始化设置
        cameraDirection.value = systemStore.systemSettings?.cameraDirection || 'up'
        imageDirection.value = systemStore.systemSettings?.imageDirection || 'up'

        nextTick(() => {
            startCamera()
        })
    } else {
        stopCamera()
    }
})

// 监听视频加载完成，自动截取一张截图
watch(videoElement, (newVideo) => {
    if (newVideo) {
        newVideo.addEventListener('loadedmetadata', () => {
            console.log('视频元数据加载完成，开始自动截取')
            // 延迟一点时间确保视频完全准备好
            setTimeout(() => {
                updateCapturePreview()
                console.log('自动截取完成')
            }, 800) // 增加延迟时间确保截取成功
        })

        // 添加视频播放事件监听，确保视频开始播放后再截取
        newVideo.addEventListener('playing', () => {
            console.log('视频开始播放，再次尝试截取')
            setTimeout(() => {
                updateCapturePreview()
            }, 200)
        })
    }
})

onUnmounted(() => {
    stopCamera()
})
</script>

<style scoped>
.direction-settings {
    padding: 20px;
}

.setting-section {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.preview-container {
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
}

.video-preview {
    width: 300px;
    height: 240px;
    border: 2px solid #ddd;
    border-radius: 8px;
    overflow: hidden;
    position: relative;
    background: #f0f0f0;
}

.preview-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.capture-preview {
    border: 2px solid #007bff;
    border-radius: 8px;
    background: #f0f0f0;
}

.direction-label {
    position: absolute;
    bottom: 8px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
}

.direction-controls {
    display: flex;
    justify-content: center;
}
</style>
