<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 535px" title="指静脉录入">
            <div class="flex flex-col items-center gap-4">
                <template v-if="!hasFingerprintData">
                    <p class="text-center mb-4">依次点击下面3个按钮注册，根据语音提示：<br/>每个角度都要轻放3次，指尖要碰到前端的凹槽</p>
                    <img src="/public/fingerprint.jpg" style="width: 420px; height: 150px;" />
                    <div class="flex justify-center gap-4 mt-2" style="width: 380px;">
                        <n-button type="primary" ghost style="width: 96px;">左侧指静脉</n-button>
                        <n-button type="primary" ghost style="width: 96px;">正面指静脉</n-button>
                        <n-button type="primary" ghost style="width: 96px;">右侧指静脉</n-button>
                    </div>
                </template>

                <template v-else>
                    <n-text strong>已采集指静脉信息：</n-text>
                    <n-tag type="success" size="large">已录入</n-tag>
                </template>

                <div class="flex gap-3 mt-4">
                    <n-button :disabled="!hasFingerprintData" @click="handleUnbind" type="error" ghost>
                        解绑
                    </n-button>
                    <n-button :disabled="!hasFingerprintData" type="primary" @click="handleSave">保存</n-button>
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
// import { fingerprintRegister, fingerprintLogout } from '@/service/api'

const props = defineProps<{
    userData?: {
        fingerprintData?: string;
        id?: number;
    }
}>()
const emit = defineEmits(['submit', "save-success"])

const visible = ref(false)
const hasFingerprintData = ref(false)
const message = useMessage()
const currentUser = ref<any>(null)

const close = () => {
    visible.value = false;
    hasFingerprintData.value = false;
}

defineExpose({
    open: (user: any) => {
        currentUser.value = user;
        hasFingerprintData.value = !!user.fingerprintData;
        visible.value = true;
        speakText(hasFingerprintData.value ? '已有指静脉信息' : '请将手指放入识别器');
    },
    close
});

const handleSave = async () => {
    try {
        if (!hasFingerprintData.value) {
            message.error('请先采集指静脉信息');
            return;
        }

        const { data, error } = await fingerprintRegister({
            userId: currentUser.value?.id,
            fingerprintData: '模拟指静脉数据'
        });

        if (error) return;

        visible.value = false
        emit('save-success', '指静脉数据')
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

        const { data, error } = await fingerprintLogout({
            targetUserId: currentUser.value.id
        });

        if (error) throw new Error();

        message.success('解绑成功');
        hasFingerprintData.value = false;
        emit('save-success', '');
    } catch (error) {
        message.error('解绑失败');
    }
}
</script>