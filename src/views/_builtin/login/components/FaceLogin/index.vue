<template>
	<div style="display: flex;justify-content: center;align-items: center;">
		<n-button text class="absolute top-3 right-[11.7rem]" @click="rotateCameraDirection">
			<n-icon size="24">
				<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24">
					<path fill="currentColor"
						d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H4v-2h8a3.5 3.5 0 0 0 3.5-3.5a3.5 3.5 0 0 0-3.5-3.5H6.83l1.59 1.59L7 13L3 9l4-4l1.41 1.41L6.83 8H12m10 5.5a5.5 5.5 0 0 1-5.5 5.5H12v2h4.5a5.5 5.5 0 0 0 5.5-5.5a5.5 5.5 0 0 0-5.5-5.5h-5.17l1.59-1.59L13 9l-4 4l4 4l1.41-1.41L14.83 14H20a3.5 3.5 0 0 1-3.5 3.5A3.5 3.5 0 0 1 13 14h-2v-2h2a5.5 5.5 0 0 0 5.5 5.5A5.5 5.5 0 0 0 22 12z" />
				</svg>
			</n-icon>
		</n-button>
		<div v-if="isLoading">识别中...</div>
		<div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
		<div v-show="isShowVideo" style="position: relative; margin-top: -1.3rem; overflow: hidden; aspect-ratio: 16/13;">
			<!-- 新增宽高比约束 -->
			<video ref="videoElement" autoplay playsinline :style="{ transform: videoTransform }"
				style="width: 100%; height: 100%; object-fit: cover"> <!-- 修改为填充容器 -->
			</video>
			<canvas ref="canvasElement" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%">
			</canvas>
		</div>

	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onBeforeUnmount, watch } from "vue";
import { NButton, useMessage } from "naive-ui";
import { MQTT_TOPICS } from "~/src/settings/mqttTopic";
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from "~/src/store";
import { startFaceVideoStreamApi, stopFaceVideoStreamApi ,updateSystemSettingList} from "~/src/service";
import { speakText } from "~/src/utils";
// tracking 已经全局引入，无需再次引入


const authStore = useAuthStore();
const mqttStore = useMqttStore();
const deviceStore = useDeviceStore()
const systemStore = useSystemStore()
const message = useMessage()
//  videoStreamUrl: 'http://localhost:8080',
const isStreamActive = ref(false);
const videoStreamUrl = computed(() => {
	// 主柜地址
	return "http://" + deviceStore.getMainCabinet.ipAddress + ':8080';
})
const isLoading = ref(false);
const errorMessage = ref("");
const videoElement = ref<HTMLVideoElement | null>(null);
const canvasElement = ref<HTMLCanvasElement | null>(null);
let stream: MediaStream | null = null;
let tracker: any = null;
let trackerTask: any = null;
let scaleX = 1;
let scaleY = 1;
let closeTimer: ReturnType<typeof setTimeout> | null = null;
let isRegistering = false;
let lastRegisterTime = 0;


// 新增方向转换方法
const getTransformByDirection = (direction: string) => {
	switch (direction) {
		case 'down': return 'rotate(180deg)'
		case 'left': return 'rotate(-90deg)'
		case 'right': return 'rotate(90deg)'
		default: return 'none'
	}
}

const videoTransform = computed(() => getTransformByDirection(systemStore.systemSettings?.cameraDirection || 'up'))

const applyCanvasTransform = (ctx: CanvasRenderingContext2D, direction: string, width: number, height: number) => {
	switch (direction) {
		case 'down':
			ctx.translate(width, height)
			ctx.rotate(Math.PI)
			break
		case 'left':
			ctx.translate(0, height)
			ctx.rotate(-Math.PI / 2)
			break
		case 'right':
			ctx.translate(width, 0)
			ctx.rotate(Math.PI / 2)
			ctx.scale(-1, 1)
			break
	}
}

const canvas = document.createElement("canvas");
if (videoElement.value) {
	const direction = systemStore.systemSettings?.cameraDirection || 'up';
	canvas.width = direction === 'left' || direction === 'right'
		? videoElement.value.videoHeight
		: videoElement.value.videoWidth;
	canvas.height = direction === 'left' || direction === 'right'
		? videoElement.value.videoWidth
		: videoElement.value.videoHeight;

	const ctx = canvas.getContext("2d");
	if (ctx) {
		ctx.save();

		const direction = systemStore.systemSettings?.cameraDirection || 'up';
		applyCanvasTransform(ctx, direction, videoElement.value.videoWidth, videoElement.value.videoHeight);
		ctx.drawImage(videoElement.value, 0, 0, videoElement.value.videoWidth, videoElement.value.videoHeight);
		ctx.restore();
	}
}


