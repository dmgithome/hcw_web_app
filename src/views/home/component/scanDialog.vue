<template>
    <n-drawer :show="visible" @update:show="val => {
        $emit('update:visible', val);
        // 抽屉状态变化时处理事件监听

    }" placement="bottom" :mask="true" style="height: 100vh;width: 100%;opacity: 1; ">
        <n-drawer-content>
            <template #header>
               <div style="display: flex;align-items: center;">
                <img src="/highvalue/returnhome.png"
                style="width: 58px; height: 58px; margin-right: 24px; margin-top: 0px; cursor: pointer"
                @click="$emit('update:visible', false)"/>
                <h2> {{ activeStep === 'take' ? '取用' : '归还' }} 页面</h2>
               </div>
            </template>

            <div class="flex h-full">
                <!-- 左侧步骤 -->
                <div class="w-200px pr-4">
                    <n-steps vertical :current="currentStep">
                        <n-step v-for="step in currentSteps" :key="step.title" :title="step.title"
                            :description="step.description" />
                    </n-steps>
                </div>

                <!-- 右侧内容 -->
                <div class="flex-1 flex flex-col pl-4">

                    <div class="flex gap-2 mb-4">
                        <n-input id="scanInput" ref="inputRef" v-model:value="searchKeyword" placeholder="输入耗材名称或RFID查询"
                            clearable @keyup.enter="handleSearch" @focus="handleInputFocus" @blur="handleInputBlur"
                            @keyup.enter.prevent="handleSearch" />
                        <n-button type="primary" @click="handleSearch">查询</n-button>
                    </div>

                    <!-- 表格区域 -->
                    <div style="display: flex;flex-direction: column; justify-content: space-between;height: 80vh;">
                        <n-data-table :columns="columns" :data="tableData" class="flex-1 overflow-auto"
                            :style="{ maxHeight: 'calc(100vh - 18rem)' }"   flex-height />
                     <div style="display: flex;justify-content: center;margin-top: 10px;">
                        <n-button style="width: 20rem;" type="success" class="ml-2" @click="handleSubmit"
                        :disabled="tableData.length <= 0">确认提交</n-button>
                     </div>
                    </div>
                    <!-- 底部按钮 -->
                    <div class="mt-4 flex justify-between">
                        <div>
                            <n-button type="primary" :disabled="activeStep === 'take' ? true : false"
                                @click="handleTake" @keydown.enter.prevent>取用</n-button>
                            <n-button :disabled="activeStep === 'return' ? true : false" type="info" class="ml-2"
                                @click="handleReturn" @keydown.enter.prevent>归还</n-button>
                        </div>
                    </div>
                </div>
            </div>
        </n-drawer-content>
    </n-drawer>
</template>

<script setup lang="ts">
// 这里复用inventoryDialog.vue的表格配置和数据逻辑
import { computed, h, nextTick, ref, watch } from 'vue';
import { useDeviceStore, useInventoryStore, useAuthStore, useSystemStore } from '~/src/store';
import { NButton, useMessage } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { createTakeAndReturnLogApi, getConsumeOrReturnConsumablesByBarcodeApi } from '~/src/service';
import dayjs from 'dayjs';
import { debounce } from 'lodash'; // 新增lodash防抖函数


// 新增InventoryItem接口
interface InventoryItem {
    id: number
    cabinetName: string | undefined
    cabinetID: number
    userID: number
    userName: string
    rfid: string,
    batch: string,
    expiryDate: string,
    productionDate: string,
    code: string,
    name: string,
    spec: string,
    manufacturer: string,
    brand: string,
    type: 'take' | 'return' | 'error'
}

const inventoryStore = useInventoryStore();
const deviceStore = useDeviceStore();
const searchKeyword = ref('');
const authStore = useAuthStore()
const systemStore = useSystemStore()
const scanBuffer = ref('');  // 扫码缓冲区
const isInputFocused = ref(false);

// 获取当前设备MAC地址（根据实际情况调整获取方式）
// 当前步骤计算属性
const currentStep = computed(() => {
    return inventoryStore.scanProgress || 0;
});

