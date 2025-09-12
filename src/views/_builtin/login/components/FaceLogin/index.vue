<template>
  <div style="display: flex; justify-content: center; align-items: center">
    <n-button text class="absolute top-3 right-[11.7rem]" @click="openDirectionSettings">
      <n-icon size="24">
        <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H4v-2h8a3.5 3.5 0 0 0 3.5-3.5a3.5 3.5 0 0 0-3.5-3.5H6.83l1.59 1.59L7 13L3 9l4-4l1.41 1.41L6.83 8H12m10 5.5a5.5 5.5 0 0 1-5.5 5.5H12v2h4.5a5.5 5.5 0 0 0 5.5-5.5a5.5 5.5 0 0 0-5.5-5.5h-5.17l1.59-1.59L13 9l-4 4l4 4l1.41-1.41L14.83 14H20a3.5 3.5 0 0 1-3.5 3.5A3.5 3.5 0 0 1 13 14h-2v-2h2a5.5 5.5 0 0 0 5.5 5.5A5.5 5.5 0 0 0 22 12z"
          />
        </svg>
      </n-icon>
    </n-button>
    <div v-if="isLoading">识别中...</div>
    <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
    <div v-show="isShowVideo" style="position: relative; margin-top: -1.3rem; overflow: hidden; aspect-ratio: 16/13">
      <!-- 新增宽高比约束 -->
      <video
        ref="videoElement"
        autoplay
        playsinline
        :style="{ transform: videoTransform }"
        style="width: 100%; height: 100%; object-fit: cover"
      >
        <!-- 修改为填充容器 -->
      </video>
      <canvas ref="canvasElement" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%"></canvas>
    </div>
  </div>

  <!-- 方向设置drawer -->
  <DirectionSettings v-model:visible="directionSettingsVisible" @settings-saved="handleDirectionSettingsSaved" />
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onBeforeUnmount, onActivated, onDeactivated, watch, onUnmounted } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '~/src/store';
import { startFaceVideoStreamApi, stopFaceVideoStreamApi, updateSystemSettingList } from '~/src/service';
import { speakText } from '~/src/utils';
import DirectionSettings from '~/src/views/system/user/component/DirectionSettings.vue';
// tracking 已经全局引入，无需再次引入

const authStore = useAuthStore();
const mqttStore = useMqttStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const message = useMessage();
//  videoStreamUrl: 'http://localhost:8080',
const isStreamActive = ref(false);
const videoStreamUrl = computed(() => {
  // 主柜地址
  return `http://${deviceStore.getMainCabinet.ipAddress}:8080`;
});
const isLoading = ref(false);
const errorMessage = ref('');
const videoElement = ref<HTMLVideoElement | null>(null);
const canvasElement = ref<HTMLCanvasElement | null>(null);
let stream: MediaStream | null = null;
let tracker: any = null;
let trackerTask: any = null;
let scaleX = 1;
let scaleY = 1;
const closeTimer: ReturnType<typeof setTimeout> | null = null;
let isRegistering = false;
let lastRegisterTime = 0;

// 新增方向转换方法 - 与faceContent.vue保持一致
const getTransformByDirection = (direction: string) => {
  switch (direction) {
    case 'up':
      return 'rotate(0deg)';
    case 'down':
      return 'rotate(180deg)';
    case 'left':
      return 'rotate(270deg) scaleX(-1)';
    case 'right':
      return 'rotate(90deg) scaleX(-1)';
    default:
      return '';
  }
};

const videoTransform = computed(() => getTransformByDirection(systemStore.systemSettings?.cameraDirection || 'up'));

