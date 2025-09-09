<template>
    <div class="system-setting p-4 h-full">
        <!-- 标题部分 -->
        <n-card>
            <div class="flex items-center">
                <n-icon class="mr-1" size="23">
                    <Settings />
                </n-icon>
                <h1 class="text-xl font-semibold" style="font-size: 24px !important;">系统设置</h1>
            </div>
        </n-card>
        <!-- 设置表单 -->
        <n-card>
            <n-form :model="formData" label-placement="left" label-width="230" :label-style="{ marginRight: '30px' }"
                label-align="left" class="px-16">
                <div class="space-y-1">
                    <!-- 按顺序排列的两列布局 -->
                    <!-- 第一行：系统名称 和 系统首页 -->
                    <div class="flex gap-8">
                        <n-form-item label="系统名称" class="flex-1">
                            <n-input ref="firstInputRef" v-model:value="formData.systemName" placeholder="请输入系统名称"
                                class="w-full" style="width: 180px" @focus="handleFirstInputFocus"
                                @blur="handleFirstInputBlur" />
                        </n-form-item>

                        <n-form-item label="系统首页" class="flex-1">
                            <n-radio-group v-model:value="formData.systemApplicationScene">
                                <n-radio value="highValueCabinet">显示功能模块</n-radio>
                                <n-radio value="lowValueCabinet">显示耗材照片</n-radio>
                                <n-radio value="consumableHouse">全功能显示</n-radio>
                            </n-radio-group>
                        </n-form-item>
                    </div>

                    <!-- 服务器地址配置 -->
                    <div class="flex gap-8">
                        <n-form-item label="后端服务器地址" class="flex-1">
                            <div class="flex items-center gap-2">
                                <n-input v-model:value="formData.serverAddress"
                                    placeholder="例如: http://192.168.1.100:5099"
                                    class="w-full" style="width: 300px"
                                    :status="serverAddressStatus"
                                    @blur="validateServerAddressInput" />
                                <n-button size="small" type="primary" @click="testServerConnection"
                                    :loading="testingConnection"
                                    :disabled="!formData.serverAddress">
                                    测试连接
                                </n-button>
                            </div>
                            <div class="hint-text mt-1">
                                留空则使用默认配置。格式：http://IP地址:端口号
                            </div>
                            <div v-if="serverAddressError" class="text-red-500 text-sm mt-1">
                                {{ serverAddressError }}
                            </div>
                        </n-form-item>
                    </div>

                    <!-- 第二行：系统其他登录方式（跨两列） -->
                    <div class="flex gap-8">
                        <n-form-item label="系统其他登录方式" class="flex-1">
                            <n-checkbox-group v-model:value="formData.systemLoginMethods">
                                <n-checkbox value="face">人脸识别</n-checkbox>
                                <n-checkbox value="vein">指静脉登录</n-checkbox>
                                <n-checkbox value="nfc">NFC登录</n-checkbox>
                                <n-checkbox value="finger">指纹登录</n-checkbox>
                            </n-checkbox-group>
                        </n-form-item>

                        <n-form-item label="取用归还页面" class="flex-1">
                             <n-select v-model:value="formData.takeReturnPage"
                                :options="takeReturnPageOptions" clearable style="width: 180px" />
                        </n-form-item>
                    </div>

                    <!-- 指静脉检测间隔配置 -->
                    <div class="flex gap-8">
                        <n-form-item label="指静脉检测间隔（毫秒）" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.veinDetectionInterval" :min="500" :max="10000"
                                    :step="100" class="w-full max-w-[180px]"
                                    :disabled="!formData.systemLoginMethods.includes('vein')" @update:value="(val) => {
                                        if (val === null || val < 500) {
                                            formData.veinDetectionInterval = 500;
                                        } else if (val > 10000) {
                                            formData.veinDetectionInterval = 10000;
                                        }
                                    }" />
                                <span class="hint-text ml-3">建议1000毫秒（仅在启用指静脉登录时生效）</span>
                            </div>
                        </n-form-item>


                    </div>

                    <!-- 第三行：无操作时退出登录等待时长 和 系统退出登录后显示页 -->
                    <div class="flex gap-8">
                        <n-form-item label="无操作时退出登录等待时长（秒）" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.noOperationExitLoginWaitTime" :min="0"
                                    :max="10800" :step="1" class="w-full max-w-[180px]" @update:value="(val) => {
                                        if (val === null || val < 0) {
                                            formData.noOperationExitLoginWaitTime = 0;
                                        } else if (val > 10800) {
                                            formData.noOperationExitLoginWaitTime = 10800;
                                        }
                                    }" />
                                <span class="hint-text ml-3">0表示不退出</span>
                            </div>
                        </n-form-item>

                        <n-form-item label="系统退出登录后显示页" class="flex-1">
                            <n-radio-group v-model:value="formData.systemExitLoginDisplayPage">
                                <n-radio value="loginpage">登录页</n-radio>
                                <n-radio value="homepage">首页</n-radio>
                            </n-radio-group>
                        </n-form-item>
                    </div>

                    <div class="flex gap-8">
                        <n-form-item label="首页开门按钮" class="flex-1">
                            <n-radio-group v-model:value="formData.homepageOpenButton">
                                <n-radio :value="true">启用</n-radio>
                                <n-radio :value="false">停用</n-radio>
                            </n-radio-group>
                        </n-form-item>

                        <n-form-item label="登录时默认开门" class="flex-1">
                            <n-radio-group v-model:value="formData.loginDefaultOpen">
                                <n-radio :value="true">启用</n-radio>
                                <n-radio :value="false">停用</n-radio>
                            </n-radio-group>
                        </n-form-item>
                    </div>

                    <div class="flex gap-8">
                        <n-form-item label="首页开关门模拟按钮" class="flex-1">
                            <n-radio-group v-model:value="formData.homepageSimulateDoorButton">
                                <n-radio :value="true">显示</n-radio>
                                <n-radio :value="false">隐藏</n-radio>
                            </n-radio-group>
                            <div class="hint-text mt-1">
                                控制首页右下角的模拟开关门按钮是否显示（设置保存在浏览器本地）
                            </div>
                        </n-form-item>

                        <div class="flex-1">
                            <!-- 占位，保持布局对齐 -->
                        </div>
                    </div>
                    <!-- 第四行：盘点方式 和 库存盘点轮次 -->
                    <div class="flex gap-8">
                        <n-form-item label="盘点方式" class="flex-1">
                            <!-- ultraHighFrequencyRFID-超高频RFID,highFrequencyRFID-高频RFID,scanner-扫码器 RFIDReader-RFID读码器 -->
                            <n-select v-model:value="formData.inventoryCountingMethod"
                                :options="inventoryCountingMethodOptions" clearable style="width: 180px" />
                        </n-form-item>

                        <n-form-item label="整库盘点模式" class="flex-1">
                            <n-radio-group v-model:value="formData.fullInventoryMode">
                                <!-- ultraHighFrequencyRFID-超高频RFID,highFrequencyRFID-高频RFID,scanner-扫码器 -->
                                <n-radio value="RFID">RFID盘点</n-radio>
                                <n-radio value="scanner">扫码盘点</n-radio>
                                <n-radio value="Reader">RFID读码器盘点</n-radio>
                            </n-radio-group>
                        </n-form-item>

                    </div>

                    <!-- 第五行：库存盘点时长 和 上报数据间隔 -->
                    <div class="flex gap-8">
                        <n-form-item label="库存盘点轮次" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.inventoryCountingCycle" :min="0" :max="10"
                                    :step="1" class="w-full max-w-[180px]" @update:value="(val) => {
                                        if (val !== null && val > 10) {
                                            formData.inventoryCountingCycle = 10;
                                        }
                                    }" />
                                <span class="hint-text ml-3">0表示不控制轮次</span>
                            </div>
                        </n-form-item>

                        <n-form-item label="库存盘点时长(秒)" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.inventoryCountingTime" :min="0" :max="100"
                                    :step="1" class="w-full max-w-[180px]" @update:value="(val) => {
                                        if (val !== null && val > 100) {
                                            formData.inventoryCountingTime = 100;
                                        }
                                    }" />
                                <span class="hint-text ml-3">0表示不控制时长</span>
                            </div>
                        </n-form-item>
                    </div>

                    <!-- 第六行：更新待上架单间隔 和 更新商品消耗记录间隔 -->
                    <div class="flex gap-8">
                        <n-form-item label="上报数据间隔（分钟）" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.reportCabinetDataInterval" :min="0" :max="10080"
                                    :step="1" class="w-full max-w-[180px]" @update:value="(val) => {
                                        if (val !== null && val > 10080) {
                                            formData.reportCabinetDataInterval = 10080;
                                        }
                                    }" />
                                <span class="hint-text ml-3">0表示不上报</span>
                            </div>
                        </n-form-item>

                        <n-form-item label="更新待上架单间隔（分钟）" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.pendingTime" :min="0" :max="10080" :step="1"
                                    class="w-full max-w-[180px]" @update:value="(val) => {
                                        if (val === null || val < 0) {
                                            formData.pendingTime = 0;
                                        } else if (val > 10080) {
                                            formData.pendingTime = 10080;
                                        }
                                    }" />
                                <span class="hint-text ml-3">0表示不更新</span>
                            </div>
                        </n-form-item>
                    </div>

                    <!-- 第七行：全量更新字典时间 和 更新字典间隔 -->
                    <div class="flex gap-8">
                        <n-form-item label="更新商品消耗记录间隔（分钟）" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.consumeRecord" :min="0" :max="10080" :step="1"
                                    class="w-full max-w-[180px]" @update:value="(val) => {
                                        if (val === null || val < 0) {
                                            formData.consumeRecord = 0;
                                        } else if (val > 10080) {
                                            formData.consumeRecord = 10080;
                                        }
                                    }" />
                                <span class="hint-text ml-3">0表示不更新</span>
                            </div>
                        </n-form-item>

                        <n-form-item label="全量更新字典时间" class="flex-1">
                            <n-time-picker v-model:formatted-value="formData.dictionaryTime" format="HH:mm"
                                value-format="HH:mm" class="w-[160px]" />
                        </n-form-item>

                    </div>

                    <!-- 第八行：更新耗材效期状态时间设置 和 spd接口使用类型 -->
                    <div class="flex gap-8">
                        <n-form-item label="更新字典间隔（分钟）" class="flex-1">
                            <div class="flex items-center">
                                <n-input-number v-model:value="formData.dictionaryInterval" :min="0" :max="10080"
                                    :step="1" class="w-full max-w-[180px]" @update:value="(val) => {
                                        if (val === null || val < 0) {
                                            formData.dictionaryInterval = 0;
                                        } else if (val > 10080) {
                                            formData.dictionaryInterval = 10080;
                                        }
                                    }" />
                                <span class="hint-text ml-3">0表示不更新</span>
                            </div>
                        </n-form-item>

                        <n-form-item label="更新耗材效期状态时间设置" class="flex-1">
                            <n-time-picker v-model:formatted-value="formData.expiryStatusTime" format="HH:mm"
                                value-format="HH:mm" class="w-[160px]" />
                        </n-form-item>

                    </div>

                    <!-- 最后一行：前一日取用签字确认 和 是否开启定时重启（固定在最底部） -->
                    <div class="flex gap-8">
                        <div class="flex-1">
                            <n-form-item label="spd接口使用类型" class="flex-1">
                                <n-radio-group v-model:value="formData.spdinterfaceType">
                                    <n-radio :value="0">诺浦系统</n-radio>
                                    <n-radio :value="1">第三方系统</n-radio>
                                </n-radio-group>
                            </n-form-item>


                        </div>

                        <div class="flex-1">

                            <n-form-item label="前一日取用签字确认">
                                <n-radio-group v-model:value="formData.previousDayTakeConfirm">
                                    <n-radio :value="true">启用</n-radio>
                                    <n-radio :value="false">停用</n-radio>
                                </n-radio-group>
                            </n-form-item>
                            <!-- 更新取用归还确认时间设置 - 条件显示 -->
                            <n-form-item v-if="formData.previousDayTakeConfirm" label="">
                                <div class="p-4 rounded border border-gray-300 dark:border-gray-600">
                                    <div class="text-sm mb-3">取用归还确认时间设置 - 每日按设定时间更新确认状态</div>
                                    <div class="flex items-center">
                                        <span class="mr-3">更新时间：</span>
                                        <n-time-picker v-model:formatted-value="formData.takeOrReturnConfirmTime"
                                            format="HH:mm" value-format="HH:mm" class="w-[160px]" />
                                    </div>
                                </div>
                            </n-form-item>

                        </div>

                    </div>

                    <div class="flex gap-8">
                        <div class="flex-1">
                            <n-form-item label="是否显示高频盘点无操作提示确认框" class="flex-1">
                                <n-radio-group v-model:value="formData.isShowHighFrequencyInventoryConfirm">
                                    <n-radio :value="true">显示</n-radio>
                                    <n-radio :value="false">隐藏</n-radio>
                                </n-radio-group>
                            </n-form-item>

                        </div>

                        <div class="flex-1">
                            <n-form-item label="是否开启定时重启">
                                <n-radio-group v-model:value="formData.isEnableScheduledRestart">
                                    <n-radio :value="true">是</n-radio>
                                    <n-radio :value="false">否</n-radio>
                                </n-radio-group>
                            </n-form-item>
                            <!-- 重启软件系统设置 - 条件显示 -->
                            <n-form-item v-if="formData.isEnableScheduledRestart" label="">
                                <div class="p-4 rounded border border-gray-300 dark:border-gray-600">
                                    <div class="text-sm mb-3">重启软件系统设置 - 每日按设定时间重启软件</div>
                                    <div class="flex items-center">
                                        <span class="mr-3">重启时间：</span>
                                        <n-time-picker v-model:formatted-value="formData.restartTime" format="HH:mm"
                                            value-format="HH:mm" class="w-[160px]" />
                                    </div>
                                </div>
                            </n-form-item>

                        </div>


                    </div>

                    <div class="flex gap-8" v-if="false">
                        <n-form-item label="摄像头方向" class="flex-1" >
                            <n-radio-group v-model:value="formData.cameraDirection">
                                <n-radio value="up">上</n-radio>
                                <n-radio value="down">下</n-radio>
                                <n-radio value="left">左</n-radio>
                                <n-radio value="right">右</n-radio>
                            </n-radio-group>
                        </n-form-item>
                    </div>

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
import { ref, onMounted, nextTick } from 'vue'
import { Settings } from '@vicons/ionicons5'
// 引入 API 方法
import { fetchSystemSettingList, updateSystemSettingList } from '@/service/api/system'
import { useMessage } from 'naive-ui'
// 引入系统状态管理
import { useSystemStore } from '@/store'
import { useVeinStore } from '@/store/modules/vein'
const message = useMessage()
const systemStore = useSystemStore() // 初始化系统状态管理

