<template>
    <n-modal v-model:show="visible">
        <n-card style="width: 535px" title="指静脉录入">
            <div class="flex flex-col items-center gap-4">
                <template v-if="!hasFingerprintData">
                    <p class="text-center mb-4">依次点击开始注册按钮，根据语音提示：<br />每个角度都要轻放3次，指尖要碰到前端的凹槽</p>
                    <img src="/fingerprint.jpg" style="width: 420px; height: 150px;" />
                    <div class="flex flex-col items-center gap-4 mt-4" style="width: 100%;">
                        <div class="w-full px-6">
                            <n-progress v-if="isRegistering" type="line"
                                :percentage="Math.round((registerProgress / 6) * 100)" :height="30" :border-radius="8"
                                :fill-border-radius="4" status="success" :indicator-placement="'inside'"
                                class="progress-bar" style="
                                    --n-color: linear-gradient(90deg, #4CAF50 0%, #66BB6A 100%);
                                    --n-rail-color: #E8F5E9;
                                    --n-indicator-text-color: white;
                                ">
                                <span class="progress-text">{{ registerProgress }}/6 次采集</span>
                            </n-progress>

                            <n-alert v-if="isRegistering && errorMessage" type="error" class="mt-2">
                                {{ errorMessage }}
                            </n-alert>
                            <n-text depth="3" class="mt-2">
                                {{ registerStatusText }}
                            </n-text>
                        </div>
                        <n-button v-show="!isRegistering" type="primary" ghost style="width: 96px;" @click="handleFingerprintRegister">
                            开始注册
                        </n-button>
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
                    <n-button :disabled="!hasFingerprintData" type="primary" @click="handleSynce">同步指静脉</n-button>
                    <n-button @click="close">返回</n-button>
                </div>
            </div>
        </n-card>
    </n-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMessage } from 'naive-ui'
import { speakText } from '@/utils/speechUtils'
import { fingerRegisterApi, cancelLastRegisterApi, verifyFingerprintApi, saveFingerprintToDB, unbindFingerprint, syncFingerprintByUserId } from '@/service/api'
import { useDeviceStore, useMqttStore, useSystemStore, useVeinStore } from '~/src/store'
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
// mqtt 消息处理
const mqttStore = useMqttStore()
const deviceStore = useDeviceStore()
const systemStore = useSystemStore()
const veinStore = useVeinStore();
const registerProgress = ref(0);
const isRegistering = ref(false);
const errorMessage = ref('');
const registerStatusText = ref('等待开始注册');
const errorCount = ref(0); // 错误计数
const successCount = ref(0); // 成功计数
let bufferClearRetryCount = 0; // 缓冲区清除重试计数
const maxBufferClearRetries = 3; // 最大重试次数

// 在watch中更新状态文本
watch(() => veinStore.registerAttempts, async (attempts) => {
    registerStatusText.value = `当前进度：正在进行第 ${attempts} 次录入`;
    registerProgress.value = attempts;

    if (attempts > 6) {
        message.success('指静脉录入完成');
        hasFingerprintData.value = true;
        isRegistering.value = false;
    } else if (attempts > 0) {
        message.info(`正在进行第 ${attempts} 次录入...`);
    }
});

// 新增错误状态监听
watch(() => veinStore.errorMessages, (errors) => {
    if (errors.length >= 3) {
        errorMessage.value = '连续注册失败次数过多（3次），已自动终止流程';
        isRegistering.value = false;
        veinStore.resetRegistration();
    } else if (errors.length > 0) {
        errorMessage.value = `第 ${errors.length} 次失败：${errors[errors.length - 1]}`;
    }
});