// 计算以中心为基准的截取参数，保证中间信息完整
const calculateCenterCaptureParams = (videoWidth: number, videoHeight: number, direction: string) => {
  // 定义目标尺寸（可以根据需要调整）
  const targetWidth = 600; // 目标宽度
  const targetHeight = 600; // 目标高度，使用正方形保证中心信息完整

  let canvasWidth: number;
  let canvasHeight: number;

  // 根据旋转方向调整Canvas尺寸
  if (direction === 'left' || direction === 'right') {
    canvasWidth = targetHeight; // 旋转90度时宽高互换
    canvasHeight = targetWidth;
  } else {
    canvasWidth = targetWidth;
    canvasHeight = targetHeight;
  }

  // 计算视频中心点
  const videoCenterX = videoWidth / 2;
  const videoCenterY = videoHeight / 2;

  // 计算以中心为基准的截取区域
  const sourceWidth = Math.min(videoWidth, targetWidth);
  const sourceHeight = Math.min(videoHeight, targetHeight);

  // 从中心开始计算截取区域，确保中心信息完整
  const sourceX = Math.max(0, videoCenterX - sourceWidth / 2);
  const sourceY = Math.max(0, videoCenterY - sourceHeight / 2);

  // 如果视频尺寸小于目标尺寸，居中显示
  const destWidth = sourceWidth;
  const destHeight = sourceHeight;
  const destX = (targetWidth - destWidth) / 2;
  const destY = (targetHeight - destHeight) / 2;

  console.log('FaceLogin中心截取计算:', {
    video: { width: videoWidth, height: videoHeight, centerX: videoCenterX, centerY: videoCenterY },
    target: { width: targetWidth, height: targetHeight },
    canvas: { width: canvasWidth, height: canvasHeight },
    source: { x: sourceX, y: sourceY, width: sourceWidth, height: sourceHeight },
    dest: { x: destX, y: destY, width: destWidth, height: destHeight }
  });

  return {
    canvasWidth,
    canvasHeight,
    sourceRegion: {
      x: sourceX,
      y: sourceY,
      width: sourceWidth,
      height: sourceHeight
    },
    destRegion: {
      x: destX,
      y: destY,
      width: destWidth,
      height: destHeight
    }
  };
};

const applyCanvasTransform = (ctx: CanvasRenderingContext2D, direction: string, width: number, height: number) => {
  console.log(`🔧 FaceLogin applyCanvasTransform: ${direction}, Canvas尺寸: ${width}x${height}`);

  switch (direction) {
    case 'down':
      ctx.translate(width, height);
      ctx.rotate(Math.PI);
      console.log(`   down变换: translate(${width}, ${height}) + rotate(180deg)`);
      break;
    case 'left':
      ctx.translate(0, height);
      ctx.rotate(-Math.PI / 2);
      console.log(`   left变换: translate(0, ${height}) + rotate(-90deg)`);
      break;
    case 'right':
      // 修复right变换，确保中心对齐
      console.log('   🔍 修复right变换，确保中心对齐');
      ctx.translate(width, 0); // 移动到右上角
      ctx.rotate(Math.PI / 2); // 顺时针旋转90度
      console.log(`   right变换: translate(${width}, 0) + rotate(90deg)`);
      break;
  }
};

const canvas = document.createElement('canvas');
if (videoElement.value) {
  // 截取图像时使用imageDirection，而不是cameraDirection
  const direction = systemStore.systemSettings?.imageDirection || 'up';

  // 根据旋转方向调整canvas尺寸，确保所见即所得
  if (direction === 'left' || direction === 'right') {
    canvas.width = videoElement.value.videoHeight; // 旋转时宽高互换
    canvas.height = videoElement.value.videoWidth;
  } else {
    canvas.width = videoElement.value.videoWidth;
    canvas.height = videoElement.value.videoHeight;
  }

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save();
    applyCanvasTransform(ctx, direction, canvas.width, canvas.height);
    ctx.drawImage(videoElement.value, 0, 0, videoElement.value.videoWidth, videoElement.value.videoHeight);
    ctx.restore();
  }
}

// 打开方向设置页面
const openDirectionSettings = () => {
  directionSettingsVisible.value = true;
};