// 测试连接状态
const testingConnection = ref(false)

// 服务器地址验证状态
const serverAddressStatus = ref<'success' | 'warning' | 'error' | undefined>(undefined)
const serverAddressError = ref('')

// 盘点方式选项
const inventoryCountingMethodOptions = [
    { label: '超高频RFID盘点', value: 'ultraHighFrequencyRFID' },
    { label: '高频RFID盘点', value: 'highFrequencyRFID' },
    { label: '扫码枪', value: 'scanner' },
    { label: 'RFID读码器', value: 'RFIDReader' }
];

// 取还页选项
const takeReturnPageOptions = [
    { label: 'RFID取用归还', value: 'RFIDtakeReturn' },
    { label: '扫码取用归还', value: 'scantakeReturn' },
    { label: '手术模式取用归还', value: 'surgerytakeReturn' },
    { label: '读码器取用归还', value: 'ReadertakeReturn' },
]
const veinStore = useVeinStore() // 初始化指静脉状态管理

// 第一个输入框的引用
const firstInputRef = ref()
// 标记是否是首次自动聚焦
const isFirstAutoFocus = ref(true)
// 标记是否正在处理自动聚焦
const isHandlingAutoFocus = ref(false)
// 初始化 formData 时添加类型声明
const formData = ref({
    // 
    systemName: '', // 系统名称
    systemApplicationScene: '显示功能模块', // 系统首页：显示功能模块、显示耗材照片、耗材屋
    systemLoginMethods: [], // 系统其他登录方式：人脸识别、指静脉登录、NFC登录、指纹登录
    noOperationExitLoginWaitTime: 0, // 无操作时退出登录等待时长
    systemExitLoginDisplayPage: '登录页', // 系统退出登录后显示页：登录页、首页
    inventoryCountingMethod: 'ultraHighFrequencyRFID', // 盘点方式：ultraHighFrequencyRFID-超高频RFID,highFrequencyRFID-高频RFID,scanner-扫码器
    inventoryCountingCycle: 0, // 库存盘点轮次
    inventoryCountingTime: 0, // 库存盘点时长
    fullInventoryMode: '', // 整库盘点模式
    reportCabinetDataInterval: 0, // 上报数据间隔
    previousDayTakeConfirm: true, // 前一日取用签字确认
    //isEnableInStationMessage: false, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
    isEnableScheduledRestart: false, // 是否开启定时重启
    restartTime: '00:00' as string | null, // 重启时间
    dictionaryTime: '00:00' as string | null, // 设定更新字典时间
    dictionaryInterval: 0, // 设定更新字典时间间隔，单位：分钟
    expiryStatusTime: '00:00' as string | null, // 设定更新耗材效期状态的时间
    consumeRecord: 0, // 获取商品消耗记录的时间间隔，分钟
    pendingTime: 0, // 获取待上架单的时间间隔，单位：分钟
    takeOrReturnConfirmTime: '00:00' as string | null, // 设定更新取用归还确认时间
    spdinterfaceType: 0,// 设定更新取用归还确认时间
    isShowHighFrequencyInventoryConfirm: false, // 是否显示高频盘点无操作提示确认框
    homepageOpenButton: false, // 首页开门按钮
    loginDefaultOpen: false, // 登录时默认开门
    veinDetectionInterval: 1000, // 指静脉检测轮询间隔（毫秒）
    takeReturnPage: 'surgerytakeReturn', // 取用归还页面
    cameraDirection: 'up', // 摄像头方向
    serverAddress: '', // 后端服务器地址
    homepageSimulateDoorButton: false, // 首页开关门模拟按钮（保存在localStorage）
});

