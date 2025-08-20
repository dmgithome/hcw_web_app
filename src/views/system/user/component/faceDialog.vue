<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 37.5rem;height: 43rem;display: flex;justify-content: center;align-items: center;"
            title="人脸录入"> <!-- 加宽对话框 -->

            <n-button text class="absolute top-3 right-3" @click="rotateCameraDirection">
                <n-icon size="24">
                    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24">
                        <path fill="currentColor"
                            d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H4v-2h8a3.5 3.5 0 0 0 3.5-3.5a3.5 3.5 0 0 0-3.5-3.5H6.83l1.59 1.59L7 13L3 9l4-4l1.41 1.41L6.83 8H12m10 5.5a5.5 5.5 0 0 1-5.5 5.5H12v2h4.5a5.5 5.5 0 0 0 5.5-5.5a5.5 5.5 0 0 0-5.5-5.5h-5.17l1.59-1.59L13 9l-4 4l4 4l1.41-1.41L14.83 14H20a3.5 3.5 0 0 1-3.5 3.5A3.5 3.5 0 0 1 13 14h-2v-2h2a5.5 5.5 0 0 0 5.5 5.5A5.5 5.5 0 0 0 22 12z" />
                    </svg>
                </n-icon>
            </n-button>
            <div class="flex flex-col items-center"
                style="width: 30rem; height: 30rem;align-items: center;justify-content: center;"
                v-if="!showFaceContent">
                <template v-if="currentUser?.face?.id">
                    <img :src="currentUser.face.face_img" 
             class="w-100 h-100 rounded-1 mb-1 mt-0"
             @load="handleImageLoad"
             @error="handleImageError" />
                        
                    <span class="text-gray-500 text-sm mt-5">该用户已采集人脸信息</span>
                </template>
            </div>
            <div v-else>
                <face-content ref="faceContentRef" :user-id="currentUser?.id" style="width:30rem; height: 30rem"
                    @success="handleRegistrationSuccess" @cancel="handleRegistrationError" />
                <span class="text-gray-400 text-center text-sm px-2"
                    style="display: block;">暂无人脸信息，请点击「开始采集」录入人脸信息</span>
            </div>


            <!-- 新增操作按钮 -->
            <n-space justify="center" class="mt-6">

                <n-button type="primary" @click="startFaceRegistration" class="w-32"
                    :class="{ 'opacity-75': isRegistering }">
                    {{ showFaceContent ? '开始采集' : '重新采集' }}
                </n-button>
                <n-button v-if="currentUser?.face?.id" type="error" @click="handleUnbindFace" class="w-32">
                    解绑人脸
                </n-button>
                <n-button @click="close">返回</n-button>
            </n-space>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useMessage } from 'naive-ui'
import { speakText } from '@/utils/speechUtils'
// import { faceRegister, faceLogout } from '@/service/api'

import FaceContent from './faceContent.vue'
import { unbindFaceInfoByUserIdApi, updateSystemSettingList } from '~/src/service';

// 新增store引用
import { useSystemStore } from '@/store/modules/system'

const systemStore = useSystemStore()
const props = defineProps<{
    userData?: {
        faceData?: string;
        id?: number;
    }
}>()

const emit = defineEmits(['submit', "save-success"])

const visible = ref(false)
const hasFaceData = ref(false)
const message = useMessage()
const currentUser = ref<any>(null)

const close = () => {
    visible.value = false;
    hasFaceData.value = false;
    // stopCamera 
    faceContentRef.value?.stopCamera();
    // emit("save-success", currentUser.value)
}

const imageLoaded = ref(false);

const handleImageLoad = () => {
    imageLoaded.value = true;
};
const handleImageError = (e: Event) => {
    const target = e.target as HTMLImageElement;
    target.style.display = 'none';
    // 可以在这里添加默认图片替换逻辑
};

defineExpose({
    open: (user: any) => {
        if (user.face?.face_img && !user.face.face_img.startsWith('data:image/')) {
            user.face.face_img = `data:image/jpeg;base64,${user.face.face_img}`;
        };
        currentUser.value = user;
        hasFaceData.value = user.face?.id ? true : false;
        visible.value = true;
        showFaceContent.value = user.face?.id ? false : true;
    },
    close
});


const showFaceContent = ref(false)
const faceContentRef = ref<InstanceType<typeof FaceContent>>()
const isRegistering = ref(false)

const startFaceRegistration = () => {
    speakText('请正对摄像头开始采集人脸信息');
    showFaceContent.value = true
    isRegistering.value = true

    // 新增平台检测提示
    const isWindows = navigator.userAgent.indexOf('Windows') !== -1
    if (isWindows) {
        // speakText('Windows系统请确保已连接摄像头设备');
        console.log('Windows系统请确保已连接摄像头设备');
    }

    nextTick(() => {
        faceContentRef.value?.startCamera()
    })
}

const handleRegistrationSuccess = (imageData: string) => {
    currentUser.value.face = {
        id: Date.now(), // 模拟生成ID
        face_img: imageData
    }
    hasFaceData.value = true
    showFaceContent.value = false
    isRegistering.value = false
    message.success('人脸注册成功')
    // 关闭对话框
    emit('save-success', imageData)
    close()
}

// 注册失败，重新采集
const handleRegistrationError = () => {
    hasFaceData.value = false;
    setTimeout(() => {
        showFaceContent.value = false;
    }, 800)

}


// 新增人脸解绑方法
const handleUnbindFace = async () => {
    try {
        if (!currentUser.value?.id) return;

        const { error } = await unbindFaceInfoByUserIdApi(currentUser.value.id);
        if (error) return;

        message.success('人脸解绑成功');
        currentUser.value.face = null;
        hasFaceData.value = false;
        showFaceContent.value = true;
    } catch (error) {
        console.error('人脸解绑失败:', error);
        message.error('解绑请求失败');
    }
};


// 摄像头方向切换方法
const rotateCameraDirection = async() => {
    const directions = ['up', 'right', 'down', 'left']
    const currentIndex = directions.indexOf(systemStore?.systemSettings?.cameraDirection || 'up')
    const newDirection = directions[(currentIndex + 1) % 4]
    if (systemStore?.systemSettings) {
        systemStore.systemSettings.cameraDirection = newDirection;
        try {
            // 调用接口更新设置
            const { error } = await updateSystemSettingList(systemStore.systemSettings as SystemManagement.getSystemSettingList)
            if (!error) {
                message.success('摄像头方向设置已保存')
            }
        } catch (error) {
            console.error('保存摄像头方向失败:', error)
            message.error('方向设置保存失败')
        }
    }
    // 调用接口更新设置
    // updateSystemSettings({ cameraDirection: newDirection })  
    

}
</script>