// 方向设置drawer的显示状态
const directionSettingsVisible = ref(false);

// 处理方向设置保存后的回调
const handleDirectionSettingsSaved = () => {
  directionSettingsVisible.value = false;
  message.success('方向设置已保存');
};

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
        errorMessage.value = '摄像头权限被拒绝，请允许访问摄像头';
      } else if (err.name === 'NotFoundError') {
        errorMessage.value = '未找到摄像头设备';
      } else if (err.name === 'NotReadableError') {
        errorMessage.value = '摄像头被其他应用占用';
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
      errorMessage.value = '无法打开摄像头，请检查设备权限';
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
      // speakText('人脸登录成功');
    }
  } catch (error) {
    errorMessage.value = '人脸登录失败，请重试';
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
    // const ctx = canvasElement.value.getContext("2d");
    // 移除人脸追踪器相关代码

    // 添加定时调用逻辑 - 每1秒执行一次截图和登录请求
    const captureInterval = setInterval(() => {
      if (videoElement.value) {
        // 保留原有的截图逻辑
        const canvas = document.createElement('canvas');
        // 截取图像时使用imageDirection，而不是cameraDirection
        const direction = systemStore.systemSettings?.imageDirection || 'up';

        if (direction === 'left' || direction === 'right') {
          canvas.width = videoElement.value.videoHeight;
          canvas.height = videoElement.value.videoWidth;
        } else {
          canvas.width = videoElement.value.videoWidth;
          canvas.height = videoElement.value.videoHeight;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          applyCanvasTransform(ctx, direction, canvas.width, canvas.height);
          ctx.drawImage(videoElement.value, 0, 0, videoElement.value.videoWidth, videoElement.value.videoHeight);
          ctx.restore();
        }

        const imageBase64 = canvas.toDataURL('image/jpeg', 0.8);
        const formattedImage = `data:image/jpeg;base64,${imageBase64.split(',')[1]}`;
        startFaceRegistration(formattedImage);
      }
    }, 1000); // 1秒间隔

    // 组件卸载时清除定时器
    onUnmounted(() => {
      clearInterval(captureInterval);
    });
  }
};

// 关闭摄像头 - 增强版本，完全清理资源
const closeCamera = () => {
  console.log('🔧 开始关闭摄像头和清理资源...');

  // 1. 停止视频流
  if (stream) {
    stream.getTracks().forEach(track => {
      track.stop();
      console.log('视频轨道已停止:', track.kind);
    });
    stream = null;
    console.log('✅ 视频流已清理');
  }

  // 2. 清理视频元素 - 增强清理
  if (videoElement.value) {
    // 暂停视频
    videoElement.value.pause();
    // 清除源
    videoElement.value.srcObject = null;
    videoElement.value.src = '';
    // 重置视频元素状态
    videoElement.value.load();
    // 移除所有事件监听器
    videoElement.value.onloadedmetadata = null;
    videoElement.value.onplay = null;
    videoElement.value.onerror = null;
    console.log('✅ 视频元素已完全清理');
  }

  // 3. 清理追踪器
  if (trackerTask) {
    trackerTask.stop();
    trackerTask = null;
    console.log('✅ 追踪任务已停止');
  }
  if (tracker) {
    tracker.removeAllListeners();
    tracker = null;
    console.log('✅ 追踪器已清理');
  }

  // 4. 清理Canvas
  if (canvasElement.value) {
    const ctx = canvasElement.value.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvasElement.value.width, canvasElement.value.height);
    }
    console.log('✅ Canvas已清理');
  }

  // 5. 重置状态
  isLoading.value = false;
  errorMessage.value = '';
  isShowVideo.value = false;

  // 6. 清理DOM引用，防止内存泄漏
  setTimeout(() => {
    // 强制清理可能的DOM引用
    if (videoElement.value) {
      const parent = videoElement.value.parentNode;
      if (parent) {
        const newVideo = document.createElement('video');
        newVideo.autoplay = true;
        newVideo.playsInline = true;
        newVideo.muted = true;
        parent.replaceChild(newVideo, videoElement.value);
      }
    }
    console.log('✅ DOM引用已清理');
  }, 50);

  // 7. 强制垃圾回收提示（开发环境）
  if (process.env.NODE_ENV === 'development') {
    setTimeout(() => {
      if (window.gc) {
        window.gc();
        console.log('🗑️ 已触发垃圾回收');
      }
    }, 100);
  }

  // 8. 清理全局状态，防止影响其他组件
  setTimeout(() => {
    // 清理可能的全局CSS影响
    document.body.classList.remove('face-login-active');
    // 清理可能的全局事件监听器
    window.removeEventListener('beforeunload', closeCamera);
    console.log('✅ 全局状态已清理');
  }, 100);

  // 9. 通知父组件清理完成
  setTimeout(() => {
    console.log('📢 通知父组件：人脸登录资源清理完成');
    window.dispatchEvent(
      new CustomEvent('face-login-cleanup-complete', {
        detail: {
          timestamp: Date.now(),
          componentType: 'FaceLogin'
        }
      })
    );
  }, 150);

  console.log('🎉 摄像头和资源清理完成');
};

