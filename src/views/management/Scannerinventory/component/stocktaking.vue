<template>
  <div style="width: 98%; height: 45rem; margin: 0 auto" @keydown.enter.prevent>
    <div class="flex items-center" style="margin-bottom: 1rem">
      <!-- <div class="flex items-center mr-4" style="margin-bottom: auto">
        <label class="mr-2" style="width: 5rem">盘点货柜</label>
        <n-select v-model:value="rowData.cabinetID" :options="cabinetOptions" placeholder="请选择" style="width: 180px;" />
      </div> -->
      <!-- <n-button type="info" @click="fillMockData">填充测试数据</n-button> -->
      <!-- 扫码模式下的扫码输入框 -->
      <!-- <div v-if="isScannerMode" class="mb-4" style="margin-left: auto;"> -->
      <!-- 新增：耗材查询加载弹窗 -->
      <div v-if="isQueryingStock" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div class="p-6 rounded-lg flex items-center space-x-3 bg-white dark:bg-gray-800">
          <n-spin size="medium" />
          <span class="text-lg">正在查询耗材信息，请稍候...</span>
        </div>
      </div>
      <div class="flex items-center gap-4" style="margin-left: auto">
        <span style="font-size: 18px">扫码输入:</span>
        <!-- 使用普通输入框，支持全局扫码监听和软键盘禁用 -->
        <n-input
          ref="scannerInputRef"
          v-model:value.trim="scannerInput"
          placeholder="请输入院内码"
          clearable
          :maxlength="18"
          style="width: 300px"
          @keyup.enter="handleScannerInput"
          @focus="handleInputFocus"
          @blur="handleInputBlur"
        />
        <n-button type="primary" :disabled="!scannerInput" @click="handleScannerInput">添加</n-button>
      </div>
      <!-- </div> -->
    </div>

    <!-- 显示耗材总数 -->
    <div class="mb-2" style="font-size: 18px; color: #666">耗材总数：{{ formData.items.length }}</div>

    <n-data-table
      :columns="columns"
      :data="formData.items"
      :max-height="415"
      :virtual-scroll="true"
      class="fixed-header-table"
      style="width: 100%"
    >
      <template #empty>
        <div class="py-10 text-center text-gray-400">
          暂无可提交项，请先扫码或通过 RFID 读码添加
        </div>
      </template>
    </n-data-table>

    <div class="flex justify-end mt-4 space-x-3">
      <n-button type="primary" :disabled="formData.items.length <= 0" @click="handleConfirmReturn">扫码结束</n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
