<template>
  <n-modal
    :show="visible"
    preset="card"
    closable
    style="width: 80%; height: 45rem; margin: 0 auto"
    @update:show="handleCancel"
    @keydown.enter.prevent
  >
    <template #header>
      <div class="flex justify-between items-center w-full">
        <div class="flex items-center">
          <n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
          <h2 class="text-xl font-bold">有单退库详情</h2>
        </div>
      </div>
    </template>
    <n-card>
      <div class="grid grid-cols-2 gap-4 mb-4">
        <div>
          <strong>退库人:</strong>
          {{ userName || rowData.user?.name || '' }}
        </div>
        <div>
          <strong>退库单号:</strong>
          {{ rowData.orderNo || '' }}
        </div>
      </div>
      <div class="grid grid-cols-1 gap-4 mt-4 mb-4">
        <div>
          <strong>退库时间:</strong>
          {{ rowData.time || '' }}
        </div>
      </div>

      <!-- 扫码模式下的扫码输入框 -->
      <div v-if="isScannerMode" class="mb-4">
        <div class="flex items-center gap-4">
          <span class="mr-2">扫码输入:</span>
          <!-- 使用普通输入框，支持全局扫码监听和软键盘禁用 -->
          <n-input
            ref="scannerInputRef"
            v-model:value.trim="scannerInput"
            placeholder="请输入院内码"
            clearable
            :allow-input="(value: string) => /^\d*$/.test(value)"
            style="width: 300px"
            @keyup.enter="handleScannerInput"
            @focus="handleInputFocus"
            @blur="handleInputBlur"
          />
          <n-button type="primary" :disabled="!scannerInput" @click="handleScannerInput">添加</n-button>
        </div>
        <div class="text-sm text-gray-500 mt-1">提示：扫描条码后按回车键或点击添加按钮，只能扫描当前退库单中的耗材</div>
      </div>

      <n-data-table :columns="columns" :data="formData.items" :max-height="415" class="fixed-header-table">
        <template #empty>
          <div class="py-10 text-center text-gray-400">
            暂无可提交项，请先扫码或通过 RFID 读码添加
          </div>
        </template>
      </n-data-table>

      <!-- 添加取消和确认退库按钮到表格右下角 -->
      <div class="flex justify-end mt-4 space-x-3">
        <n-button @click="(e: MouseEvent) => handleCancel()">取消</n-button>
        <n-button type="primary" @click="handleConfirmReturn">确认退库</n-button>
      </div>

      <!-- 添加提示文字到按钮下方 -->
      <div class="flex justify-end mt-2">
        <div class="text-sm text-gray-500">点击【确认退库】按钮，确认退库信息无误后提交。</div>
      </div>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
// 导入所需的组件和API
import { ref, watch, toRefs, h, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { useMessage, NButton } from 'naive-ui'; // 导入消息组件和按钮组件
import { ShoppingOutlined } from '@vicons/antd';
import { useAuthStore, useDeviceStore, useSystemStore } from '@/store'; // 导入store
import type { ManagementOutbound } from '@/typings/stock'; // 导入类型定义
import { createTableHeader } from '@/composables/table-header';
import { submitHasOrderReturnApi, getConsumeOrReturnConsumablesByBarcodeApi, queryStock } from '~/src/service'; // 导入API函数

// 初始化消息组件
const message = useMessage();

// 初始化store
const authStore = useAuthStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();

// 获取用户信息
const userId = computed(() => authStore.userInfo?.userId);
const userName = computed(() => authStore.userInfo?.userName);

// 扫码模式相关变量
/**
 * 扫码模式功能变量
 * isScannerMode: 是否为扫码模式（根据系统设置中的inventoryCountingMethod判断）
 * scannerInput: 扫码输入框的值
 * scannerInputRef: 扫码输入框的引用，用于自动聚焦和软键盘控制
 * scanBuffer: 扫码缓冲区，用于全局键盘监听
 * isInputFocused: 输入框是否聚焦状态
 * scannedBarcodes: 已扫描的条码列表，用于防重复扫描
 */
const isScannerMode = ref(false);
const scannerInput = ref('');
const scannerInputRef = ref<HTMLInputElement>();
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const scannedBarcodes = ref<string[]>([]);

// 定义表单数据类型
interface FormData {
  items: Array<{
    id?: number;
    code: string;
    name: string;
    spec: string;
    manufacturer: string;
    brand: string;
    unit: string;
    rfid: string;
    batch: string;
    number: number;
    cabinetID?: number;
    cabinet?: {
      name: string;
    };
  }>;
}

// 定义props接口
const props = defineProps<{
  visible: boolean;
  rowData: Record<string, any>;
  warehouseName?: string; // 仓库名称
  formData?: any; // 表单数据
  // 新增：接收父组件处理好的MQTT数据
  mqttData?: Array<{
    rfid: string;
    id: number;
    number: number;
    name: string;
    code: string;
    spec: string;
    batch: string;
    manufacturer: string;
    unit: string;
    brand: string;
    cabinetID: number;
    cabinet: { name: string };
  }>;
}>();

// 解构props以便在模板中使用
const { visible, rowData } = toRefs(props);

// 定义emit事件
// 注意：每个事件都需要明确声明其参数类型
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: FormData): void;
  (e: 'cancel'): void;
  // 修复：为 confirm 事件添加参数类型，接收退库单数据
  (e: 'confirm', data: ManagementOutbound.HasOrderReturnParams): void;
  (e: 'refresh'): void; // 新增刷新事件
}>();

