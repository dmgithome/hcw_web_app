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
                        <n-input-number v-model:value="formData.logoutTimeout" :min="0" :step="1"
                            class="w-full max-w-[300px]" />
                        <span class="text-gray-500 ml-5">设置为0则不自动退出</span>
                    </n-form-item>

                    <n-form-item label="库存盘点轮次">
                        <n-input-number v-model:value="formData.inventoryRounds" :min="1" :step="1"
                            class="w-full max-w-[300px]" />

                    </n-form-item>

                    <n-form-item label="上报货柜数据间隔（分钟）">
                        <n-input-number v-model:value="formData.reportInterval" :min="0" :step="1"
                            class="w-full max-w-[300px]" />
                        <span class="text-gray-500 ml-5">设置为0则不上报数据</span>
                    </n-form-item>

                    <!-- 开关设置 -->
                    <n-form-item label="是否开启站内信">
                        <div class="flex items-center gap-4">
                            <n-switch v-model:value="formData.enableMessage">
                                <template #checked>是</template>
                                <template #unchecked>否</template>
                            </n-switch>
                            <n-text class="text-gray-500">接收系统重要通知消息</n-text>
                        </div>
                    </n-form-item>

                    <n-form-item label="是否开启定时重启">
                        <div class="flex items-center gap-4">
                            <n-switch v-model:value="formData.enableReboot">
                                <template #checked>是</template>
                                <template #unchecked>否</template>
                            </n-switch>
                            <n-text class="text-gray-500">每日按设定时间重启软件系统</n-text>
                        </div>
                    </n-form-item>

                    <!-- 条件时间选择 -->
                    <n-form-item v-if="formData.enableReboot" label="每日重启时间">
                        <n-time-picker v-model:formatted-value="formData.rebootTime" format="HH:mm" value-format="HH:mm"
                            class="w-[160px]" />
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
import { ref } from 'vue'
import {
    NIcon,
    NForm,
    NFormItem,
    NInputNumber,
    NSwitch,
    NTimePicker,
    NButton,
    NText
} from 'naive-ui'
import { Settings } from '@vicons/ionicons5'

const formData = ref({
    logoutTimeout: 900,    // 默认15分钟
    inventoryRounds: 3,
    reportInterval: 30,
    enableMessage: true,
    enableReboot: false,
    rebootTime: '03:00'
})

const handleSave = () => {
    console.log('保存系统设置:', formData.value)
    // 这里可以添加保存到服务器的逻辑
}
</script>

<style scoped>
.system-setting {
    @apply bg-gray-50 min-h-screen;
}

.n-form-item {
    @apply mb-6;
}
</style>