// 处理第一个输入框聚焦事件 - 防止安卓系统自动弹出软键盘
const handleFirstInputFocus = () => {
    // 如果是首次自动聚焦，则阻止软键盘弹出
    if (isFirstAutoFocus.value && !isHandlingAutoFocus.value) {
        isHandlingAutoFocus.value = true
        // 立即失去焦点，防止软键盘弹出
        nextTick(() => {
            if (firstInputRef.value && firstInputRef.value.blur) {
                firstInputRef.value.blur()
            }
            isFirstAutoFocus.value = false
            isHandlingAutoFocus.value = false
        })
    }
}

// 处理第一个输入框失去焦点事件
const handleFirstInputBlur = () => {
    // 重置处理状态
    if (isHandlingAutoFocus.value) {
        isHandlingAutoFocus.value = false
    }
}

// 在页面加载时调用 fetchSystemSettingList 方法
onMounted(async () => {
    try {
        const response = await fetchSystemSettingList();
        console.log("获取系统设置列表成功:", response);
        if (response.data) {
            // 更新表单数据，保持向后兼容
            formData.value = {
                systemName: response.data!.systemName || '', // 新增字段
                systemApplicationScene: response.data!.systemApplicationScene || '显示功能模块', // 新增字段
                systemLoginMethods: response.data!.systemLoginMethods || [], // 新增字段
                noOperationExitLoginWaitTime: response.data!.noOperationExitLoginWaitTime,
                systemExitLoginDisplayPage: response.data!.systemExitLoginDisplayPage || '登录页', // 新增字段
                inventoryCountingMethod: response.data!.inventoryCountingMethod || 'RFID', // 新增字段
                fullInventoryMode: response.data!.fullInventoryMode || '', // 新增字段
                inventoryCountingCycle: response.data!.inventoryCountingCycle,
                inventoryCountingTime: response.data!.inventoryCountingTime,
                reportCabinetDataInterval: response.data!.reportCabinetDataInterval,
                previousDayTakeConfirm: response.data!.previousDayTakeConfirm, // 修改为布尔类型
                //isEnableInStationMessage: response.data!.isEnableInStationMessage, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
                isEnableScheduledRestart: Boolean(response.data!.isEnableScheduledRestart),
                restartTime: response.data!.restartTime?.substring(0, 5) || null, // 截取前5位HH:mm格式
                dictionaryTime: response.data!.dictionaryTime?.substring(0, 5) || null, // 设定更新字典时间
                dictionaryInterval: response.data!.dictionaryInterval, // 设定更新字典时间间隔，单位：分钟
                expiryStatusTime: response.data!.expiryStatusTime?.substring(0, 5) || null, // 设定更新耗材效期状态的时间
                consumeRecord: response.data!.consumeRecord || 0, // 获取商品消耗记录的时间间隔，分钟
                pendingTime: response.data!.pendingTime || 0, // 获取待上架单的时间间隔，单位：分钟
                takeOrReturnConfirmTime: response.data!.takeOrReturnConfirmTime?.substring(0, 5) || null,
                spdinterfaceType: response.data!.spdinterfaceType || 0,// 设定更新取用归还确认时间
                isShowHighFrequencyInventoryConfirm: response.data!.isShowHighFrequencyInventoryConfirm,// 是否显示高频盘点无操作提示确认框
                homepageOpenButton: response.data!.homepageOpenButton, // 首页开门按钮
                loginDefaultOpen: response.data!.loginDefaultOpen, // 登录时默认开门
                veinDetectionInterval: response.data!.veinDetectionInterval ?? 1000, // 指静脉检测轮询间隔（毫秒）
                takeReturnPage: response.data!.takeReturnPage || 'surgerytakeReturn', // 取用归还页面
                cameraDirection: response.data!.cameraDirection || 'up', // 摄像头方向
                // 优先使用localStorage中的服务器地址，如果没有则使用后端返回的
                serverAddress: localStorage.getItem('serverAddress') || response.data!.serverAddress || '',
                // 从localStorage读取模拟按钮显示状态
                homepageSimulateDoorButton: JSON.parse(localStorage.getItem('homepageSimulateDoorButton') || 'false'),
            };
        }
    } catch (error) {
        console.log('获取系统设置列表失败:', error);
        // 即使后端请求失败，也要从localStorage读取本地设置
        formData.value.homepageSimulateDoorButton = JSON.parse(localStorage.getItem('homepageSimulateDoorButton') || 'false');
        formData.value.serverAddress = localStorage.getItem('serverAddress') || '';
    }
});