// 初始化表格数据
const formData = ref<FormData>({
  items: []
});

// 检查是否为扫码模式
/**
 * 检查当前是否为扫码模式
 * 根据系统设置中的inventoryCountingMethod字段判断
 * 'scanner': 扫码模式 - 显示扫码输入框，调用扫码API，自动添加新扫描的耗材
 * 'RFID': RFID模式 - 隐藏扫码输入框，使用MQTT监听，通过父组件传递数据
 */
const checkScannerMode = () => {
  isScannerMode.value = systemStore.systemSettings?.inventoryCountingMethod === 'scanner';
  console.log(
    '有单退库 - 当前盘点方式:',
    systemStore.systemSettings?.inventoryCountingMethod,
    '扫码模式:',
    isScannerMode.value
  );
};

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (!isInputFocused.value) {
    // 仅在非聚焦状态处理扫码枪输入
    if (e.key === 'Enter') {
      if (scanBuffer.value.length > 0) {
        scannerInput.value = scanBuffer.value;
        handleScannerInput();
        scanBuffer.value = '';
      }
    } else if (e.key.length === 1) {
      scanBuffer.value += e.key;
    }
  }
};

// 输入框聚焦处理
const handleInputFocus = () => {
  isInputFocused.value = true;
  // 激活软件盘（移除只读属性）
  if (scannerInputRef.value) {
    scannerInputRef.value.readOnly = false;
    scannerInputRef.value.focus({ preventScroll: true }); // 防止页面滚动
  }
};

// 输入框失焦处理
const handleInputBlur = () => {
  isInputFocused.value = false;
  // 设置只读属性阻止软件盘弹出
  if (scannerInputRef.value) {
    scannerInputRef.value.readOnly = true;
    // 触发虚拟键盘隐藏
    scannerInputRef.value.blur();
  }
};

// 初始化输入框为只读状态（禁用软键盘）
const initInputReadonly = () => {
  if (scannerInputRef.value) {
    scannerInputRef.value.readOnly = true;
  }
};

// 处理扫码输入
/**
 * 处理扫码输入的核心函数
 * 1. 验证输入是否为空
 * 2. 检查是否重复扫描
 * 3. 调用getConsumeOrReturnConsumablesByBarcodeApi API
 * 4. 处理返回数据：takeList(正常数据)、errorData(异常数据)、notInStockData(未入库数据)
 * 5. 更新表格数据并提供用户反馈
 * 6. 验证扫描的耗材是否在退库单中
 */
