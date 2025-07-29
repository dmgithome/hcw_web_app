<template>
    <div class="setting-container">
        <!-- 添加加载动画 -->
        <n-spin :show="isLoading" description="数据加载中，请稍候...">
            <!-- Header -->
            <n-card class="">
                <div class="flex items-center">
                    <n-icon class="mr-2" size="20">
                        <SettingsSharp />
                    </n-icon>
                    <h1 class="text-xl font-bold" style="font-size: 24px !important;">业务设置</h1>
                </div>
            </n-card>
            <!-- 设置表单 -->
            <n-card>
                <n-form ref="formRef" :model="formData" label-placement="left" label-width="auto"
                    require-mark-placement="right-hanging">
                    <!-- 关门盘点设置 -->
                    <n-form-item label="关门盘点是否显示结果：" path="isShowInventoryResult">
                        <n-radio-group v-model:value="formData.isShowInventoryResult">
                            <n-space>
                                <n-radio :value=true label="是" />
                                <n-radio :value=false label="否" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>

                    <!-- 上架入库方式 -->
                    <n-form-item label="上架入库方式：" path="onShelfInboundMethod">
                        <n-radio-group v-model:value="formData.onShelfInboundMethod">
                            <n-space>
                                <n-radio value="hasOrder" label="有单入库上架" />
                                <n-radio value="noOrder" label="无单入库上架" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>

                    <!-- 退库方式 -->
                    <n-form-item label="退库方式：" path="outboundMethod">
                        <n-radio-group v-model:value="formData.outboundMethod">
                            <n-space>
                                <n-radio value="hasOrder" label="有单退库" />
                                <n-radio value="noOrder" label="无单退库" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>

                    <!-- 预警设置-取用未归还 -->
                    <n-form-item label="是否开启取用未归还预警：" path="isEnableTakeUnreturnWarning">
                        <n-radio-group v-model:value="formData.isEnableTakeUnreturnWarning">
                            <n-space>
                                <n-radio :value=true label="是" />
                                <n-radio :value=false label="否" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>

                    <!-- 预警设置-越权 -->
                    <n-form-item style="margin: 0;padding: 0;" label="是否开启越权预警：" path="isEnableOverprivilegeWarning"
                        class="form-item-spacing">
                        <n-radio-group v-model:value="formData.isEnableOverprivilegeWarning">
                            <n-space>
                                <n-radio :value=true label="是" />
                                <n-radio :value=false label="否" />
                            </n-space>
                        </n-radio-group>
                    </n-form-item>

                    <!-- 库存预警 -->
                    <div>
                        <n-form-item style="margin: 0;padding: 0;" label="是否开启库存预警：" path="isEnableStockWarning"
                            class="form-item-spacing">
                            <n-radio-group v-model:value="formData.isEnableStockWarning">
                                <n-space>
                                    <n-radio :value=true label="是" />
                                    <n-radio :value=false label="否" />
                                </n-space>
                            </n-radio-group>
                        </n-form-item>
                        <!-- 库存预警配置区域 - 添加边框样式形成独立配置块 -->
                        <div v-if="formData.isEnableStockWarning === true" class="mb-10">
                            <div class="p-4 rounded border border-gray-300 dark:border-gray-600 inline-block">
                                <label class="text-gray-600 dark:text-gray-200 mr-20">请配置库存预警相关参数：</label>
                                <n-button type="primary" class="w-48"
                                    @click="handleOpenDrawer('inventorySetting')">耗材库存预警设置</n-button>
                            </div>
                        </div>
                    </div>
                    <!-- 效期预警 -->
                    <div>
                        <n-form-item style="margin: 0;padding: 0;" label="是否开启效期预警：" path="isEnableExpiryWarning"
                            class="form-item-spacing">
                            <n-radio-group v-model:value="formData.isEnableExpiryWarning">
                                <n-space>
                                    <n-radio :value=true label="是" />
                                    <n-radio :value=false label="否" />
                                </n-space>
                            </n-radio-group>
                        </n-form-item>
                        <!-- 效期预警配置区域 - 添加边框样式形成独立配置块 -->
                        <div v-if="formData.isEnableExpiryWarning === true" class="mb-10">
                            <div class="p-4 rounded border border-gray-300 dark:border-gray-600 inline-block">
                                <label class="text-gray-600 dark:text-gray-200 mr-20">请配置效期预警相关参数：</label>
                                <n-button type="primary" class="w-48"
                                    @click="handleOpenDrawer('expirySetting')">耗材效期预警设置</n-button>
                            </div>
                        </div>
                    </div>
                    <div>
                        <n-form-item style="margin: 0;padding: 0;" label="是否开启自动申领：" path="isEnableAutoApplication"
                            class="form-item-spacing">
                            <n-radio-group v-model:value="formData.isEnableAutoApplication">
                                <n-space>
                                    <n-radio :value=true label="是" />
                                    <n-radio :value=false label="否" />
                                </n-space>
                            </n-radio-group>
                        </n-form-item>
                        <!-- 
                            自动申领配置区域 - 更新为bordered容器样式
                            样式修复：
                            1. 移除config-wrapper类避免双重padding
                            2. 添加inline-block让容器根据内容大小自适应
                            3. 保持mb-10的底部边距
                            4. 现在边框大小会根据内容自动调整，不再是全宽度
                        -->
                        <div v-if="formData.isEnableAutoApplication === true" class="mb-10">
                            <div class="p-4 rounded border border-gray-300 dark:border-gray-600 inline-block">
                                <label class="text-gray-600 dark:text-gray-200 mr-20">请配置自动申领相关参数：</label>
                                <n-button type="primary" class="w-48" style="width: 220px;"
                                    @click="handleOpenDrawer('autoApplySetting')">自动申领方案和周期设置</n-button>
                            </div>
                        </div>
                    </div>

                    <n-form-item label="设置取用未消耗提示时间（天）：" path="setTakeUnconsumedPromptTime">
                        <n-input-number v-model:value="formData.setTakeUnconsumedPromptTime" min="0"
                            class="w-full max-w-[180px]">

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
        </n-spin>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { SettingsSharp } from "@vicons/ionicons5"