// 新增摄像头方向切换方法（与faceDialog.vue中的实现一致）
const rotateCameraDirection = async() => {
    const directions = ['up', 'right', 'down', 'left']
    const currentIndex = directions.indexOf(systemStore?.systemSettings?.cameraDirection || 'up')
    const newDirection = directions[(currentIndex + 1) % 4]
    if (systemStore?.systemSettings) {
        systemStore.systemSettings.cameraDirection = newDirection;
        try {
            // const { error } = await updateSystemSettingList(systemStore.systemSettings as SystemManagement.getSystemSettingList)
            // if (!error) {
            //     message.success('摄像头方向设置已保存')
            // }
        } catch (error) {
            console.error('保存摄像头方向失败:', error)
            message.error('方向设置保存失败')
        }
    }
}

// 打开摄像头
const openCamera = async () => {
	// 需要判断摄像头是否已经被其他设备
	if (stream) {
		return;
	}
	try {
		console.log('开始请求摄像头访问...');
		stream = await navigator.mediaDevices.getUserMedia({ video: true }).catch(err => {
			console.error('摄像头访问错误详情:', err.name, err.message);
			console.error('错误对象:', err);

			// 根据错误类型提供更具体的提示
			if (err.name === 'NotAllowedError') {
				errorMessage.value = "摄像头权限被拒绝，请允许访问摄像头";
			} else if (err.name === 'NotFoundError') {
				errorMessage.value = "未找到摄像头设备";
			} else if (err.name === 'NotReadableError') {
				errorMessage.value = "摄像头被其他应用占用";
			} else {
				errorMessage.value = `摄像头访问失败: ${err.message}`;
			}
			throw err;
		});

		console.log('摄像头访问成功');
		if (videoElement.value) {
			videoElement.value.srcObject = stream;
		}
	} catch (error) {
		console.error('摄像头打开失败:', error);
		if (!errorMessage.value) {
			errorMessage.value = "无法打开摄像头，请检查设备权限";
		}
	}
};

const startFaceRegistration = async (imageData: string) => {
	if (isRegistering || Date.now() - lastRegisterTime < 500) {
		console.log('请求处理中或500ms内已触发，跳过本次请求');
		return;
	}

	isRegistering = true;
	lastRegisterTime = Date.now();

	try {
		const result = await authStore.loginByface(imageData);
		if (result) {
			closeCamera();
			speakText('人脸登录成功');
		}
	} catch (error) {
		errorMessage.value = "人脸登录失败，请重试";
		console.error('注册失败:', error);
	} finally {
		setTimeout(() => {
			isRegistering = false;
		}, 50);
	}
};

// 开始人脸追踪
const startFaceTracking = () => {
	if (videoElement.value && canvasElement.value) {
		const ctx = canvasElement.value.getContext("2d");
		tracker = new tracking.ObjectTracker("face");
		tracker.setInitialScale(4);
		tracker.setStepSize(2);
		tracker.setEdgesDensity(0.1);

		if (videoElement.value) {
			trackerTask = tracking.track(videoElement.value, tracker);
		}

		// 修改人脸追踪截图逻辑
		tracker.on("track", (event: any) => {
			if (ctx && canvasElement.value) {
				ctx.clearRect(0, 0, canvasElement.value.width, canvasElement.value.height);
				event.data.forEach((rect: any) => {
					// ... existing code ...
					if (rect.width > 0) {
						const canvas = document.createElement("canvas");
						if (videoElement.value) {
							const direction = systemStore.systemSettings?.cameraDirection || 'up'
							canvas.width = direction === 'left' || direction === 'right'
								? videoElement.value.videoHeight
								: videoElement.value.videoWidth
							canvas.height = direction === 'left' || direction === 'right'
								? videoElement.value.videoWidth
								: videoElement.value.videoHeight

							const ctx = canvas.getContext("2d")
							if (ctx) {
								ctx.save()
								applyCanvasTransform(ctx, direction, videoElement.value.videoWidth, videoElement.value.videoHeight)
								ctx.drawImage(videoElement.value, 0, 0, videoElement.value.videoWidth, videoElement.value.videoHeight)
								ctx.restore()
							}
						}
						const imageData = canvas.toDataURL("image/jpeg", 0.8)
						startFaceRegistration(imageData)
					}
				})
			}
		})

	}
};

// 关闭摄像头
const closeCamera = () => {
	if (stream) { // 只有当流存在时才执行关闭
		stream.getTracks().forEach((track) => track.stop());
		stream = null;
		console.log('摄像头已成功关闭');
	}
	// 添加清理追踪器的逻辑
	if (trackerTask) {
		trackerTask.stop();
		trackerTask = null;
	}
	if (tracker) {
		tracker.removeAllListeners();
		tracker = null;
	}
}

