<template>
    <div class="setting-container">
        <!-- Header -->
        <n-card class="">
            <div class="flex items-center">
                <n-icon class="mr-2" size="20">
                    <SettingsSharp />
                </n-icon>
                <h1 class="text-xl font-bold">业务设置</h1>
            </div>
        </n-card>

        <!-- 设置表单 -->
        <n-card>
            <n-form ref="formRef" :model="formData" label-placement="left" label-width="auto"
                require-mark-placement="right-hanging">
                <!-- 关门盘点设置 -->
                <n-form-item label="关门盘点是否显示结果：" path="showResult">
                    <n-radio-group v-model:value="formData.showResult">
                        <n-space>
                            <n-radio :value=true label="是" />
                            <n-radio :value=false label="否" />
                        </n-space>
                    </n-radio-group>
                </n-form-item>

                <!-- 上架入库方式 -->
                <n-form-item label="上架入库方式：" path="storageMethod">
                    <n-radio-group v-model:value="formData.storageMethod">
                        <n-space>
                            <n-radio value="with_order" label="有单入库上架" />
                            <n-radio value="without_order" label="无单入库上架" />
                        </n-space>
                    </n-radio-group>
                </n-form-item>

                <!-- 退库方式 -->
                <n-form-item label="退库方式：" path="returnMethod">
                    <n-radio-group v-model:value="formData.returnMethod">
                        <n-space>
                            <n-radio value="with_order" label="有单退库" />
                            <n-radio value="without_order" label="无单退库" />
                        </n-space>
                    </n-radio-group>
                </n-form-item>

                <!-- 预警设置 -->
                <n-form-item label="是否开启取用未归还预警：" path="takeAlert">
                    <n-radio-group v-model:value="formData.takeAlert">
                        <n-space>
                            <n-radio :value=true label="是" />
                            <n-radio :value=false label="否" />
                        </n-space>
                    </n-radio-group>
                </n-form-item>

                <div>
                    <n-form-item style="margin: 0;padding: 0;" label="是否开启越权预警：" path="overtakeAlert"
                        class="form-item-spacing">
                        <n-radio-group v-model:value="formData.overtakeAlert">
                            <n-space>
                                <n-radio :value=true label="是" />
                                <n-radio :value=false label="否" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>
                    <div v-if="formData.overtakeAlert === true" class="config-wrapper mb-10">
                        <label class="text-gray-600 mr-20">请配置库存预警相关参数：</label>
                        <n-button type="primary" class="w-48"
                            @click="handleOpenDrawer('inventorySetting')">耗材库存预警设置</n-button>
                    </div>
                </div>

                <div>
                    <n-form-item style="margin: 0;padding: 0;" label="是否开启效期预警：" path="overtakeAlert"
                        class="form-item-spacing">
                        <n-radio-group v-model:value="formData.expireAlert">
                            <n-space>
                                <n-radio :value=true label="是" />
                                <n-radio :value=false label="否" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>
                    <div v-if="formData.expireAlert === true" class="config-wrapper mb-10">
                        <label class="text-gray-600 mr-20">请配置效期预警相关参数：</label>
                        <n-button type="primary" class="w-48"
                            @click="handleOpenDrawer('expirySetting')">耗材效期预警设置</n-button>
                    </div>
                </div>
                <div>
                    <n-form-item style="margin: 0;padding: 0;" label="是否开启自动申领：" path="overtakeAlert"
                        class="form-item-spacing">
                        <n-radio-group v-model:value="formData.autoApply">
                            <n-space>
                                <n-radio :value=true label="是" />
                                <n-radio :value=false label="否" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>
                    <div v-if="formData.autoApply === true" class="config-wrapper mb-10">
                        <label class="text-gray-600 mr-20">请配置自动申领相关参数：</label>
                        <n-button type="primary" class="w-48"
                            @click="handleOpenDrawer('autoApplySetting')">自动申领方案和周期设置</n-button>
                    </div>
                </div>

                <n-form-item label="设置取用未消耗提示时间（天）：" path="unapplyDuration">
                    <n-input-number v-model:value="formData.unapplyDuration" min="0">
                        <template #suffix>
                            天
                        </template>
                    </n-input-number>
                    <span style="color: #AAAAAA; font-size: 13px; margin-left:5px">
                        0表示不设置长时间取用未消耗提示
                    </span>
                </n-form-item>
                <!-- 保存按钮,放左边 -->
                <div style="width: 100%; height: 40px;display: flex; justify-content: end;">
                    <n-button type="primary" class="w-48" @click="submitForm">
                        保存
                    </n-button>

                </div>
            </n-form>
        </n-card>
        <SettingDrawer ref="settingDrawerRef" :active-component="currentSetting" />
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { SettingsSharp } from "@vicons/ionicons5"
import SettingDrawer from './component/index.vue'


// 抽屉组件
const settingDrawerRef = ref<InstanceType<typeof SettingDrawer>>()
const currentSetting = ref<string>('')
// 表单数据结构
interface SettingForm {
    showResult: boolean
    // 上架入库方式：true 有单入库上架，false 无单入库上架
    storageMethod: string
    // 退库方式：true 有单退库，false 无单退库
    returnMethod: string
    takeAlert: boolean
    overtakeAlert: boolean
    // 效期预警
    expireAlert: boolean
    // 自动申领
    autoApply: boolean
    // 消耗未申领时长
    unapplyDuration: number
}

// 初始化表单数据
const formData = ref<SettingForm>({
    showResult: true,
    storageMethod: 'with_order',
    returnMethod: 'with_order',
    takeAlert: true,
    overtakeAlert: true,
    expireAlert: true,
    autoApply: true,
    unapplyDuration: 7,
})

function submitForm() {
    // 提交表单数据
    console.log('提交表单数据:', formData.value)
}

// 打开抽屉
function handleOpenDrawer(value: string) {
    settingDrawerRef.value?.openDrawer(value)
}

onMounted(() => {
    // 初始化表单数据
    // 可以根据实际情况从后端获取数据
})

// 卸载
onUnmounted(() => {
    // 可以在组件卸载时执行一些清理操作
})
</script>

<style scoped>
.setting-container {
    @apply p-4;
}

.n-form-item {
    @apply mb-6;

    :deep(.n-form-item-label) {
        @apply text-gray-600 font-medium;
        min-width: 180px;
    }
}

:deep(.form-item-spacing) {
    margin-bottom: 2px !important;
}

.config-wrapper {
    margin-top: 2px;
    padding: 12px;
    background: #f5f5f5;
    border-radius: 4px;
}
</style>