let lastImageData = ''; // 新增变量，用于存储上一次的图像数据

// 调用截图并发送请求
const startFaceLogin = async () => {
  if (isLoading.value) return;
  isLoading.value = true;
  errorMessage.value = '';

  try {
    if (videoElement.value) {
      // 检查视频尺寸
      if (videoElement.value.videoWidth === 0 || videoElement.value.videoHeight === 0) {
        console.log('视频尺寸无效，无法进行截取');
        // 设置一个默认的尺寸
        videoElement.value.width = 640;
        videoElement.value.height = 600;
        await new Promise(resolve => setTimeout(resolve, 100)); // 等待视频加载
        return;
      }

      const canvas = document.createElement('canvas');
      const direction = systemStore.systemSettings?.imageDirection || 'up';

      console.log('=== startFaceLogin截取开始 ===');
      console.log('视频尺寸:', videoElement.value.videoWidth, 'x', videoElement.value.videoHeight);
      console.log('截图方向:', direction);

      // 第一步：创建临时Canvas，应用旋转变换
      const tempCanvas = document.createElement('canvas');
      const originalCanvasWidth =
        direction === 'left' || direction === 'right' ? videoElement.value.videoHeight : videoElement.value.videoWidth;
      const originalCanvasHeight =
        direction === 'left' || direction === 'right' ? videoElement.value.videoWidth : videoElement.value.videoHeight;

      tempCanvas.width = originalCanvasWidth;
      tempCanvas.height = originalCanvasHeight;
      const tempCtx = tempCanvas.getContext('2d');

      console.log('临时Canvas尺寸:', tempCanvas.width, 'x', tempCanvas.height);

      if (tempCtx) {
        // 清除临时Canvas
        tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);

        // 在临时Canvas上应用旋转变换
        tempCtx.save();
        applyCanvasTransform(tempCtx, direction, tempCanvas.width, tempCanvas.height);
        tempCtx.drawImage(videoElement.value, 0, 0, videoElement.value.videoWidth, videoElement.value.videoHeight);
        tempCtx.restore();

        console.log('✅ 第一步完成：旋转变换已应用');

        // 第二步：从旋转后的临时Canvas中心截取600x600
        const centerCaptureParams = calculateCenterCaptureParams(
          tempCanvas.width,
          tempCanvas.height,
          'up' // 临时Canvas已经旋转过了，所以这里用'up'
        );

        // 设置最终Canvas为600x600
        canvas.width = 600;
        canvas.height = 600;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          // 清除最终Canvas
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#f0f0f0';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // 从临时Canvas中心截取到最终Canvas（不需要再次旋转）
          ctx.drawImage(
            tempCanvas,
            centerCaptureParams.sourceRegion.x,
            centerCaptureParams.sourceRegion.y,
            centerCaptureParams.sourceRegion.width,
            centerCaptureParams.sourceRegion.height,
            centerCaptureParams.destRegion.x,
            centerCaptureParams.destRegion.y,
            centerCaptureParams.destRegion.width,
            centerCaptureParams.destRegion.height
          );

          console.log('✅ 第二步完成：中心截取已完成');
          console.log('最终图片尺寸:', canvas.width, 'x', canvas.height);
        }
      }

      const imageData = canvas.toDataURL('image/jpeg', 0.8);

      // 比较当前图像数据和上一次的图像数据
      if (imageData === lastImageData) {
        console.log('检测到相同人脸，跳过请求');
        return;
      }

      lastImageData = imageData; // 更新上一次的图像数据

      // 调用人脸识别 API
      console.log('开始人脸识别');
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
  } catch (error) {
    errorMessage.value = '人脸识别失败，请重试';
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

  isShowVideo.value = true;
});