const handleScannerInput = async (consumablePackage?: Array<string>) => {
  if (!scannerInput.value) {
    message.error('请输入院内码或条形码');
    return;
  }

  // 新增自动清空逻辑
  const currentBarcode = scannerInput.value;
  scannerInput.value = ''; // 清空输入框以便下次扫码

  // 检查是否已经扫描过
  if (scannedBarcodes.value.includes(currentBarcode)) {
    message.warning('该条码已经扫描过了');
    return;
  }

  try {
    // 调用扫码API
    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
      dataList: [currentBarcode]
    });

    if (data) {
      // 处理返回的数据
      const { takeList, errorData, notInStockData, returnList } = data;

      // 处理正常的退库数据
      if (takeList && takeList.length > 0) {
        // 检查扫描的耗材是否在当前退库单中
        const validItems = takeList.filter((scannedItem: any) => {
          // 在退库单中查找匹配的耗材（通过RFID或编码匹配）
          const matchInOrder = rowData.value?.items?.find(
            (orderItem: any) => orderItem.rfid === scannedItem.rfid || orderItem.code === scannedItem.code
          );
          return matchInOrder;
        });

        const invalidItems = takeList.filter((scannedItem: any) => {
          const matchInOrder = rowData.value?.items?.find(
            (orderItem: any) => orderItem.rfid === scannedItem.rfid || orderItem.code === scannedItem.code
          );
          return !matchInOrder;
        });

        // 处理不在退库单中的耗材
        // 延长提示停留时间，让用户能够看清楚警告信息
        if (invalidItems.length > 0) {
          message.warning(`扫描到${invalidItems.length}个耗材不在当前退库单中，已忽略`, {
            duration: 2000 // 设置提示停留时间为5秒
          });
        }

        // 处理有效的耗材数据
        if (validItems.length > 0) {
          const newItems = validItems
            .map((item: any) => ({
              ...item,
              cabinet: { name: deviceStore.getDeviceById(item.cabinetID)?.name || '未知货柜' },
              number: 1 // 设置退库数量默认值为1
            }))
            .filter(newItem => !formData.value.items.some(existingItem => existingItem.rfid === newItem.rfid));

          if (newItems.length > 0) {
            formData.value.items.push(...newItems);
            scannedBarcodes.value.push(currentBarcode);
            message.success(`成功添加 ${newItems.length} 个耗材`);
          } else {
            message.warning('该耗材已存在于列表中');
          }
        } else if (invalidItems.length === 0) {
          // 如果没有无效耗材但也没有有效耗材，说明可能是其他问题
          message.warning('扫描的耗材不在当前退库单中');
        }
      }

      // 处理异常数据提醒
      if (errorData && errorData.length > 0) {
        message.warning(`发现 ${errorData.length} 个异常耗材`);
      }

      if (notInStockData && notInStockData.length > 0) {
        if (!consumablePackage || consumablePackage.length <= 0) {
          message.warning(`发现 ${notInStockData.length} 个未入库耗材`);
        }
        const { data: stockData } = (await queryStock(currentBarcode)) as { data: { items: { data: any[] } } };
        if (stockData && Array.isArray(stockData.items) && stockData.items.length > 0) {
          // 耗材包数据
          const _consumablePackage = stockData.items;
          // 并将数组对象中rfid提取出来
          const _consumablePackagefidList = _consumablePackage.map(item => item.rfid);
          handleScannerInput(_consumablePackagefidList);
        } else {
          message.warning(`${currentBarcode} 未入库耗材`);
        }
      }

      if (returnList && returnList.length > 0) {
        message.warning(`发现 ${returnList.length} 个已退库耗材`);
      }

      // 如果没有任何有效数据
      if (
        (!takeList || takeList.length === 0) &&
        (!returnList || returnList.length === 0) &&
        (!errorData || errorData.length === 0) &&
        (!notInStockData || notInStockData.length === 0)
      ) {
        message.error('未找到对应的耗材信息');
      }
    }
  } catch (error) {
    console.error('扫码查询失败:', error);
    message.error('扫码查询失败，请重试');
  } finally {
    // 输入框已在开始时清空，这里只需要重新聚焦
    if (scannerInputRef.value) {
      scannerInputRef.value.focus();
    }
  }
};

/**
 * 数据比对函数：比较子组件表格数据与父组件表单数据
 * 该函数用于验证MQTT扫描到的耗材数据是否与退库单中的数据一致
 * 检查项包括：耗材子编码、退库数量、货柜信息是否一致，以及是否有缺失或多余的耗材
 * @returns 包含错误信息和分析结果的对象
 */
