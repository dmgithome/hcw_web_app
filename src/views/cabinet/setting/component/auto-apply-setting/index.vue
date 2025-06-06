<template>
    <div class="auto-apply-setting p-4">
        <div style="font-size: 24px;display: flex;align-items: center;margin-bottom: 8px; color: var(--primary);">
            <n-icon class="mr-2 ">
                <Settings />
            </n-icon>
            <label class="text-lg font-medium">自动申领补货设置</label>

        </div>
        <!-- 自动申领补货方式 -->
        <div class="mb-8 mt-10 pl-20">
            <label class="mr-10 font-medium">
                自动申领补货方式：
            </label>
            <n-radio-group v-model:value="selectedMethod">
                <n-radio value="fixed" label="定量补货">
                    <n-text class="ml-2">定量补货</n-text>
                </n-radio>
                <n-radio value="maxStock" label="最大库存量补货">
                    <n-text class="ml-2">最大库存量补货</n-text>
                </n-radio>
            </n-radio-group>
            <div id="desc" class="mt-5">
                <label class=" text-gray-400 block">
                    定量补货：按照固定的数量补货，比如到补货点或者补货时间，始终补充200根香烟，这种指定补货数量的补货方式成为定量补货。
                    补货数量=订货补货数量（设置时需要取整）
                </label>
                <label class="text-gray-400 block ">
                    最大库存量补货：按照最大库存量动态确定补货数量，
                    公式为：补货数量=取整类型（取整基数（最大库存数量-实时库存）），向上取整时订单数量总会多一个，尤其对于货位数量有少量便宜的情况。
                </label>
            </div>
        </div>

        <!-- 自动申领补货触发规则 -->
        <div class="mb-8 mt-10 pl-20 full">
            <label class="mr-10 font-medium">
                自动申领补货触发规则：
            </label>
            <n-checkbox-group v-model:value="selectedTriggers" vertical class="mt-5 ml-5">
                <n-space vertical :size="16">
                    <n-checkbox value="reorderPoint" label="再订货点触发">

                    </n-checkbox>
                    <div class="ml-5 flex" v-if="selectedTriggers.includes('reorderPoint')"
                        style="width: 100%;height: 50px;display: flex; align-items: center;">
                        <label style="font-size: 16px;">时间：</label>
                        <n-time-picker v-model:formatted-value="reorderPointTime" format="HH:mm" value-format="HH:mm"
                            placeholder="选择触发时间" class="w-40" />
                        <label style="font-size: 14px;color: #797979;margin-left: 2px;">
                            请设置再订货点触发的时间，
                            例如设置为08:00，则当库存低于再订货点时，
                            系统会自动在每天的08:00触发补货操作。
                        </label>
                    </div>
                    <n-checkbox value="fixedTime" label="固定时间触发">
                        <n-text class="ml-2 text-gray-400">每日固定时间自动检查库存</n-text>
                    </n-checkbox>

                    <div class="ml-2" v-if="selectedTriggers.includes('fixedTime')">
                        <!-- 日期多选 -->
                        <n-space> <label style="font-size: 16px;margin-right: 5px;">
                                日期：
                            </label>
                            <n-checkbox-group v-model:value="selectedDays">
                                <n-checkbox value="monday" label="星期一">
                                    <n-text class="ml-2 text-gray-400">
                                        每周一自动检查库存
                                    </n-text>
                                </n-checkbox>
                                <n-checkbox value="tuesday" label="星期二">
                                    <n-text class="ml-2 text-gray-400">
                                        每周二自动检查库存
                                    </n-text>
                                </n-checkbox>
                                <n-checkbox value="wednesday" label="星期三">
                                    <n-text class="ml-2 text-gray-400">
                                        每周三自动检查库存
                                    </n-text>
                                </n-checkbox>
                                <n-checkbox value="thursday" label="星期四">
                                    <n-text class="ml-2 text-gray-400">
                                        每周四自动检查库存
                                    </n-text>
                                </n-checkbox>
                                <n-checkbox value="friday" label="星期五">
                                    <n-text class="ml-2 text-gray-400">
                                        每周五自动检查库存
                                    </n-text>
                                </n-checkbox>
                                <n-checkbox value="saturday" label="星期六">
                                    <n-text class="ml-2 text-gray-400">
                                        每周六自动检查库存
                                    </n-text>
                                </n-checkbox>
                                <n-checkbox value="sunday" label="星期日"> <n-text class="ml-2 text-gray-400">
                                        每周日自动检查库存
                                    </n-text>
                                </n-checkbox>
                            </n-checkbox-group></n-space>
                        <n-space class="mt-3">
                            <label style="font-size: 16px;margin-right: 5px;">
                                时间：
                            </label>
                            <n-time-picker v-model:formatted-value="fixedTriggerTime" format="HH:mm" value-format="HH:mm"
                                placeholder="选择触发时间" class="w-40" />
                            <label style="font-size: 14px;color: #797979;margin-left: 2px;">
                                请设置每日固定时间自动检查库存，
                                例如设置为08:00，则每天的08:00会自动检查库存并执行补货操作。
                            </label>
                        </n-space>
                    </div>
                </n-space>
            </n-checkbox-group>
        </div>

        <div style="display: flex;justify-items: revert-layer;">
            <n-button type="primary" class="w-full" style="height: 40px; width: 100px;" @click="handleConfirm">
                确定
            </n-button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import {
    NFormItem,
    NRadioGroup,
    NRadio,
    NCheckboxGroup,
    NCheckbox,
    NTimePicker,
    NText,
    NSpace,
    useMessage
} from 'naive-ui'
import { Settings } from '@vicons/ionicons5'
import { fetchAutoApplyRule, setAutoApplyRule } from '@/service/api/system'
// 新增代码（假设使用Pinia）
import { useAuthStore } from '@/store';
const authStore = useAuthStore();
const userId = computed(() => authStore.userInfo?.userId);
const userName = computed(() => authStore.userInfo?.userName);