// 监听到用户登录后
const userID = computed(() => authStore.userInfo.userId);
const isShowVideo = ref(false);
watch(userID, newValue => {
  if (newValue) {
    isShowVideo.value = false;
    // 关闭摄像头
    closeCamera();
    // 关闭视频流
    // stopFaceVideoStreamApi();
    if (closeTimer) clearTimeout(closeTimer);
  }
});

// 组件激活时重新初始化（用于keep-alive场景）
onActivated(() => {
  console.log('🔄 FaceLogin组件激活，重新初始化');
  // 延迟一点时间确保DOM完全渲染
  setTimeout(() => {
    if (!stream) {
      // 只有在没有视频流时才重新开启
      openCamera();
      startFaceLogin();
    }
  }, 100);
});

// 组件停用时清理资源（用于keep-alive场景）
onDeactivated(() => {
  console.log('🔄 FaceLogin组件停用，清理资源');
  // 立即清理资源
  closeCamera();
  // 延迟清理，确保彻底清理
  setTimeout(() => {
    closeCamera();
  }, 100);
});

// 组件卸载时关闭摄像头
onBeforeUnmount(() => {
  console.log('🔄 FaceLogin组件即将卸载，开始彻底清理资源');

  // 立即清理资源
  if (trackerTask) {
    trackerTask.stop();
    trackerTask = null;
  }
  if (tracker) {
    tracker.removeAllListeners();
    tracker = null;
  }
  closeCamera();

  // 清理定时器
  if (closeTimer) clearTimeout(closeTimer);

  // 强制清理所有可能的DOM引用
  setTimeout(() => {
    console.log('🔄 FaceLogin第一次延迟清理执行');
    closeCamera();

    // 清理可能的内存泄漏
    if (videoElement.value) {
      videoElement.value.remove();
    }
    if (canvasElement.value) {
      canvasElement.value.remove();
    }

    // 强制垃圾回收
    if (window.gc) {
      window.gc();
    }
  }, 100);

  // 延迟清理，确保在组件切换过程中彻底清理
  setTimeout(() => {
    console.log('🔄 FaceLogin第二次延迟清理执行');
    closeCamera();

    // 强制清理全局视频流（防止残留）
    navigator.mediaDevices.getUserMedia({ video: false, audio: false }).catch(() => {
      // 忽略错误，这只是为了触发浏览器清理
    });

    // 最终通知清理完成
    window.dispatchEvent(
      new CustomEvent('face-login-final-cleanup', {
        detail: {
          timestamp: Date.now(),
          phase: 'onBeforeUnmount'
        }
      })
    );
  }, 300);

  // 关闭视屏流
  // stopFaceVideoStreamApi();
});
</script>

<style scoped>
.error-message {
  /* 参考指纹登录组件的样式解决方案 */
  background: linear-gradient(to right, #ff6b6b, #dc143c);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  color: #dc143c;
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