const compareData = () => {
  const errors: string[] = [];
  const analysisResult = {
    quantityErrors: [] as string[],
    codeErrors: [] as string[],
    cabinetErrors: [] as string[],
    missingItems: [] as string[]
  };

  // 获取父组件的表单数据
  const parentItems = rowData.value?.items || [];

  // 检查数量是否一致
  if (formData.value.items.length !== parentItems.length) {
    errors.push(
      `数据数量不一致：对话框中有${formData.value.items.length}条记录，父组件中有${parentItems.length}条记录`
    );
  }

  // 遍历子组件表格中的每一项，与父组件数据进行比对
  formData.value.items.forEach((childItem, index) => {
    // 在父组件数据中查找对应的耗材（优先通过RFID匹配，其次通过编码）
    const parentItem =
      parentItems.find((item: any) => item.rfid === childItem.rfid) ||
      parentItems.find((item: any) => item.code === childItem.code);

    if (!parentItem) {
      const errorMsg = `第${index + 1}行：耗材"${childItem.name}"(编码:${childItem.code})在退库单中不存在`;
      errors.push(errorMsg);
      analysisResult.missingItems.push(errorMsg);
      return;
    }

    // 比对退库货柜
    if (childItem.cabinet?.name !== parentItem.cabinet?.name) {
      const errorMsg = `第${index + 1}行：退库货柜不一致，期望"${parentItem.cabinet?.name}"，实际"${childItem.cabinet
        ?.name}"`;
      errors.push(errorMsg);
      analysisResult.cabinetErrors.push(errorMsg);
    }

    // 比对耗材子编码
    if (childItem.code !== parentItem.code) {
      const errorMsg = `第${index + 1}行：耗材子编码不一致，期望"${parentItem.code}"，实际"${childItem.code}"`;
      errors.push(errorMsg);
      analysisResult.codeErrors.push(errorMsg);
    }

    // 比对退库数量
    if (childItem.number !== parentItem.number) {
      const errorMsg = `第${index + 1}行：退库数量不一致，期望${parentItem.number}，实际${childItem.number}`;
      errors.push(errorMsg);
      analysisResult.quantityErrors.push(errorMsg);
    }
  });

  // 检查父组件中是否有子组件中没有的项目
  parentItems.forEach((parentItem: any, index: number) => {
    const childItem = formData.value.items.find(item => item.rfid === parentItem.rfid || item.code === parentItem.code);

    if (!childItem) {
      const errorMsg = `退库单第${index + 1}行：耗材"${parentItem.name}"(编码:${parentItem.code})未被扫描到`;
      errors.push(errorMsg);
      analysisResult.missingItems.push(errorMsg);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
    analysisResult
  };
};

// 表格列定义
const columns = [
  { title: () => createTableHeader('耗材名称'), key: 'name', width: 120 },
  { title: () => createTableHeader('耗材子编码'), key: 'code', width: 100 },
  { title: () => createTableHeader('规格型号'), key: 'spec', width: 120 },
  { title: () => createTableHeader('批号'), key: 'batch', width: 100 },
  { title: () => createTableHeader('品牌'), key: 'brand', width: 100 },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer', width: 120 },
  { title: () => createTableHeader('货柜名称'), key: 'cabinet.name', width: 100 },
  { title: () => createTableHeader('退库数量'), key: 'number', width: 80 },
  { title: () => createTableHeader('唯一码'), key: 'rfid', width: 150 },
  {
    title: () => createTableHeader('操作'),
    key: 'actions',
    width: 80,
    render: (row: any) => {
      return h(
        NButton,
        {
          size: 'small',
          type: 'error',
          onClick: () => handleApplyStock(row)
        },
        { default: () => '移除' }
      );
    }
  }
];

// 移除行数据
const handleApplyStock = (row: any) => {
  const index = formData.value.items.findIndex(item => item.rfid === row.rfid);
  if (index !== -1) {
    formData.value.items.splice(index, 1);
    message.success('已移除该耗材');
  }
};

// 取消操作
const handleCancel = () => {
  emit('update:visible', false);
  emit('cancel');
};

// 确认退库操作
const handleConfirmReturn = async () => {
  try {
    // 数据验证
    if (formData.value.items.length === 0) {
      message.error('请先扫描要退库的耗材');
      return;
    }

    // 比对数据
    const comparison = compareData();
    if (!comparison.isValid) {
      // 显示详细的错误信息
      const errorMessage = comparison.errors.join('\n');
      message.error(`数据验证失败：\n${errorMessage}`);
      return;
    }

    // 构建提交参数
    const submitParams: ManagementOutbound.HasOrderReturnParams = {
      userID: Number(userId.value),
      orderNo: rowData.value.orderNo,
      type: 'hasOrder',
      items: formData.value.items.map(item => ({
        id: item.id || 0,
        rfid: item.rfid,
        number: item.number,
        cabinetID: item.cabinetID || 0
      }))
    };

    console.log('提交退库参数:', submitParams);

    // 调用API提交退库单
    const response = await submitHasOrderReturnApi(submitParams);
    if (response && response.data) {
      message.success('退库单提交成功');

      // 清空表格数据
      formData.value.items = [];

      // 关闭对话框
      emit('update:visible', false);

      // 通知父组件刷新数据
      emit('refresh');

      // 发送确认事件
      emit('confirm', submitParams);
    } else {
      message.error('退库单提交失败，请重试');
    }
  } catch (error) {
    console.error('退库单提交失败:', error);
    message.error('退库单提交失败，请检查网络连接');
  }
};

// 组件挂载时初始化
/**
 * 确保系统设置已加载，并检查当前的盘点模式
 * 注释：移除在挂载时就添加全局监听的逻辑，改为在弹窗显示时才添加
 */
onMounted(async () => {
  console.log('有单退库对话框组件已挂载');

  // 确保系统设置已加载
  if (!systemStore.systemSettings) {
    await systemStore.initSystemSettings();
  }

  // 检查扫码模式
  checkScannerMode();

  // 初始化输入框为只读状态，禁用软键盘
  if (isScannerMode.value) {
    nextTick(() => {
      initInputReadonly();
    });
  }

  // 注释：MQTT监听已移至父组件，子组件不再自行处理MQTT消息
});

// 组件卸载时清理
onUnmounted(() => {
  console.log('对话框组件已卸载，清理资源');
  // 组件卸载时移除全局键盘监听（如果存在）
  if (isScannerMode.value) {
    document.removeEventListener('keydown', handleGlobalKeydown);
  }
  // 注释：MQTT取消订阅已移至父组件，子组件不再自行处理MQTT消息
});

// 监听弹窗显示状态
watch(
  () => props.visible,
  newVisible => {
    // 根据弹窗显示状态和扫码模式控制全局键盘监听
    if (isScannerMode.value) {
      if (newVisible) {
        // 弹窗显示时添加全局键盘监听
        document.addEventListener('keydown', handleGlobalKeydown);
      } else {
        // 弹窗隐藏时移除全局键盘监听
        document.removeEventListener('keydown', handleGlobalKeydown);
      }
    }
  }
);

// 监听props变化，当对话框打开时根据模式初始化数据
watch(visible, async isVisible => {
  if (isVisible) {
    // 确保系统设置已加载
    if (!systemStore.systemSettings) {
      await systemStore.initSystemSettings();
    }

    // 检查扫码模式
    checkScannerMode();

    // 根据模式初始化数据
    if (isScannerMode.value) {
      // 扫码模式：清空表格数据，等待用户扫码
      formData.value.items = [];
      scannedBarcodes.value = [];
      scannerInput.value = ''; // 清空扫码输入框
    } else {
      // RFID模式：清空表格数据，等待父组件传递MQTT数据
      formData.value.items = [];
    }
  } else {
    // 对话框关闭时，清空数据
    formData.value.items = [];

    // 清空扫码相关数据
    if (isScannerMode.value) {
      scannedBarcodes.value = [];
      scannerInput.value = ''; // 清空扫码输入框
    }
  }
});

// 监听父组件传递的MQTT数据
watch(
  () => props.mqttData,
  newMqttData => {
    if (newMqttData && newMqttData.length > 0 && visible.value) {
      // 过滤掉已经存在的耗材，避免重复添加
      const filteredData = newMqttData.filter(
        newItem => !formData.value.items.some(existingItem => existingItem.rfid === newItem.rfid)
      );

      if (filteredData.length > 0) {
        // 将新的耗材数据添加到表格中
        formData.value.items.push(...filteredData);
        console.log('从父组件接收到新的MQTT数据:', filteredData.length, '条记录');
      }
    }
  },
  { deep: true }
);
</script>

<style>
/* 确保表格样式正确 */
.fixed-header-table .n-data-table-thead {
  position: sticky;
  top: 0;
  z-index: 1;
}

/* 确保关闭按钮可见，改为全局样式 */
.n-modal__close {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
  z-index: 1000 !important;
}
</style>