// 消息提示
const message = useMessage()

// 补货方式选择
const selectedMethod = ref<'fixed' | 'maxStock'>('fixed')
// 日期多选
const selectedDays = ref<string[]>([])

// 触发规则选择 - 默认不选中任何选项
const selectedTriggers = ref<string[]>([])
    const reorderPointTime = ref('08:00')  // 再订货点触发时间
    const fixedTriggerTime = ref('08:00')   // 固定时间触发时间

// 星期映射
const weekMapping = {
    'Monday': 'monday',
    'Tuesday': 'tuesday', 
    'Wednesday': 'wednesday',
    'Thursday': 'thursday',
    'Friday': 'friday',
    'Saturday': 'saturday',
    'Sunday': 'sunday'
}

/**
 * 加载自动申领规则数据
 */
async function loadAutoApplyRule() {
    try {
        // 注意：result 的实际类型是 RequestResult<CabinetManagement.AutoApplySetting | null>
        // 而不是直接的 CabinetManagement.AutoApplySettingResponse
        // RequestResult 是一个联合类型：SuccessResult<T> | FailedResult
        // 当请求成功时，result.data 包含实际的业务数据
        // 当请求失败时，result.error 包含错误信息
        const result = await fetchAutoApplyRule()
        if (result.data) {
            const data = result.data // 这里的 data 才是 CabinetManagement.AutoApplySetting 类型
            // 设置补货方式：1-定量补货，0-最大库存补货
            selectedMethod.value = data.triggerType === '1' ? 'fixed' : 'maxStock'
            
            // 设置触发规则
            const triggers: string[] = []
            // 处理再订货点触发规则
            // 当 isTriggerAtLowStock === '1' 时，勾选"再订货点触发"复选框
            if (data.isTriggerAtLowStock === '1') {
                triggers.push('reorderPoint')
                // 设置再订货点触发时间
                // 修复：确保时间格式为 HH:mm，如果API返回包含秒数的格式，需要截取前5位
                if (data.lowStockTime) {
                    // 如果时间格式是 HH:mm:ss，截取为 HH:mm
                    reorderPointTime.value = data.lowStockTime.length > 5 ? data.lowStockTime.substring(0, 5) : data.lowStockTime
                }
            }
            
            // 处理固定时间触发规则
            // 当 isTriggerByFixtime === '1' 时，勾选"固定时间触发"复选框
            if (data.isTriggerByFixtime === '1') {
                triggers.push('fixedTime')
                // 设置固定时间触发时间
                // 修复：确保时间格式为 HH:mm，如果API返回包含秒数的格式，需要截取前5位
                if (data.fixtime) {
                    // 如果时间格式是 HH:mm:ss，截取为 HH:mm
                    fixedTriggerTime.value = data.fixtime.length > 5 ? data.fixtime.substring(0, 5) : data.fixtime
                }
                // 设置固定时间触发的星期
                if (data.fixedWeek && data.fixedWeek.length > 0) {
                    selectedDays.value = data.fixedWeek.map((week: string) => weekMapping[week as keyof typeof weekMapping] || week.toLowerCase())
                }
            }
            selectedTriggers.value = triggers
        }
    } catch (error) {
        console.error('加载自动申领规则失败:', error)
        message.error('加载自动申领规则失败')
    }
}