let lastImageData = ""; // 新增变量，用于存储上一次的图像数据

// 调用截图并发送请求
const startFaceLogin = async () => {
	if (isLoading.value) return;
	isLoading.value = true;
	errorMessage.value = "";

	try {
		if (videoElement.value) {
			const canvas = document.createElement("canvas");
			canvas.width = videoElement.value.videoWidth;
			canvas.height = videoElement.value.videoHeight;
			const ctx = canvas.getContext("2d");
			if (ctx) {
				ctx.drawImage(videoElement.value, 0, 0, canvas.width, canvas.height);
				const imageData = canvas.toDataURL("image/jpeg", 0.8);

				// 比较当前图像数据和上一次的图像数据
				if (imageData === lastImageData) {
					console.log("检测到相同人脸，跳过请求");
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
		errorMessage.value = "人脸识别失败，请重试";
	} finally {
		isLoading.value = false;
	}
};

// 订阅 人脸识别成功 事件
// function handleSucribeMqtt() {
// 	mqttStore.subscribe(MQTT_TOPICS.FACE_DETECTED, (message: any) => {
// 		try {
// 			const data = message; // 直接使用已解析的数据

// 			if (data.image?.length > 0) {
// 				if (closeTimer) clearTimeout(closeTimer);

// 				closeTimer = setTimeout(() => {
// 					authStore.loginByface("data:image/png;base64," + data.image[0])
// 						.then((res) => res && closeCamera())
// 						.catch((error) => {
// 							message.error('登录失败: ' + error.message);
// 						})
// 						.finally(() => {
// 							closeTimer = null;
// 						});
// 				}, 2000);
// 			}
// 		} catch (error) {
// 			console.error('处理MQTT消息失败:', error);
// 			message.error('人脸登录处理异常');
// 		}
// 	});
// }

// handleSucribeMqtt();

// 启动人脸识别视频流 -windows 版
// startFaceVideoStreamApi().then((res) => {
// 	if (res?.error) {
// 		speakText("开启视频流失败")
// 	} else {
// 		isLoading.value = true;
// 		speakText("请靠近摄像头, 开始人脸识别")
// 		isStreamActive.value = true;
// 	}
// });
// 组件挂载时打开摄像头
onMounted(() => {
	openCamera();
	startFaceLogin();
	if (videoElement.value && canvasElement.value) {
		// 监听视频元数据加载完成事件
		videoElement.value.addEventListener("loadedmetadata", () => {
			const videoWidth = videoElement.value ? videoElement.value.videoWidth : 0;
			const videoHeight = videoElement.value
				? videoElement.value.videoHeight
				: 0;
			const canvas = canvasElement.value;
			// 获取 canvas 的样式尺寸
			// 先检查 canvas 是否为 null，避免类型错误
			const styleWidth = canvas
				? parseInt(getComputedStyle(canvas).width, 10)
				: 0;
			// 先检查 canvas 是否为 null，避免类型错误
			const styleHeight = canvas
				? parseInt(getComputedStyle(canvas).height, 10)
				: 0;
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

	isShowVideo.value = true;

});

// 监听到用户登录后
const userID = computed(() => authStore.userInfo.userId);
const isShowVideo = ref(false);
watch(userID, (newValue,) => {
	if (newValue) {
		isShowVideo.value = false;
		// 关闭摄像头
		closeCamera();
		// 关闭视频流
		stopFaceVideoStreamApi();
		if (closeTimer) clearTimeout(closeTimer);
	}
});

// 组件卸载时关闭摄像头
onBeforeUnmount(() => {
	// 清除trackerTask
	if (trackerTask) {
		trackerTask.stop();
		trackerTask = null;
	}
	// 清除tracker
	if (tracker) {
		tracker.removeAllListeners();
		tracker = null;
	}
	//
	closeCamera();
	// 关闭视屏流
	// stopFaceVideoStreamApi();
	if (closeTimer) clearTimeout(closeTimer);
});
</script>

<style scoped>
.error-message {
	/* 参考指纹登录组件的样式解决方案 */
	background: linear-gradient(to right, #FF6B6B, #DC143C);
	-webkit-background-clip: text;
	-webkit-text-fill-color: transparent;
	background-clip: text;
	color: #DC143C;
	/* 兜底颜色，防止不支持背景裁剪的浏览器 */
	position: relative;
	z-index: 9999;
	display: block;
	font-size: 16px;
	font-weight: bold;
	margin-top: 10px;
	padding: 8px 12px;
	min-height: 20px;
	/* 确保有最小高度 */
	visibility: visible !important;
	/* 强制可见 */
	opacity: 1 !important;
	/* 强制不透明 */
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
