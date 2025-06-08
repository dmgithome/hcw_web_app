<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 535px" title="人脸录入">
            <div class="flex flex-col items-center gap-4">
                <template v-if="!hasFaceData">
                    <n-icon size="150" :component="ExclamationCircleFilled" style="width: 150px; height: 150px; border-radius: 0;" />
                    <p>未检测到人脸信息，请正对摄像头</p>
                </template>

                <template v-else>
                    <n-text strong>已采集人脸信息：</n-text>
                    <n-tag type="success" size="large">已录入</n-tag>
                </template>

                <div class="flex gap-3 mt-4">
                    <n-button :disabled="!hasFaceData" @click="handleUnbind" type="error" ghost>
                        解绑
                    </n-button>
                    <n-button :disabled="!hasFaceData" type="primary" @click="handleSave">保存</n-button>
                    <n-button @click="close">返回</n-button>
                </div>
            </div>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, defineEmits } from 'vue'
import { useMessage } from 'naive-ui'
import { ExclamationCircleFilled } from '@vicons/antd'
import { speakText } from '@/utils/speechUtils'
// import { faceRegister, faceLogout } from '@/service/api'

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
}

defineExpose({
    open: (user: any) => {
        console.log('faceDialog open方法被调用', user)
        currentUser.value = user;
        hasFaceData.value = !!user.faceData;
        visible.value = true;
        speakText(hasFaceData.value ? '已有人脸信息' : '请正对摄像头开始采集');
    },
    close
});

const handleSave = async () => {
    try {
        if (!hasFaceData.value) {
            message.error('请先采集人脸信息');
            return;
        }

        const { data, error } = await faceRegister({
            userId: currentUser.value?.id,
            faceData: '模拟人脸数据' // 实际项目中这里应该是采集到的人脸特征数据
        });

        if (error) return;

        visible.value = false
        emit('save-success', '人脸数据')
    } catch (error) {
        message.error('保存失败')
    }
}

const handleUnbind = async () => {
    try {
        if (!currentUser.value?.id) {
            message.error('用户信息不完整');
            return;
        }

        const { data, error } = await faceLogout({
            targetUserId: currentUser.value.id
        });

        if (error) throw new Error();

        message.success('删除成功');
        hasFaceData.value = false;
        emit('save-success', '');
    } catch (error) {
        message.error('删除失败');
    }
}
</script>