const activeStep = ref('take');
const inputRef = ref<HTMLInputElement>();
// 复用inventoryDialog的列配置
const columns = ref<DataTableColumns<InventoryItem>>([
    {
        title: '序号',
        key: 'index',
        render: (_, index) => index + 1
    },
    {
        title: '操作货柜',
        key: 'cabinetName',
    },
    { title: '唯一码', key: 'rfid' },
    { title: '耗材名称', key: 'name' },
    { title: '耗材子编码', key: 'code' },
    { title: '规格型号', key: 'spec' },
    { title: '品牌', key: 'brand' },
    { title: '批号', key: 'batch' },
    {
        title: '类型',
        key: 'type',
        render: (row) => row.type === 'take' ? '取用' : '归还'
    },
    {
        title: '操作',
        key: 'actions',
        render: (row) => h(NButton, {
            type: 'error',
            size: 'small',
            onClick: () => {
                tableData.value = tableData.value.filter(item => item.id !== row.id)
            }
        }, { default: () => '移除' })
    }
]);
const tableData = ref<InventoryItem[]>([]); // 复用inventoryDialog的数据源

const currentSteps = computed(() => {
    return activeStep.value === 'take' ?
        [
            { title: '开门', description: '打开柜门取货' },
            { title: '取货', description: '取出耗材' },
            { title: '扫码', description: '扫描耗材二维码' },
            { title: '关门', description: '完成操作关闭柜门' }
        ] :
        [
            { title: '开门', description: '打开柜门准备归还' },
            { title: '扫码', description: '扫描待归还耗材' },
            { title: '归还', description: '确认归还' },
            { title: '关门', description: '确认归还关闭柜门' }
        ];
});


// 修改handleTake和handleReturn方法
const handleTake = () => {
    activeStep.value = 'take';
    tableData.value = [];
    searchKeyword.value = '';
    inputRef.value?.blur();
    return
};

const handleReturn = () => {
    activeStep.value = 'return';
    tableData.value = [];
    searchKeyword.value = '';
    // nextTick(() => {
    //     inputRef.value?.focus(); // 操作完成后重新聚焦输入框
    // });
    inputRef.value?.blur();
    return
};

const isManualInput = ref(false);

// 在点击事件处理中增加标记
const inputElement = document.getElementById('scanInput');
if (inputElement) {
    inputElement.addEventListener('click', (e) => {
        isManualInput.value = true;
        (e.target as HTMLInputElement).readOnly = false;
    });
}

const debouncedHandleSearch = debounce(async () => {
    if (activeStep.value === 'take') {
        inventoryStore.updateScanProgress(3);
    } else {
        inventoryStore.updateScanProgress(2);
    }
    isManualInput.value = false;
    if (!searchKeyword.value.trim()) return;

    try {
        // 先判断tableData中是否已经存在该rfid，如果存在则不再重复添加
        const existingItem = tableData.value.find(item => item.rfid === searchKeyword.value);
        if (existingItem) {
            window.$message?.warning('该耗材已存在，无需重复添加');
            searchKeyword.value = '';
            return;
        }

        const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({ dataList: [searchKeyword.value] });

        // 根据当前操作类型处理数据
        if (activeStep.value === 'take' && data) {
            // 取用模式：合并takeList到表格，弹窗提示returnList和notInStockData
            // 修改取用模式的数据处理
            if (data.takeList) {
                tableData.value.unshift(...data.takeList
                    .map(item => ({
                        ...item,
                        type: 'take' as const,
                        userID: Number(authStore.userInfo?.userId),
                        userName: authStore.userInfo?.userName
                    }))
                    .filter(newItem =>
                        !tableData.value.some(existing => existing.rfid === newItem.rfid)
                    ));
            }
            if (data.returnList.length > 0) {
                window.$message?.error(
                    '异常提醒：\n' +
                    `${data.returnList.map(item =>
                        `${item.name} (${item.rfid}) 耗材已被取用无法再次出库`
                    ).join('\n')}`
                );
            } else if (data.notInStockData.length > 0) {
                window.$message?.error(
                    '异常提醒：\n' +
                    `${data.notInStockData.length > 0 ?
                        '\n' + data.notInStockData.map(d =>
                            `${d} 耗材未入库，请先上架入库`
                        ).join('\n') : ''}`
                );
            }
        } else if (activeStep.value === 'return' && data) {
            // 归还模式：显示returnList，弹窗提示notInStockData
            if (data && data.returnList) {
                tableData.value.unshift(...data.returnList.map(item => ({
                    ...item,
                    type: 'return' as const,
                    userID: Number(authStore.userInfo?.userId),
                    userName: authStore.userInfo?.userName
                })).filter(newItem =>
                    !tableData.value.some(existing => existing.rfid === newItem.rfid)
                ))
            }

            if (data && data.notInStockData.length > 0) {
                window.$message?.error(
                    '异常提醒：\n' +
                    data.notInStockData.map(d => `${d}`).join('\n') + '耗材未入库，请先上架入库\n'
                );
            }
            else if (data && data.takeList.length > 0) {
                window.$message?.error(
                    '异常提醒：\n' +
                    data.takeList.map(d => `${d.name} (${d.rfid})`).join('\n') + '耗材未被取用，暂时无法进行归还操作\n'
                );
            }
        }

        searchKeyword.value = '';
    } catch (error) {
        console.error('搜索失败:', error);
        window.$message?.error('查询失败，请检查网络连接');
    }
}, 500);