// 导入所需的组件和API
import { ref, watch, toRefs, h, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { useMessage, NButton } from 'naive-ui'; // 导入消息组件和按钮组件
import { ShoppingOutlined } from '@vicons/antd';
import { debounce } from 'lodash'; // 新增导入debounce
import { useAuthStore, useDeviceStore, useSystemStore } from '@/store'; // 导入store
import type { ManagementOutbound } from '@/typings/stock'; // 导入类型定义
import { createTableHeader } from '@/composables/table-header';
import {
  fetchCabinetSelectData,
  getConsumeOrReturnConsumablesByBarcodeApi,
  queryStock,
  stockCheckApi
} from '~/src/service'; // 导入API函数

// 初始化消息组件
const message = useMessage();

// 创建防抖版本的消息提示函数
const debouncedMessage = debounce((type: 'success' | 'error' | 'warning', content: string) => {
  message[type](content);
}, 1000); // 1秒内只提示一次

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
const isQueryingStock = ref(false); // 新增：控制加载提示框显示的变量

// 定义表单数据类型
interface FormData {
  items: Array<{
    id?: number;
    code: string;
    name: string;
    spec: string;
    manufacturer: string;
    brand: string;
    rfid: string;
    batch: string;
    cabinetID?: number;
    cabinet?: {
      name: string;
    };
  }>;
  cabinetID?: number; // 新增
  cabinetName?: string; // 新增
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
    // unit: string;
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
  (e: 'confirm', data: any): void; // 添加confirm事件类型定义
  (e: 'refresh'): void;
}>();

// 初始化表格数据
const formData = ref<FormData>({
  items: [] // 确保items初始化为数组
});

const checkScannerMode = () => {
  isScannerMode.value = true;
  // systemStore.systemSettings?.inventoryCountingMethod === 'scanner';
};

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (!isInputFocused.value) {
    // // 新增货柜选择验证
    // if (!rowData.value.cabinetID) {
    //   message.error('请选择需要盘点的货柜');
    //   scanBuffer.value = ''; // 清空缓冲区
    //   return;
    // }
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

// 定义防抖版本的handleScannerInput函数
const debouncedScannerInput = debounce(async () => {
  // 新增货柜选择检查
  if (scannerInput.value === '') {
    return;
  }

  // 监测耗材是否已经在formData中存在
  // 检查重复扫码逻辑
  const existingIndex = formData.value.items.findIndex((item: { rfid: any }) => item.rfid === scannerInput.value);
  if (existingIndex > -1) {
    const [existingItem] = formData.value.items.splice(existingIndex, 1);
    formData.value.items.unshift(existingItem);
    message.success('该耗材已存在，无需重复添加！');
    scannerInput.value = '';
    return;
  }

  // 新增自动清空逻辑
  const currentBarcode = scannerInput.value;
  scannerInput.value = ''; // 清空输入框以便下次扫码

  try {
    // 1. 优先调用getConsumeOrReturnConsumablesByBarcodeApi查询耗材信息
    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
      dataList: [currentBarcode]
    });

    if (data?.takeList && data.takeList.length > 0) {
      // 1.1 成功获取耗材信息
      formData.value.cabinetID = data.takeList[0].cabinetID;
      formData.value.cabinetName = data.takeList[0].cabinetName;
      formData.value.items.unshift({
        code: data.takeList[0].code,
        name: data.takeList[0].name,
        spec: data.takeList[0].spec,
        manufacturer: data.takeList[0].manufacturer,
        brand: data.takeList[0].brand,
        rfid: currentBarcode,
        batch: data.takeList[0].batch,
        cabinetID: data.takeList[0].cabinetID,
        cabinet: { name: data.takeList[0].cabinetName }
      });
      message.success('耗材添加成功');
    } else {
      // 确保cabinetID有默认值
      const defaultCabinetID = deviceStore.getMainCabinet.id || 0;
      const defaultCabinetName = deviceStore.getMainCabinet.name || '';

      // 修复空值检查错误：先检查data是否存在
      const takeList = data?.takeList || [];
      formData.value.cabinetID = takeList[0]?.cabinetID || defaultCabinetID;
      formData.value.cabinetName = takeList[0]?.cabinetName || defaultCabinetName;
      // 2. 第一个接口未查询到数据，调用queryStock处理耗材包
      try {
        isQueryingStock.value = true; // 调用接口前显示加载提示
        const { data: stockData } = (await queryStock(currentBarcode)) as { data: { items: any[] } };
        if (stockData && stockData.items && stockData.items.length > 0) {
          // 2.1 处理耗材包数据
          const newItems = stockData.items.map(item => ({
            code: item.code || '',
            name: item.name || '',
            spec: item.spec || '',
            manufacturer: item.manufacturer || '',
            brand: item.brand || '',
            rfid: item.rfid || currentBarcode,
            batch: item.batch || '',
            cabinetID: formData.value.cabinetID || 0,
            cabinet: { name: formData.value.cabinetName || '' }
          }));
          // 检查是formData 中否有重复的rfid，如果有则不添加
          const existingRfids = formData.value.items.map(item => item.rfid);
          const uniqueNewItems = newItems.filter(item => !existingRfids.includes(item.rfid));
          if (uniqueNewItems.length === 0) {
            message.warning('该耗材包中所有耗材已存在，无需重复添加！');
            return;
          }
          if (uniqueNewItems.length < newItems.length) {
            message.warning('该耗材包中部分耗材已存在，已自动过滤重复项！');
          }

          formData.value.items.unshift(...uniqueNewItems);
          debouncedMessage('success', `成功添加${uniqueNewItems.length}个耗材`); // 使用防抖版本的消息提示
        } else {
          // 2.2 耗材包接口无数据，添加单个rfid
          formData.value.items.unshift({
            code: '',
            name: '',
            spec: '',
            manufacturer: '',
            brand: '',
            rfid: currentBarcode,
            batch: '',
            cabinetID: formData.value.cabinetID || 0,
            cabinet: { name: formData.value.cabinetName || '' }
          });
        }
      } catch (error) {
        // 2.3 耗材包接口调用失败，仍添加rfid
        console.error('查询耗材包失败:', error);
        message.error('查询耗材包失败，但已记录RFID');
        formData.value.items.unshift({
          code: '',
          name: '',
          spec: '',
          manufacturer: '',
          brand: '',
          rfid: currentBarcode,
          batch: '',
          cabinetID: defaultCabinetID || 0,
          cabinet: { name: '' }
        });
      } finally {
        isQueryingStock.value = false; // 无论成功失败，都隐藏加载提示
      }
    }
  } catch (error) {
    console.error('扫码查询失败:', error);
    message.error('扫码查询失败，请重试');
    // 3. 第一个接口调用失败，添加rfid
    formData.value.items.unshift({
      code: '',
      name: '',
      spec: '',
      manufacturer: '',
      brand: '',
      rfid: currentBarcode,
      batch: '',
      cabinetID: formData.value.cabinetID || 0,
      cabinet: { name: formData.value.cabinetName || '' }
    });
  } finally {
    scannerInput.value = '';
  }
}, 1000); // 1000毫秒防抖