const handleSave = async () => {
    try {
        // 先保存本地设置到localStorage
        localStorage.setItem('homepageSimulateDoorButton', JSON.stringify(formData.value.homepageSimulateDoorButton));
        localStorage.setItem('serverAddress', formData.value.serverAddress || '');
        console.log('本地设置已保存到localStorage:', {
            homepageSimulateDoorButton: formData.value.homepageSimulateDoorButton,
            serverAddress: formData.value.serverAddress
        });

        // 从请求数据中排除localStorage字段，只发送后端需要的字段
        const { homepageSimulateDoorButton, ...backendData } = formData.value;
        const requestData = {
            systemName: backendData.systemName, // 新增字段
            systemApplicationScene: backendData.systemApplicationScene, // 新增字段
            systemLoginMethods: backendData.systemLoginMethods, // 新增字段
            noOperationExitLoginWaitTime: backendData.noOperationExitLoginWaitTime,
            systemExitLoginDisplayPage: backendData.systemExitLoginDisplayPage, // 新增字段
            inventoryCountingMethod: backendData.inventoryCountingMethod, // 新增字段
            inventoryCountingCycle: backendData.inventoryCountingCycle,
            fullInventoryMode: backendData.fullInventoryMode, // 新增字段
            inventoryCountingTime: backendData.inventoryCountingTime,
            reportCabinetDataInterval: backendData.reportCabinetDataInterval,
            previousDayTakeConfirm: backendData.previousDayTakeConfirm, // 修改为布尔类型
            //isEnableInStationMessage: backendData.isEnableInStationMessage, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
            isEnableScheduledRestart: backendData.isEnableScheduledRestart,
            restartTime: backendData.restartTime ? backendData.restartTime : null, // 补全秒数，处理空值情况
            dictionaryTime: backendData.dictionaryTime, // 设定更新字典时间
            expiryStatusTime: backendData.expiryStatusTime ? backendData.expiryStatusTime : null, // 设定更新耗材效期状态的时间
            consumeRecord: backendData.consumeRecord, // 获取商品消耗记录的时间间隔，分钟
            pendingTime: backendData.pendingTime, // 获取待上架单的时间间隔，单位：分钟
            takeOrReturnConfirmTime: backendData.takeOrReturnConfirmTime ? backendData.takeOrReturnConfirmTime : null, // 设定更新取用归还确认时间
            spdinterfaceType: backendData.spdinterfaceType, // 对接接口
            isShowHighFrequencyInventoryConfirm: backendData.isShowHighFrequencyInventoryConfirm, // 是否显示高频盘点无操作提示确认框
            homepageOpenButton: backendData.homepageOpenButton, // 首页开门按钮
            loginDefaultOpen: backendData.loginDefaultOpen, // 登录时默认开门
            veinDetectionInterval: backendData.veinDetectionInterval, // 指静脉检测轮询间隔（毫秒）
            takeReturnPage: backendData.takeReturnPage, // 取用归还页面
            cameraDirection: backendData.cameraDirection, // 摄像头方向
            serverAddress: backendData.serverAddress, // 后端服务器地址
        };
        const { data, error } = await updateSystemSettingList(requestData as any); // 临时使用类型断言解决类型不匹配问题
        if (error) {
            message.error("修改系统设置失败,错误信息:" + data)
            return
        }
        message.success("修改系统设置成功")

        // 保存成功后，更新全局系统设置
        await systemStore.initSystemSettings()

        // 如果服务器地址有变化，立即更新请求配置
        if (formData.value.serverAddress) {
            const { updateRequestBaseURL } = await import('@/service/request');
            updateRequestBaseURL(formData.value.serverAddress);
        }

        // 实时更新指静脉检测配置
        veinStore.updateDetectionConfig(formData.value.veinDetectionInterval)

        // 实时更新登录方式配置
        veinStore.updateLoginMethodsConfig(formData.value.systemLoginMethods)

    } catch (error) {
        console.error('更新系统设置失败:', error);
    }
};

