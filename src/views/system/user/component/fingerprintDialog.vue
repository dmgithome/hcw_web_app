<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 535px" title="指静脉录入">
            <div class="flex flex-col items-center gap-4">
                <template v-if="!hasFingerprintData">
                    <p class="text-center mb-4">依次点击开始注册按钮，根据语音提示：<br />每个角度都要轻放3次，指尖要碰到前端的凹槽</p>
                    <img src="/public/fingerprint.jpg" style="width: 420px; height: 150px;" />
                    <div class="flex justify-center gap-4 mt-2" style="width: 380px;">
                        <n-button type="primary" ghost style="width: 96px;"
                            @click="handleFingerprintRegister">开始注册</n-button>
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
                    <n-button :disabled="hasFingerprintData" type="primary" @click="handleSynce">同步指静脉</n-button>
                    <n-button @click="close">返回</n-button>
                </div>
            </div>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, defineEmits } from 'vue'
import { useMessage } from 'naive-ui'
import { speakText } from '@/utils/speechUtils'
import { fingerRegisterApi, fingerDeleteApi, fingerVerifyApi } from '@/service/api'
import { useDeviceStore, useMqttStore, useSystemStore } from '~/src/store'
import { MQTT_TOPICS } from '~/src/settings/mqttTopic'

const props = defineProps<{
    userData?: {
        fingerprintData?: string;
        id?: number;
    }
}>()
const emit = defineEmits(['submit', "save-success", "update:vein"])

const visible = ref(false)
const hasFingerprintData = ref(false)
const message = useMessage()
const currentUser = ref<any>(null)
const mainCabinet = ref<{ ipAddress: string; macAddress: string; name: string; type: "main" | "secondary"; id: number }>()

const close = () => {
    visible.value = false;
    hasFingerprintData.value = false;
    // 将更改信息传递给父组件
    emit('update:vein', { id: currentUser.value?.vein?.id }); // 新增此行
}

// mqtt 消息处理
const mqttStore = useMqttStore()
const deviceStore = useDeviceStore()
const systemStore = useSystemStore()

// 同步指静脉
async function handleSynce() {
    if (!currentUser.value?.id) {
        message.error('用户信息不完整');
        return;
    }
}

// mqtt
function handleMqttMessage() {
    // 指静脉注册进度
    mqttStore.subscribe(MQTT_TOPICS.FINGER_VEIN_REGISTER, (payload, topic) => {
        let { MAC, name, msg, n } = payload
        if (MAC === mainCabinet.value?.macAddress) {
            if (name === "注册成功") {
                // 注册成功
                speakText("指静脉录入成功", 1.2);
                // 调用注册接口
                fingerRegisterApi(currentUser.id).then(({ error }) => {
                    if (error) {
                        message.error("指静脉信息写入数据库失败");
                        return;
                    }
                });
                close()
            } else if (name === "注册") {
                speakText("再放一次", 1.4)
            }
        }
    })
}

// 调用硬件注册接
async function handleFingerprintRegister() {
    try {
        message.info('正在连接硬件...');
        // speakText('正在初始化指静脉采集设备',1.4);
        const { data, error } = await fingerVerifyApi(mainCabinet.value!.ipAddress);

        if (error) {
            speakText('硬件连接失败，请检查设备', 1.2);
            message.error('硬件调用失败');
            return;
        }

        speakText('请分三次放置手指，每次保持2秒', 1.5); // 较快语速提示操作
    } catch (err) {
        speakText('系统异常，请重试', 1.8); // 紧急提示使用更快语速
        message.error('接口调用异常');
    }
}


defineExpose({
    open: (user: any) => {
        if (!user) {
            message.error('用户信息不完整');
            return;
        }
        // 获取主柜信息
        const deviceStore = useDeviceStore();
        // 由于 deviceStore.getMainCabinet 返回的属性可能为 undefined，需要做默认值处理
        const mainCabinetData = deviceStore.getMainCabinet;
        mainCabinet.value = {
            ipAddress: mainCabinetData.ipAddress || '',
            macAddress: mainCabinetData.macAddress || '',
            name: mainCabinetData.name || '',
            type: mainCabinetData.type || 'main',
            id: mainCabinetData.id || 0
        };

        if (!mainCabinet.value?.macAddress) {
            message.warning('请先设置主柜');
            speakText('请先设置主柜');
            visible.value = false;
            return;
        }

        handleMqttMessage() // 订阅mqtt 消息
        currentUser.value = user;
        hasFingerprintData.value = user.vein?.id;
        visible.value = true;
        speakText(hasFingerprintData.value ?
            `指静脉信息已录入，如需修改请先解绑` :
            ``);//请点击开始注册按钮，根据语音提示：每个角度都要轻放3次，指尖要碰到前端的凹槽
    },
    close
});

const handleUnbind = async () => {
    try {
        if (!currentUser.value?.id) {
            message.error('用户信息不完整');
            return;
        }
        const { data, error } = await fingerDeleteApi({
            userID: currentUser.value.id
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