import SettingDrawer from './component/index.vue'
import { fetchBusinessSettingList, updateBusinessSettingList } from '@/service/api/system'
import { useSystemStore } from '@/store'

const systemStore = useSystemStore();
// 抽屉组件
const settingDrawerRef = ref<InstanceType<typeof SettingDrawer>>()
const currentSetting = ref<string>('')
// 表单数据结构
interface SettingForm {
    isShowInventoryResult: boolean
    onShelfInboundMethod: string
    outboundMethod: string
    isEnableTakeUnreturnWarning: boolean
    isEnableOverprivilegeWarning: boolean
    isEnableStockWarning: boolean
    isEnableExpiryWarning: boolean
    isEnableAutoApplication: boolean
    setTakeUnconsumedPromptTime: number
}

// 初始化表单数据
const formData = ref<SettingForm>({
    isShowInventoryResult: true,
    onShelfInboundMethod: 'hasOrder',
    outboundMethod: 'hasOrder',
    isEnableTakeUnreturnWarning: true,
    isEnableOverprivilegeWarning: true,
    isEnableStockWarning: true,
    isEnableExpiryWarning: true,
    isEnableAutoApplication: true,
    setTakeUnconsumedPromptTime: 7
})

async function submitForm() {
    try {
        const { data } = await updateBusinessSettingList(formData.value);
        if (data) {
            window.$message?.success('保存成功');
        }
        systemStore.initBusinessSettings();
    } catch (error) {
        console.error('保存业务设置失败:', error);
        window.$message?.error('保存失败，请重试');
    }
}


// 新增加载状态
const isLoading = ref(true);

onMounted(async () => {
    try {
        isLoading.value = true; // 开始加载
        const response = await fetchBusinessSettingList();
        if (response.data) {
            formData.value = {
                ...response.data,
                setTakeUnconsumedPromptTime: response.data.setTakeUnconsumedPromptTime || 7
            }
        }
    } catch (error) {
        console.error('获取业务设置失败:', error)
    } finally {
        isLoading.value = false; // 结束加载
    }
})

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
    border-radius: 4px;
}

/* 新增加载动画样式 */
:deep(.n-spin-content) {
    min-height: 500px;
}
</style>