// 处理扫码输入的公开函数
const handleScannerInput = () => {
  debouncedScannerInput();
};

// 表格列定义
const columns = [
  { title: () => createTableHeader('耗材子编码'), key: 'code', width: 150 },
  { title: () => createTableHeader('耗材名称'), key: 'name', width: 150 },
  { title: () => createTableHeader('规格型号'), key: 'spec', width: 150 },
  { title: () => createTableHeader('生产厂家'), key: 'manufacturer', width: 150 },
  { title: () => createTableHeader('品牌'), key: 'brand', width: 120 },
  { title: () => createTableHeader('唯一码'), key: 'rfid', width: 150 },
  { title: () => createTableHeader('批号'), key: 'batch', width: 100 },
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

const handleConfirmReturn = async () => {
  try {
    // 数据验证
    if (formData.value.items.length === 0) {
      message.error('请先扫描要退库的耗材');
      return;
    }

    // 调用API提交盘点数据
    const response = await stockCheckApi({
      cabinetID: formData.value.cabinetID || 0,
      cabinetName: formData.value.cabinetName || '',
      rfidList: formData.value.items.map(item => item.rfid)
    });

    if (response && response.data) {
      message.success('盘点数据提交成功');

      // 隐藏当前表格
      emit('update:visible', false);

      // 将盘点结果传递给父组件
      emit('confirm', response.data);

      // 清空当前表格数据
      formData.value.items = [];
    } else {
      message.error('盘点数据提交失败，请重试');
    }
  } catch (error) {
    console.error('盘点数据提交失败:', error);
    message.error('盘点数据提交失败，请检查网络连接');
  }
};

// 组件挂载时初始化
/**
 * 确保系统设置已加载，并检查当前的盘点模式
 * 注释：移除在挂载时就添加全局监听的逻辑，改为在弹窗显示时才添加
 */
onMounted(async () => {
  // 确保系统设置已加载
  console.log('系统设置加载状态:', systemStore.systemSettings?.inventoryCountingMethod);
  if (!systemStore.systemSettings) {
    console.log('系统设置未加载，正在初始化...', systemStore.systemSettings);

    await systemStore.initSystemSettings();
  }

  // 初始化输入框为只读状态，禁用软键盘
  if (isScannerMode.value) {
    nextTick(() => {
      initInputReadonly();
    });
  }
  // 检查扫码模式
  checkScannerMode();

  if (isScannerMode.value) {
    console.log('扫码模式下，添加全局键盘监听');
    if (scannerInputRef.value) {
      scannerInputRef.value.readOnly = false; // 确保输入框可编辑
    }
    document.addEventListener('keydown', handleGlobalKeydown);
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
  // 清理防抖函数
  debouncedScannerInput.cancel();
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