async function handleFingerprintRegister() {
    veinStore.setDetectionMode('register');
    veinStore.stopDetection();
    isRegistering.value = true;
    errorMessage.value = '';
    registerProgress.value = 0;
    errorCount.value = 0;
    successCount.value = 0;

    try {
        registerStatusText.value = '正在初始化...';
        // 语音提示用户操作
        speakText('请将手指放入指静脉识别模块', 1.3);
        // await new Promise(resolve => setTimeout(resolve, 1000));
        try {
            // 清除上一次缓存
            let { data } = await cancelLastRegisterApi({ ip: mainCabinet.value!.ipAddress });
            if (data?.Success) {
                message.success('清除上一次缓存成功');
                registerStatusText.value = '清除上一次缓存成功';
            }

        } catch (err: any) {
            message.error(`清除缓冲区: ${err.message}（可能缓冲区本来就是空的）`);
            registerStatusText.value = '清除缓冲区失败, 请重试';
            isRegistering.value = false;
            return;
        }
        message.info('正在验证指静脉是否已存在...');
        registerStatusText.value = '请将手指放在指静脉识别模块上，验证指静脉是否已存在...';
        // 验证是否已存在指静脉

        const verifyRes = await verifyFingerprintApi({
            ip: mainCabinet.value!.ipAddress
        });
        await new Promise(resolve => setTimeout(resolve, 2000));
        if (verifyRes.data?.Success && verifyRes.data?.MatchedId) {
            message.error('该指静脉已存在，无法重复录入');
            // await speakText('指静脉信息已存在', 1.2);
            speakText('指静脉信息已存在', 1.2);

            isRegistering.value = false;
            registerStatusText.value = '指静脉信息已存在，无法重复录入';
            return;
        }
        registerStatusText.value = '请将手指放在指静脉识别模块上，开始注册...';

        // 开始注册流程
        let attempt = 1;
        while (attempt <= 7) {
            registerStatusText.value = `请放入手指，进行第 ${attempt} 次录入...`;
            // 添加await等待语音播报完成
            // await speakText(`请进行第 ${attempt} 次录入`, 1.3);
            speakText(`请进行第 ${attempt} 次录入`, 1.3);
            await new Promise(resolve => setTimeout(resolve, 3000));

            // 原有2000ms等待改为语音结束自动触发
            const registerRes = await fingerRegisterApi({
                ip: mainCabinet.value!.ipAddress,
                fingerId: currentUser.value.id,
                groupId: 1
            });

            if (!registerRes.data?.Success) {
                // result.ConfirmCode === 15 || errorMessage.includes('注册模板缓存区满')
                if (registerRes.data?.ConfirmCode === 15 || registerRes.data?.Message?.includes('注册模板缓存区满')) {
                    message.error(`缓冲区清除重试次数已达上限（${maxBufferClearRetries}次），停止注册`);
                    registerStatusText.value = `缓冲区清除重试次数已达上限（${maxBufferClearRetries}次），停止注册`;
                    try {
                        // 取消注册
                        await cancelLastRegisterApi({ ip: mainCabinet.value!.ipAddress, value: 0 });
                        // 等待一段时间
                        await new Promise(resolve => setTimeout(resolve, 1000));
                        // 尝试清除缓冲区
                        let { data } = await cancelLastRegisterApi({ ip: mainCabinet.value!.ipAddress });
                        if (data?.Success) {
                            message.success('缓冲区清除成功');
                        }

                        // 等待设备状态稳定
                        await new Promise(resolve => setTimeout(resolve, 1000));

                    } catch (error: any) {
                        speakText('缓冲区清除失败，请重试', 1.5);
                        // message.error(`清除缓冲区异常：${error.message}`);
                        errorMessage.value = `清除缓冲区异常：${error.message}`;
                        return;
                    }

                }
                errorCount.value++;
                errorMessage.value = `第 ${attempt} 次录入失败（已失败 ${errorCount.value} 次）`;

                if (errorCount.value >= 3) {
                    errorMessage.value = `连续注册失败次数过多（3次），已自动终止流程`;
                    throw new Error(`累计失败次数超过限制`);
                }

                // 失败后保持当前attempt不变，继续重试当前次
                // await speakText('录入失败，请重新放置手指', 1.3);
                speakText('录入失败，请重新放置手指', 1.3);
                registerStatusText.value = `录入失败，请重新放置手指`;
                // message.info("录入失败，请重新放置手指")
                new Promise(resolve => setTimeout(resolve, 2000));
                message.warning(registerRes.data?.Message || '录入失败，请重新放置手指')
                continue; // 跳过后续代码，重新尝试当前次
            }
            errorCount.value = 0;

            registerStatusText.value = `第 ${attempt} 次录入成功, 请放置下一个手指...`;
            errorMessage.value = '';
            // 仅在成功时更新进度
            successCount.value++;
            attempt++; // 成功后才增加attempt
            registerProgress.value = attempt;
            veinStore.registerAttempts = attempt;

            if (attempt === 7) {
                try {
                    registerStatusText.value = '正在保存注册数据...';
                    // 调用接口保存指静脉信息
                    let { data } = await cancelLastRegisterApi({ ip: mainCabinet.value!.ipAddress, value: 1 });
                    // register/end端点返回大写字段名
                    registerStatusText.value = '注册结果：${data?.Message}';
                    if (!data?.Success) {
                        throw new Error(data?.Message || '保存注册数据失败');
                    }
                    if (data?.Success) {
                        // 注册成功处理
                        message.success('指静脉录入成功');
                        hasFingerprintData.value = true;
                        speakText('指静脉录入完成', 1.2);
                        registerStatusText.value = '指静脉录入完成';
                        // 调用注册接口将数据保存导数据库中 saveFingerprintToDB
                        let { error, message: msg } = await saveFingerprintToDB({
                            fingerID: currentUser.value.id
                        });

                        if (error) {
                            return;
                        }
                        currentUser.value.vein = currentUser.value.id
                        // 保存成功后
                        close();
                        message.success("" + msg);
                    } else {
                        throw new Error(data?.Message || '保存注册数据失败');
                    }
                }
                catch (error: any) {
                    message.error("保存注册数据失败：" + error.message);
                    speakText('保存注册数据失败', 1.5);
                }
                return
            }
        }

    } catch (error: any) {
        errorMessage.value = error.message || '注册流程异常';
        speakText('录入失败，请重试', 1.5);
    } finally {
        isRegistering.value = false;
        registerStatusText.value = '';
        veinStore.resetRegistration();
    }
}