// 组件挂载时加载数据
onMounted(() => {
    loadAutoApplyRule()
})

async function handleConfirm() {
    try {
        // 构造请求体数据
        const requestData: CabinetManagement.AutoApplySetting = {
            // 补货方式：1-定量补货，0-最大库存补货
            triggerType: selectedMethod.value === 'fixed' ? '1' : '0',
            // 再订货点触发：根据selectedTriggers是否包含'reorderPoint'来判断
            isTriggerAtLowStock: selectedTriggers.value.includes('reorderPoint') ? '1' : '0',
            // 再订货点触发时间
            lowStockTime: reorderPointTime.value,
            // 固定时间触发：根据selectedTriggers是否包含'fixedTime'来判断
            isTriggerByFixtime: selectedTriggers.value.includes('fixedTime') ? '1' : '0',
            // 固定时间触发时间
            fixtime: fixedTriggerTime.value,
            // 固定时间触发的星期：需要将中文星期转换为英文
            fixedWeek: selectedDays.value.map(day => {
                const reverseMapping: { [key: string]: string } = {
                    'monday': 'Monday',
                    'tuesday': 'Tuesday',
                    'wednesday': 'Wednesday',
                    'thursday': 'Thursday',
                    'friday': 'Friday',
                    'saturday': 'Saturday',
                    'sunday': 'Sunday'
                }
                return reverseMapping[day] || day
            }) as CabinetManagement.FixedWeek[],
            // 最后修改人信息
            lastModifiedBy: userId.value || '',
            lastModifiedName: userName.value || '',
            // 其他必需字段（如果API需要的话）
            id: '', // 新建时可能为空
        }

        // 调用API设置自动申领规则
        await setAutoApplyRule(requestData)
        
        message.success('自动申领补货设置保存成功！')
        
        console.log('自动申领补货设置已保存')
        console.log('补货方式:', selectedMethod.value)
        console.log('触发规则:', selectedTriggers.value)
        console.log('再订货点触发时间:', reorderPointTime.value)
        console.log('固定时间触发时间:', fixedTriggerTime.value)
        console.log('选择的日期:', selectedDays.value)
        console.log('请求数据:', requestData)
        
    } catch (error) {
        console.error('保存自动申领规则失败:', error)
        message.error('保存自动申领规则失败，请重试')
    }
}

</script>

<style scoped>
.auto-apply-setting {
    @apply bg-white rounded-lg shadow-sm;
}
</style>
