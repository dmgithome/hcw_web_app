<template>
    <div class="system-setting p-6" style="border:1px solid #eee">
        <!-- 标题部分 -->
        <n-card>
            <div class="flex items-center">
                <n-icon class="mr-1" size="23">
                    <Settings />
                </n-icon>
                <h1 class="text-xl font-semibold">系统设置</h1>
            </div>
        </n-card>
        <!-- 设置表单 -->
        <n-card>
            <n-form :model="formData" label-placement="left" label-width="280" class="ml-8">
                <div class="space-y-6">
                    <!-- 输入项 -->
                    <n-form-item label="主界面无操作时退出登录的等待时长（秒）">
                        <n-input-number v-model:value="formData.noOperationExitLoginWaitTime" :min="0" :step="1"
                            class="w-full max-w-[300px]" @update:value="(val) => {
                                if (val === null || val < 0) {
                                    formData.noOperationExitLoginWaitTime = 0;
                                    message.error('等待时长不能小于0');
                                }
                            }" />
                        <span class="text-gray-500 ml-5">设置为0则不自动退出</span>
                    </n-form-item>

                    <n-form-item label="库存盘点轮次">
                        <n-input-number v-model:value="formData.stockInventoryCycle" :min="1" :step="1"
                            class="w-full max-w-[300px]" />
                            <span class="text-gray-500 ml-5">设置为0则不使用轮次设置</span>
                    </n-form-item>

                    <n-form-item label="库存盘点时间设置(秒)">
                        <n-input-number v-model:value="formData.stockInventoryTime" :min="1" :step="1"
                            class="w-full max-w-[300px]" />
                            <span class="text-gray-500 ml-5">设置为0则不使用时间设置</span>
                    </n-form-item>

                    <n-form-item label="上报货柜数据间隔（分钟）">
                        <n-input-number v-model:value="formData.reportCabinetDataInterval" :min="0" :step="1"
                            class="w-full max-w-[300px]" />
                        <span class="text-gray-500 ml-5">设置为0则不上报数据</span>
                    </n-form-item>

                    <!-- 开关设置 -->
                    <!-- 站内信功能暂时不需要，已注释
                    <n-form-item label="是否开启站内信">
                        <div class="flex items-center gap-4">
                            <n-switch v-model:value="formData.isEnableInStationMessage">
                                <template #checked>是</template>
                                <template #unchecked>否</template>
                            </n-switch>
                            <n-text class="text-gray-500">接收系统重要通知消息</n-text>
                        </div>
                    </n-form-item>
                    -->

                    <n-form-item label="是否开启定时重启">
                        <div class="flex items-center gap-4">
                            <n-switch v-model:value="formData.isEnableScheduledRestart">
                                <template #checked>是</template>
                                <template #unchecked>否</template>
                            </n-switch>
                            <n-text class="text-gray-500">每日按设定时间重启软件系统</n-text>
                        </div>
                    </n-form-item>

                    <!-- 条件时间选择 -->
                    <n-form-item v-if="formData.isEnableScheduledRestart" label="每日重启时间">
                        <n-time-picker v-model:formatted-value="formData.restartTime" format="HH:mm"
                            value-format="HH:mm" class="w-[160px]" />
                    </n-form-item>

                    <!-- 操作按钮 -->
                    <div class="pt-6 flex justify-end">
                        <n-button type="primary" @click="handleSave" class="w-[120px]">保存</n-button>
                    </div>
                </div>
            </n-form>
        </n-card>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Settings } from '@vicons/ionicons5'
// 引入 API 方法
import { fetchSystemSettingList, updateSystemSettingList } from '@/service/api/system'
import { useMessage } from 'naive-ui'
const message = useMessage()
// 初始化 formData 时添加类型声明
const formData = ref<SystemManagement.getSystemSettingList>(
    {
        noOperationExitLoginWaitTime: 0,
        stockInventoryCycle: 0,
        stockInventoryTime: 0,
        reportCabinetDataInterval: 0,
        isEnableInStationMessage: false, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
        isEnableScheduledRestart: false,
        restartTime: ''
    }
);

// 在页面加载时调用 fetchSystemSettingList 方法
onMounted(async () => {
    try {
        const response = await fetchSystemSettingList();
        console.log("获取系统设置列表成功:", response);
        if (response.data) {
            formData.value = {
                noOperationExitLoginWaitTime: response.data!.noOperationExitLoginWaitTime,
                stockInventoryCycle: response.data!.stockInventoryCycle,
                stockInventoryTime: response.data!.stockInventoryTime,
                reportCabinetDataInterval: response.data!.reportCabinetDataInterval,
                isEnableInStationMessage: response.data!.isEnableInStationMessage, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
                isEnableScheduledRestart: response.data!.isEnableScheduledRestart,
                restartTime: response.data!.restartTime?.substring(0, 5) || '' // 截取前5位HH:mm格式
            };
        }
    } catch (error) {
        console.log('获取系统设置列表失败:', error);
    }
});

const handleSave = async () => {
    try {
        const requestData = {
            noOperationExitLoginWaitTime: formData.value.noOperationExitLoginWaitTime,
            stockInventoryCycle: formData.value.stockInventoryCycle,
            stockInventoryTime: formData.value.stockInventoryTime,
            reportCabinetDataInterval: formData.value.reportCabinetDataInterval,
            isEnableInStationMessage: formData.value.isEnableInStationMessage, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
            isEnableScheduledRestart: formData.value.isEnableScheduledRestart,
            restartTime: formData.value.restartTime + ':00' // 补全秒数
        };
        let { data, error } = await updateSystemSettingList(requestData);
        if (error) {
            message.error("修改系统设置失败,错误信息:" + data)
            return
        }
        message.success("修改系统设置成功")

    } catch (error) {
        console.error('更新系统设置失败:', error);
    }
};


</script>

<style scoped>
.system-setting {
    @apply bg-gray-50 min-h-screen;
}

.n-form-item {
    @apply mb-6;
}
</style>