const close = () => {
    veinStore.setDetectionMode('login');
    // 启用定时器
    // veinStore.stopDetection();
    veinStore.initDevices();
    veinStore.startDetection();
    visible.value = false;
    hasFingerprintData.value = false;
    emit('update:vein', { id: currentUser.value?.vein?.id });

    // 
}


// 同步指静脉
async function handleSynce() {
    if (!currentUser.value?.id) {
        message.error('用户信息不完整');
        return;
    }
    try {
        const { data, error } = await syncFingerprintByUserId({
            userId: currentUser.value.id
        });
        if (error) {
            return;
        } else {
            message.success('同步成功');
        }
    } catch (error: any) {
        message.error(`同步异常：${error.message}`);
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
        const mainCabinetData = deviceStore.getMainCabinet;
        // 优化一下代码
        if (!mainCabinetData) {
            message.error('未找到主柜信息');
            speakText('未找到主柜信息');
            visible.value = false;
            return;
        }
        mainCabinet.value = {
            ipAddress: mainCabinetData.ipAddress || '',
            macAddress: mainCabinetData.macAddress || '',
            name: mainCabinetData.name || '',
            type: mainCabinetData.type || 'main',
            id: mainCabinetData.id || 0
        };

        // 停止定时器
        veinStore.stopDetection();

        currentUser.value = user;
        hasFingerprintData.value = user.vein?.id;
        visible.value = true;
        // speakText(hasFingerprintData.value ?
        //     `指静脉信息已录入，如需修改请先解绑` :
        //     ``);//请点击开始注册按钮，根据语音提示：每个角度都要轻放3次，指尖要碰到前端的凹槽
    },
    close
});

const handleUnbind = async () => {
    try {
        if (!currentUser.value?.id) {
            message.error('用户信息不完整');
            return;
        }
        const { error } = await unbindFingerprint({
            userFID: currentUser.value.id
        });
        if (error) throw new Error();
        message.success('解绑成功');
        hasFingerprintData.value = false;
        currentUser.value.vein = null;
        emit('save-success', '');
    } catch (error) {
        message.error('解绑失败');
    }
}
</script>

<style scoped>
.progress-bar {
    transition: width 0.3s ease-in-out;
}

.progress-text {
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0.5px;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}
</style>