// 在扫码处理中重置标记
const handleSearch = async () => {
    debouncedHandleSearch();
};


const handleInputBlur = () => {
    isInputFocused.value = false;
    // 仅在扫码枪模式时设置只读
    if (inputRef.value && !isManualInput.value) {
        inputRef.value.readOnly = true;
    }
};

const handleDrawerOpen = () => {
    window.addEventListener('keydown', handleGlobalKeydown);
    // 根据手动输入标记设置初始状态
    nextTick(() => {
        if (inputRef.value) {
            inputRef.value.blur();
        }
    })
};
function handleDrawerClose() {
    // 当抽屉关闭时，设置输入框为不可编辑状态
    // 清空数据
    tableData.value = [];
    searchKeyword.value = '';
    activeStep.value = 'take';
    inventoryStore.updateScanProgress(1);
    // 移除全局键盘事件监听
    window.removeEventListener('keydown', handleGlobalKeydown);

    // 移除软件盘
    if (inputRef.value) {
        inputRef.value.readOnly = true; // 初始设置为只读
    }
}

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
    if (!isInputFocused.value) {
        // 仅在非聚焦状态处理扫码枪输入
        if (e.key === 'Enter') {
            if (scanBuffer.value.length > 0) {
                searchKeyword.value = scanBuffer.value;
                handleSearch();
                scanBuffer.value = '';
            }
        } else if (e.key.length === 1) {
            scanBuffer.value += e.key;
        }
    }
};

const handleInputFocus = () => {
    isInputFocused.value = true;
    // 激活软件盘（移除只读属性）
    if (inputRef.value) {
        inputRef.value.readOnly = false;
        inputRef.value.focus({ preventScroll: true }); // 防止页面滚动
    }
};
const handleSubmit = async () => {
    try {
        const takeList = tableData.value
            .filter(item => item.type === 'take')
            .map(({ id, rfid, batch, expiryDate, productionDate, code, name, spec, manufacturer, brand }) => ({
                id,
                rfid,
                batch,
                expiryDate,
                productionDate,
                code,
                name,
                spec,
                manufacturer,
                brand
            }));

        const returnList = tableData.value
            .filter(item => item.type === 'return')
            .map(({ id, rfid, batch, expiryDate, productionDate, code, name, spec, manufacturer, brand }) => ({
                id,
                rfid,
                batch,
                expiryDate,
                productionDate,
                code,
                name,
                spec,
                manufacturer,
                brand
            }));

        // 获取当前用户信息
        const userID = Number(authStore.userInfo?.userId);

        // 获取当前设备信息（根据实际场景调整）
        const mainCabinet = deviceStore.getMainCabinet;

        // 调用API
        const { data } = await createTakeAndReturnLogApi({
            cabinetID: mainCabinet.id!,
            userID,
            openDoorTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
            closeDoorTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
            takeList,
            returnList,
        });

        window.$message?.success('提交成功');
        tableData.value = []; // 清空表格数据
        removeEventListener('keydown', handleGlobalKeydown); // 移除全局键盘事件监听
        // 关闭抽屉
        inventoryStore.setShowScanDialog(false);


    } catch (error) {
        window.$message?.error('提交失败');
        console.error('提交错误:', error);
    }
};



defineProps<{
    visible: boolean;
}>();

defineEmits(['update:visible']);


watch(() => inventoryStore.showScanDialog, (newVal) => {
    if (newVal) {
        handleDrawerOpen();
    } else {
        handleDrawerClose();
    }
}, { immediate: true });
</script>