/**
 * 验证服务器地址输入
 */
const validateServerAddressInput = () => {
    const address = formData.value.serverAddress;

    if (!address || !address.trim()) {
        serverAddressStatus.value = undefined;
        serverAddressError.value = '';
        return;
    }

    const validation = validateServerAddress(address);
    if (validation.valid) {
        serverAddressStatus.value = 'success';
        serverAddressError.value = '';
    } else {
        serverAddressStatus.value = 'error';
        serverAddressError.value = validation.message || '';
    }
};

/**
 * 验证服务器地址格式
 */
const validateServerAddress = (address: string): { valid: boolean; message?: string } => {
    if (!address || !address.trim()) {
        return { valid: false, message: '服务器地址不能为空' };
    }

    // URL格式验证
    const urlPattern = /^https?:\/\/[^\s/$.?#].[^\s]*$/;
    if (!urlPattern.test(address)) {
        return { valid: false, message: '服务器地址格式不正确，请使用 http:// 或 https:// 开头' };
    }

    // 检查是否包含端口号
    const hasPort = /:\d+/.test(address);
    if (!hasPort) {
        return { valid: false, message: '建议包含端口号，例如: http://192.168.1.100:5099' };
    }

    return { valid: true };
};

// 测试服务器连接
const testServerConnection = async () => {
    if (!formData.value.serverAddress) {
        message.warning('请先输入服务器地址');
        return;
    }

    // 验证地址格式
    const validation = validateServerAddress(formData.value.serverAddress);
    if (!validation.valid) {
        message.error(validation.message || '服务器地址格式不正确');
        return;
    }

    testingConnection.value = true;
    try {
        // 尝试访问多个可能的健康检查接口
        const baseUrl = formData.value.serverAddress.endsWith('/')
            ? formData.value.serverAddress.slice(0, -1)
            : formData.value.serverAddress;

        const testUrls = [
            `${baseUrl}/api/health`,
            `${baseUrl}/api/system/getSystemSettingList`,
            `${baseUrl}/`,
        ];

        let success = false;
        let lastError = null;

        for (const testUrl of testUrls) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时

                const response = await fetch(testUrl, {
                    method: 'GET',
                    signal: controller.signal,
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });

                clearTimeout(timeoutId);

                if (response.ok || response.status === 401 || response.status === 403) {
                    // 200 OK, 401 Unauthorized, 403 Forbidden 都表示服务器可访问
                    success = true;
                    break;
                }
            } catch (error) {
                lastError = error;
                continue;
            }
        }

        if (success) {
            message.success('服务器连接测试成功！服务器可正常访问');
        } else {
            console.error('服务器连接测试失败:', lastError);
            message.error('服务器连接测试失败，请检查地址是否正确或服务器是否可访问');
        }
    } catch (error) {
        console.error('服务器连接测试失败:', error);
        message.error('服务器连接测试失败，请检查地址是否正确或服务器是否可访问');
    } finally {
        testingConnection.value = false;
    }
};


</script>

<style scoped>
/* 系统设置页面容器样式 - 支持深色模式 */
.system-setting {
    @apply min-h-screen;
    /* 浅色模式背景 */
    background-color: #f9fafb;
    /* 深色模式下的边框 */
    border: 1px solid var(--n-border-color);
}

/* 深色模式下的背景色 */
.dark .system-setting {
    background-color: var(--n-color);
}

/* 表单项间距 */
.n-form-item {
    @apply mb-6;
}

/* 提示文本样式 - 支持深色模式 */
.hint-text {
    /* 浅色模式提示文本颜色 */
    color: #6b7280;
}

/* 深色模式下的提示文本 */
.dark .hint-text {
    color: var(--n-text-color-disabled);
}
</style>