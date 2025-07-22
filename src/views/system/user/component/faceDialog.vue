<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 37.5rem;height: 43rem;display: flex;justify-content: center;align-items: center;"
            title="人脸录入"> <!-- 加宽对话框 -->
            <div class="flex flex-col items-center"
                style="width: 30rem; height: 30rem;align-items: center;justify-content: center;"
                v-if="!showFaceContent">
                <template v-if="currentUser?.face?.id">
                    <img :src="currentUser?.face?.face_img" alt="人脸图片" class="w-100 h-100 rounded-1 mb-1 mt-0"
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
import { unbindFaceInfoByUserIdApi } from '~/src/service';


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


const handleImageError = (e: Event) => {
    const target = e.target as HTMLImageElement;
    target.style.display = 'none';
    // 可以在这里添加默认图片替换逻辑
};

defineExpose({
    open: (user: any) => {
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
</script>