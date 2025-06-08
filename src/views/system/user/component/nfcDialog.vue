<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 500px" title="NFC卡注册">
            <div class="flex flex-col items-center gap-4">
                <template v-if="!currentCard && !hasNewCard">
                    <n-icon size="64" :component="ExclamationCircleFilled" />
                    <p>未检测到NFC卡，请将卡片贴近读卡器</p>
                </template>

                <template v-else>
                    <n-text strong>已检测到卡片：</n-text>
                    <n-tag type="success" size="large">{{ hasNewCard ? NewCard : currentCard }}</n-tag>

                    <n-tag v-if="!hasNewCard" type="warning" size="medium" class="ml-2">
                        已注册
                    </n-tag>
                </template>

                <div class="flex gap-3 mt-4">
                    <n-button :disabled="!currentCard" @click="handleUnbind" type="error" ghost>
                        解绑
                    </n-button>
                    <n-button :disabled="!hasNewCard" type="primary" @click="handleSave">保存</n-button>
                    <n-button @click="close">返回</n-button>
                </div>
            </div>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, watch, defineEmits } from 'vue'
import { useMessage } from 'naive-ui'
import { ExclamationCircleFilled } from '@vicons/antd'
import { useMqttStore } from '@/store/mqtt'
import { speakText } from '@/utils/speechUtils'
import { useSystemStore, useAuthStore, useDeviceStore } from '@/store';
import { nfcRegister, nfcLogout } from '@/service/api'


const props = defineProps<{
    userData?: {
        nfcCard?: string;
        id?: number;
    }
}>()
const emit = defineEmits(['submit', "save-success"])

const visible = ref(false)
const currentCard = ref('')
const hasNewCard = ref(false)
const message = useMessage()
const mqttStore = useMqttStore()
const deviceStore = useDeviceStore()
const NewCard = ref<string>('')
const currentUser = ref<any>(null) // 假设这里有用户信息，用于保存新卡号和用户ID


const systemStore = useSystemStore();
const authStore = useAuthStore();

const handleNfcMessage = (payload: any) => {
    const cardNumber = payload.toString();
    const device = deviceStore.getDeviceBymac(payload.ReaderId);

    if (systemStore.nfcAuthStatus === 'registering') {
        // 注册模式处理
        if (cardNumber && cardNumber !== NewCard.value) {
            currentCard.value = cardNumber;
            hasNewCard.value = true;
            speakText('检测到新卡号，请确认保存');
        }
    } else {
        // 登录模式处理
        // 为了避免类型错误，使用可选链操作符和空值合并操作符确保传入的参数为字符串类型
        authStore.loginByNFC(device?.ipAddress ?? '', cardNumber, device?.macAddress ?? '')
            .then(success => {
                if (success) visible.value = false;
            });
    }
}

const close = () => {
    visible.value = false;
    hasNewCard.value = false; // 重置新卡状态
    systemStore.setnfcAuthStatus('logging');
    systemStore.resetNfcCardNumber(); // 新增重置操作
}
// 暴露方法添加状态设置
defineExpose({
    open: (user: any, mode: 'logging' | 'registering' = 'logging') => {

        systemStore.setnfcAuthStatus('registering');
        // mqttStore.subscribe('dk25_nfc/card', handleNfcMessage);
        currentUser.value = user; // 保存用户信息
        currentCard.value = user.nfc.cardNumber || '';

        hasNewCard.value = !!user.nfcCard; // 新增注册状态标记
        visible.value = true;
        speakText((mode === 'registering' && !currentCard.value)
            ? '请将NFC卡贴近读卡器'
            : '');
    },
    close
});

watch(() => systemStore.getNfcCardNumber, (newVal) => {
    if (newVal && newVal !== currentCard.value) {
        NewCard.value = newVal;
        hasNewCard.value = true;
        speakText('检测到新卡号，请确认保存');
    }
}, { immediate: true })


// 处理保存时从store获取卡号
const handleSave = async () => {
    try {
        if (NewCard.value === '') {
            message.error('请先检测到新卡号');
            return;
        }
        if (currentCard.value === NewCard.value) {
            message.error('新卡号与原卡号相同');
            return;
        }
        let params: {
            id?: number; // 假设这是用户ID字段
            cardNumber: string; // 假设这是新卡号字段
            userId: number; // 假设这是用户ID字段
        } = {
            cardNumber: NewCard.value, // 从store中获取
            userId: currentUser.value?.id // 假设userId是用户ID
        }
        if (currentUser.value.nfc?.id) {
            // 由于 params 初始类型可能不包含 id 属性，重新定义 params 以包含 id 属性
            params = {
                ...params,
                id: Number(currentUser.value.nfc?.id)
            };
        }

        // 调用API保存逻辑
        let { data, error } = await nfcRegister(params); // 假设这是你的API调用函数})
        // 
        systemStore.resetNfcCardNumber()

        if (error) {
            return;
        }

        visible.value = false
        emit('save-success', NewCard.value)  // 新增此行触发事件
    } catch (error) {
        message.error('保存失败')
    }
}
// 在handleSave函数后添加解绑处理函数
const handleUnbind = async () => {
    try {
        if (!currentUser.value?.id) {
            message.error('用户信息不完整');
            return;
        }

        const { data, error } = await nfcLogout({
            targetUserId: currentUser.value.id
        });

        if (error) throw new Error();

        message.success('解绑成功');
        currentCard.value = '';
        hasNewCard.value = false;
        emit('save-success', ''); // 清空已绑定卡号
    } catch (error) {
        message.error('解绑失败');
    }
}

</script>
