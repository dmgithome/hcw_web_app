<template>
  <!-- 新增：耗材查询加载弹窗 -->
  <div v-if="isQueryingStock" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="p-6 rounded-lg flex items-center space-x-3 bg-white dark:bg-gray-800">
      <n-spin size="medium" />
      <span class="text-lg">正在查询耗材信息，请稍候...</span>
    </div>
  </div>
  <n-drawer
    :show="visible"
    placement="bottom"
    :mask="true"
    style="height: 100%; width: 100%; opacity: 1"
    @update:show="
      val => {
        $emit('update:visible', val);
        // 抽屉状态变化时处理事件监听
      }
    "
  >
    <n-drawer-content>
      <template #header>
        <div class="flex items-center justify-between" style="width: 100%; height: 45px">
          <div class="flex items-center">
            <img
              src="/highvalue/returnhome.png"
              style="width: 58px; height: 58px; margin-right: 24px; margin-top: 0px; cursor: pointer"
              @click="
                () => {
                  $emit('update:visible', false);
                  handleDrawerClose();
                }
              "
            />
            <h2 class="text-white text-base font-semibold">
              {{ activeStep === 'take' ? '扫码模式-取用耗材' : '扫码模式-归还耗材' }}
            </h2>
          </div>
          <div v-if="headerUserName" class="flex items-center text-white text-base font-semibold leading-tight pr-4">
            <span>{{ headerUserName }}</span>
            <span v-if="headerUserRoleLabel" class="ml-2">- {{ headerUserRoleLabel }}</span>
          </div>
        </div>
      </template>

      <div class="flex h-full">
        <!-- 左侧步骤 -->
        <div class="w-200px pr-4">
          <n-steps vertical :current="currentStep">
            <n-step v-for="step in currentSteps" :key="step.key" :title="step.title" :description="step.description" />
          </n-steps>
        </div>

        <!-- 右侧内容 -->
        <div class="flex-1 flex flex-col pl-4">
          <div class="flex gap-2 mb-4">
            <n-input
              id="scanInput"
              ref="inputRef"
              v-model:value="searchKeyword"
              placeholder="输入耗材唯一码查询"
              clearable
              @keyup.enter.prevent="handleSearch"
              @focus="handleInputFocus"
              @blur="handleInputBlur"
            />
            <n-button type="primary" @click="handleSearch">查询</n-button>
          </div>

          <!-- 表格区域 -->
          <div style="display: flex; flex-direction: column; justify-content: space-between; height: 80vh">
            <n-data-table
              :columns="columns"
              :data="tableData"
              class="flex-1 overflow-auto"
              :style="{ maxHeight: 'calc(100vh - 18rem)' }"
              :virtual-scroll="true"
              flex-height
            />
          </div>

          <!-- 统计信息区域 -->
          <div class="mt-2 mb-2">
            <div class="flex items-center gap-4 text-base text-gray-700">
              <span>
                耗材种类：
                <strong class="text-blue-600">{{ statisticsInfo.uniqueCodeCount }}</strong>
                种
              </span>
              <span>
                总数量：
                <strong class="text-green-600">{{ statisticsInfo.totalCount }}</strong>
                件
              </span>
            </div>
          </div>

          <!-- 目标位置选择（取用/归还的 to_location） -->
          <div class="mb-2">
            <LocationSelect v-model="toLocationId" auto-fill-default only-default-inbound-return />
          </div>

          <!-- 底部按钮区域 - 调整布局：左侧为取用/归还按钮，右侧为确认提交和开门按钮 -->
          <!-- 模仿首页底部菜单栏样式，添加倒角、悬停效果和渐变背景 -->
          <div class="mt-4 flex justify-between">
            <!-- 左侧：取用和归还按钮组 -->
            <!-- 修改按钮颜色逻辑：选中状态显示蓝色，未选中状态显示灰色 -->
            <!-- 增加选中状态的放大效果，并禁止被选中按钮的重复点击 -->
            <div class="flex gap-4">
              <button
                :class="[
                  'scan-dialog-btn',
                  activeStep === 'take' ? 'scan-dialog-btn-selected' : 'scan-dialog-btn-unselected'
                ]"
                :disabled="activeStep === 'take'"
                @click="handleTake"
                @keydown.enter.prevent
              >
                取用
              </button>
              <button
                :class="[
                  'scan-dialog-btn',
                  activeStep === 'return' ? 'scan-dialog-btn-selected' : 'scan-dialog-btn-unselected'
                ]"
                :disabled="activeStep === 'return'"
                @click="handleReturn"
                @keydown.enter.prevent
              >
                归还
              </button>
            </div>
            <!-- 右侧：确认提交和开门按钮组 -->
            <div class="flex gap-4">
              <!-- 确认提交按钮 - 从原来的居中位置调整到右侧，并调整高度与其他按钮保持一致 -->
              <button
                class="scan-dialog-btn scan-dialog-btn-success"
                :disabled="tableData.length <= 0"
                @click="handleSubmit"
              >
                > 确认提交
              </button>
              <!-- 开门按钮 - 新增功能，模仿首页开门按钮的逻辑 -->
              <button class="scan-dialog-btn scan-dialog-btn-warning" @click="handleOpenDoor">开门</button>
            </div>
          </div>
        </div>
      </div>
    </n-drawer-content>
  </n-drawer>
</template>

<script setup lang="ts">
// 这里复用inventoryDialog.vue的表格配置和数据逻辑
import { computed, h, nextTick, onBeforeMount, ref, watch } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import dayjs from 'dayjs';
import { debounce } from 'lodash'; // 新增lodash防抖函数
import { userRoleLabels } from '@/constants';
import { createTakeAndReturnLogApi, getConsumeOrReturnConsumablesByBarcodeApi, queryStock } from '@/service/api';
import LocationSelect from '@/components/location/LocationSelect.vue';
// 已移除开门API
import { useDeviceStore, useInventoryStore, useAuthStore } from '~/src/store';
import type { ManagementTakeOrReturn } from '~/src/typings/stock';

interface InventoryItem {
  id: number;
  cabinetName: string | undefined;
  cabinetID: number;
  userID: number;
  userName: string;
  rfid: string;
  batch: string;
  expiryDate: string;
  productionDate: string;
  code: string;
  name: string;
  spec: string;
  manufacturer: string;
  brand: string;
  unit: string;
  type: 'take' | 'return' | 'error';
}

const inventoryStore = useInventoryStore();
const deviceStore = useDeviceStore(); // 设备store，用于获取在线设备信息
const searchKeyword = ref('');
const authStore = useAuthStore();
const headerUserName = computed(() => authStore.userInfo?.userName || '');
const headerUserRoleLabel = computed(() => {
  const role = authStore.userInfo?.userRole;
  return role && userRoleLabels[role as Auth.RoleType] ? userRoleLabels[role as Auth.RoleType] : role || '';
});
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const message = useMessage(); // 添加消息提示，用于开门操作的反馈
const isQueryingStock = ref(false); // 添加查询状态标记

// 获取当前设备MAC地址（根据实际情况调整获取方式）
// 🐛 BUG修复：当前步骤计算属性
// 原问题：直接使用 scanProgress 导致步骤编号错乱
// 修复：添加边界检查，确保步骤索引不会超出当前模式的步骤数组范围
const activeStep = ref('take');
const inputRef = ref<HTMLInputElement>();
const tableData = ref<InventoryItem[]>([]); // 复用inventoryDialog的数据源

// 复用inventoryDialog的列配置
const columns = ref<DataTableColumns<InventoryItem>>([
  {
    title: '序号',
    key: 'index',
    render: (_, index) => index + 1
  },
  {
    title: '操作货柜',
    key: 'cabinetName'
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
    render: row => (row.type === 'take' ? '取用' : '归还')
  },
  {
    title: '操作',
    key: 'actions',
    render: row =>
      h(
        NButton,
        {
          type: 'error',
          size: 'small',
          onClick: () => {
            tableData.value = tableData.value.filter(item => item.id !== row.id);
          }
        },
        { default: () => '移除' }
      )
  }
]);

const currentSteps = computed(() => {
  return activeStep.value === 'take'
    ? [
        { title: '取用', description: '取出耗材', key: 'take_take' },
        { title: '扫码', description: '扫描待取用耗材', key: 'take_scan' }
      ]
    : [
        { title: '扫码', description: '扫描待归还耗材', key: 'return_scan' },
        { title: '归还', description: '确认归还', key: 'return_return' }
      ];
});

const currentStep = computed(() => {
  const progress = inventoryStore.scanProgress || 0;
  const maxSteps = currentSteps.value.length;
  return Math.min(Math.max(progress, 1), maxSteps); // 确保1 ≤ progress ≤ maxSteps
});

// 统计信息计算属性 - 统计不同耗材子编码的种类数量和总行数
const statisticsInfo = computed(() => {
  // 使用Set来统计不同的耗材子编码数量
  const uniqueCodes = new Set(tableData.value.map(item => item.code));

  return {
    uniqueCodeCount: uniqueCodes.size, // 不同耗材子编码的种类数量
    totalCount: tableData.value.length // 表格总行数
  };
});

// 修改handleTake和handleReturn方法 - 增加选中状态检查，禁止重复点击
const handleTake = () => {
  // 如果已经是取用状态，则不执行任何操作
  if (activeStep.value === 'take') {
    return;
  }

  // 🐛 BUG修复：模式切换时正确重置步骤进度
  // 确保切换到取用模式时，步骤进度重置为第一步
  inventoryStore.updateScanProgress(1); // 重置步骤进度到第一步
  activeStep.value = 'take';
  tableData.value = [];
  searchKeyword.value = '';
  inputRef.value?.blur();
};

const handleReturn = () => {
  // 如果已经是归还状态，则不执行任何操作
  if (activeStep.value === 'return') {
    return;
  }

  // 🐛 BUG修复：模式切换时正确重置步骤进度
  // 确保切换到归还模式时，步骤进度重置为第一步
  inventoryStore.updateScanProgress(1); // 重置步骤进度到第一步
  activeStep.value = 'return';
  tableData.value = [];
  searchKeyword.value = '';
  // nextTick(() => {
  //     inputRef.value?.focus(); // 操作完成后重新聚焦输入框
  // });
  inputRef.value?.blur();
};

const isManualInput = ref(false);

// 在点击事件处理中增加标记
const inputElement = document.getElementById('scanInput');
if (inputElement) {
  inputElement.addEventListener('click', e => {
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
  searchByBarcode();
}, 500);

// 在扫码处理中重置标记
const handleSearch = async () => {
  debouncedHandleSearch();
};

async function searchByBarcode(packageData?: Array<any>) {
  try {
    if (packageData) {
      let isExit = false;
      packageData.forEach(async product => {
        const existingItem = tableData.value.find(item => item.rfid === product);
        if (existingItem) {
          isExit = true;
        }
      });
      if (isExit) {
        window.$message?.warning('耗材已存在，无需重复添加');
        // searchKeyword.value = '';
      }
    } else {
      // 先判断tableData中是否已经存在该rfid，如果存在则不再重复添加
      const existingItem = tableData.value.find(item => item.rfid === searchKeyword.value);
      if (existingItem) {
        window.$message?.warning('该耗材已存在，无需重复添加');
        searchKeyword.value = '';
        return;
      }
    }

    const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
      dataList: packageData ? packageData : [searchKeyword.value]
    });
    handleConsumableScan(data, activeStep.value as 'take' | 'return', Boolean(packageData));
    // eslint-disable-next-line require-atomic-updates
    searchKeyword.value = '';
  } catch (error) {
    window.$message?.error('查询失败，请检查网络连接');
  }
}

// 处理耗材
async function handleConsumableScan(
  data: ManagementTakeOrReturn.ScanByBarcodeResponse | null,
  type?: 'take' | 'return',
  isPackage?: boolean
) {
  // 根据当前操作类型处理数据
  if (type === 'take' && data) {
    const {
      notInStockList = [],
      inStockList = [],
      takenList = [],
      consumedList = [],
      usedReturnList = []
    } = data as any;

    // 取用模式：合并 inStockList 到表格
    if (Array.isArray(inStockList) && inStockList.length > 0) {
      tableData.value.unshift(
        ...(inStockList as any[])
          .map((item: any) => ({
            ...item,
            type: 'take' as const,
            userID: Number(authStore.userInfo?.userId),
            userName: authStore.userInfo?.userName
          }))
          .filter((newItem: { rfid: string }) => !tableData.value.some(existing => existing.rfid === newItem.rfid))
      );
    }
    // 异常：taken/consumed/usedReturn
    if (Array.isArray(takenList) && takenList.length > 0) {
      window.$message?.error(
        '异常提醒：\n' +
          `${(takenList as any[])
            .map((item: any) => `${item.name} (${item.rfid}) 耗材正在取用流程中，不能重复取用`)
            .join('\n')}`
      );
    }
    if (Array.isArray(consumedList) && consumedList.length > 0) {
      window.$message?.error(
        '异常提醒：\n' +
          `${(consumedList as any[])
            .map((item: any) => `${item.name} (${item.rfid}) 耗材已消耗，不能取用`)
            .join('\n')}`
      );
    }
    if (Array.isArray(usedReturnList) && usedReturnList.length > 0) {
      window.$message?.error(
        '异常提醒：\n' +
          `${(usedReturnList as any[])
            .map((item: any) => `${item.name} (${item.rfid}) 为消耗退回记录，不作为取用对象`)
            .join('\n')}`
      );
    }

    // 未入库：支持耗材包联动
    if (Array.isArray(notInStockList) && notInStockList.length > 0) {
      if (!isPackage) {
        // 尝试按耗材包解析
        handlePackageScan(notInStockList as string[]);
      } else {
        const detail =
          notInStockList.length > 0
            ? `\n${(notInStockList as string[])
                .map((d: any) => `${d} 耗材未入库，请先上架入库`)
                .join('\n')}`
            : '';
        window.$message?.error(`异常提醒：\n${detail}`);
      }
    }
  } else if (type === 'return' && data) {
    const {
      notInStockList = [],
      inStockList = [],
      takenList = [],
      consumedList = [],
      usedReturnList = []
    } = data as any;

    // 归还模式：显示returnList，弹窗提示notInStockData
    if (Array.isArray(takenList) && takenList.length > 0) {
      tableData.value.unshift(
        ...(takenList as any[])
          .map((item: any) => ({
            ...item,
            type: 'return' as const,
            userID: Number(authStore.userInfo?.userId),
            userName: authStore.userInfo?.userName
          }))
          .filter((newItem: { rfid: string }) => !tableData.value.some(existing => existing.rfid === newItem.rfid))
      );
    } else if (Array.isArray(inStockList) && inStockList.length > 0) {
      window.$message?.error(
        `异常提醒：\n${(inStockList as any[])
          .map((d: any) => `${d.name} (${d.rfid})`)
          .join('\n')} 耗材已在耗材屋，无需归还\n`
      );
    }
    // 统一处理异常
    if (Array.isArray(notInStockList) && notInStockList.length > 0) {
      window.$message?.error(
        `异常提醒：\n${(notInStockList as string[])
          .map((d: any) => `${d}`)
          .join('\n')} 耗材未入库，不能归还\n`
      );
    }
    if (Array.isArray(consumedList) && consumedList.length > 0) {
      window.$message?.error(
        `异常提醒：\n${(consumedList as any[])
          .map((d: any) => `${d.name} (${d.rfid})`)
          .join('\n')} 耗材已消耗，不能归还\n`
      );
    }
    if (Array.isArray(usedReturnList) && usedReturnList.length > 0) {
      window.$message?.error(
        `异常提醒：\n${(usedReturnList as any[])
          .map((d: any) => `${d.name} (${d.rfid})`)
          .join('\n')} 耗材已作为消耗退回处理，不再归还\n`
      );
    }
  }
}

// 耗材包处理
async function handlePackageScan(currentBarcodeList: Array<string>) {
  currentBarcodeList.map(async (currentBarcode: string) => {
    try {
      isQueryingStock.value = true; // 显示加载提示
      const { data: stockData } = (await queryStock(currentBarcode)) as { data: { items: { data: any[] } } };
      let consumablePackagefidList: string[] = [];
      if (stockData && Array.isArray(stockData.items) && stockData.items.length > 0) {
        // 耗材包数据
        // 并将数组对象中rfid提取出来
        consumablePackagefidList = stockData.items.map(item => item.rfid);
        searchByBarcode(consumablePackagefidList);
      }
    } catch (error) {
      window.$message?.error('查询耗材包失败，请重试');
    } finally {
      isQueryingStock.value = false; // 无论成功失败，都隐藏加载提示
    }
  });
}

const handleInputBlur = () => {
  isInputFocused.value = false;
  // 仅在扫码枪模式时设置只读
  if (inputRef.value && !isManualInput.value) {
    inputRef.value.readOnly = true;
  }
};

// 抽屉打开时的处理函数
// 注意：这里添加了全局键盘事件监听器，用于扫码枪输入
const handleDrawerOpen = () => {
  window.addEventListener('keydown', handleGlobalKeydown);
  // 根据手动输入标记设置初始状态
  nextTick(() => {
    if (inputRef.value) {
      inputRef.value.blur();
    }
  });
};
// 抽屉关闭时的处理函数
// 重要：这里正确移除了全局键盘事件监听器，防止内存泄漏
function handleDrawerClose() {
  // 当抽屉关闭时，设置输入框为不可编辑状态
  // 清空数据
  tableData.value = [];
  searchKeyword.value = '';
  activeStep.value = 'take';
  inventoryStore.updateScanProgress(1);
  // 移除全局键盘事件监听 - 这是正确的清理方式
  window.removeEventListener('keydown', handleGlobalKeydown);

  // 移除软件盘
  if (inputRef.value) {
    inputRef.value.readOnly = true; // 初始设置为只读
  }
}

// 全局扫码监听方法
// 这个函数会在每次对话框打开时被添加为全局事件监听器
// 如果不正确移除，会导致多个监听器同时存在，造成重复触发
function handleGlobalKeydown(e: KeyboardEvent) {
  if (!isInputFocused.value) {
    // 仅在非聚焦状态处理扫码枪输入
    if (e.key === 'Enter') {
      if (scanBuffer.value.length > 0) {
        // eslint-disable-next-line require-atomic-updates
        searchKeyword.value = scanBuffer.value;
        handleSearch(); // 这里会触发搜索和可能的重复提示
        scanBuffer.value = '';
      }
    } else if (e.key?.length === 1) {
      scanBuffer.value += e.key;
    }
  }
}

const handleInputFocus = () => {
  isInputFocused.value = true;
  // 激活软件盘（移除只读属性）
  if (inputRef.value) {
    inputRef.value.readOnly = false;
    inputRef.value.focus({ preventScroll: true }); // 防止页面滚动
  }
};
/**
 * 开门功能处理函数
 * 从首页 index.vue 的 handleFunctionClick 方法中迁移开门逻辑
 * 功能：批量向所有在线设备发送开门指令
 */
const handleOpenDoor = () => {
  // 获取所有在线状态的设备
  const onlineDevices = deviceStore.devices.filter(
    device => device.status === 'online' // 根据实际状态字段调整
  );

  // 检查是否有在线设备
  if (onlineDevices.length === 0) {
    message.warning('货柜组中暂无货柜设备在线或货柜组中未添加设备...');
    return;
  }

  // 无开门能力，直接进入下一步
  message.info('当前设备不支持开门，已跳过');
};

const toLocationId = ref<string>('');
const handleSubmit = async () => {
  try {
    const takeList = tableData.value
      .filter(item => item.type === 'take')
      .map(({ id, rfid, batch, expiryDate, productionDate, code, name, spec, manufacturer, brand, unit }) => ({
        id,
        rfid,
        batch,
        expiryDate,
        productionDate,
        code,
        name,
        spec,
        manufacturer,
        brand,
        unit
      }));

    const returnList = tableData.value
      .filter(item => item.type === 'return')
      .map(({ id, rfid, batch, expiryDate, productionDate, code, name, spec, manufacturer, brand, unit }) => ({
        id,
        rfid,
        batch,
        expiryDate,
        productionDate,
        code,
        name,
        spec,
        manufacturer,
        brand,
        unit
      }));

    // 获取当前用户信息
    const userID = Number(authStore.userInfo?.userId);

    // 获取当前设备信息（根据实际场景调整）
    const mainCabinet = deviceStore.getMainCabinet;

    // 位置必填校验
    if (!toLocationId.value) {
      message.error('请选择目标位置');
      return;
    }

    // 调用API
    const { error } = await createTakeAndReturnLogApi({
      cabinetID: mainCabinet.id!,
      userID,
      openDoorTime:
        inventoryStore.inventoryInfo[mainCabinet.macAddress!]?.openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
      closeDoorTime:
        inventoryStore.inventoryInfo[mainCabinet.macAddress!]?.closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
      takeList,
      returnList,
      to_location_id: toLocationId.value
    });

    if (error) {
      // 409 from/to 与快照不一致：提供友好提示与一键复制冲突RFID
      if (String(error.code) === '409' && (error as any)?.data?.rfids?.length) {
        const rfids: string[] = (error as any).data.rfids;
        try {
          await navigator?.clipboard?.writeText?.(rfids.join('\n'));
          window.$message?.error(`${error.msg || '位置不一致'}（已复制冲突RFID）`);
        } catch (_) {
          // 复制失败时降级为仅提示
          window.$message?.error(error.msg || '位置不一致，建议按位置/按柜分批提交');
        }
      } else {
        window.$message?.error(error.msg || '提交失败');
      }
      return;
    }

    window.$message?.success('提交成功');
    // eslint-disable-next-line require-atomic-updates
    tableData.value = []; // 清空表格数据
    // 🚨 BUG修复：这里应该使用 window.removeEventListener 而不是 removeEventListener
    // 原代码：removeEventListener('keydown', handleGlobalKeydown);
    // 修复后：window.removeEventListener('keydown', handleGlobalKeydown);
    window.removeEventListener('keydown', handleGlobalKeydown); // 移除全局键盘事件监听
    // 关闭抽屉
    inventoryStore.setShowScanDialog(false);
  } catch (error) {
    window.$message?.error('提交失败');
  }
};

defineProps<{
  visible: boolean;
}>();

defineEmits(['update:visible']);

// 监听对话框显示状态的变化
// 这个watch确保了对话框打开/关闭时正确添加/移除事件监听器
watch(
  () => inventoryStore.showScanDialog,
  newVal => {
    if (newVal) {
      handleDrawerOpen(); // 添加全局键盘事件监听器
    } else {
      handleDrawerClose(); // 移除全局键盘事件监听器
    }
  },
  { immediate: true }
);

onBeforeMount(() => {
  handleDrawerClose();
});
</script>

<style scoped>
/* 模仿首页底部菜单栏的按钮样式 - 添加倒角、悬停效果和渐变背景 */
.scan-dialog-btn {
  color: white;
  border: none;
  padding: 20px 40px;
  font-size: 30px;
  border-radius: 10px;
  /* 倒角效果 */
  cursor: pointer;
  transition: all 0.3s ease;
  /* 平滑过渡动画 */
  font-weight: bold;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  /* 文字阴影 */
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  /* 按钮阴影 */
  min-width: 120px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 悬停效果 - 模仿首页菜单按钮 */
.scan-dialog-btn:hover {
  transform: scale(1.05);
  /* 悬停时轻微放大 */
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
  /* 增强阴影效果 */
}

/* 按下效果 */
.scan-dialog-btn:active {
  transform: scale(0.95);
  /* 按下时轻微缩小 */
}

/* 禁用状态 */
.scan-dialog-btn:disabled {
  cursor: not-allowed;
  opacity: 0.8;
  /* 降低透明度表示禁用状态 */
}

.scan-dialog-btn:disabled:hover {
  /* 禁用状态下不改变悬停效果 */
}

/* 选中且禁用状态：保持选中的外观和放大效果，使用更亮的蓝色 */
.scan-dialog-btn-selected:disabled {
  background: linear-gradient(135deg, #40a9ff 0%, #1890ff 100%) !important;
  /* 更亮的蓝色渐变 */
  transform: scale(1.1) !important;
  /* 保持放大效果 */
  box-shadow: 0 8px 16px rgba(64, 169, 255, 0.5) !important;
  /* 增强阴影效果 */
  cursor: not-allowed;
  opacity: 0.9;
  /* 提高透明度，让颜色更亮 */
}

.scan-dialog-btn-selected:disabled:hover {
  background: linear-gradient(135deg, #40a9ff 0%, #1890ff 100%) !important;
  transform: scale(1.1) !important;
  box-shadow: 0 8px 16px rgba(64, 169, 255, 0.5) !important;
}

/* 取用和归还按钮的选中/未选中状态样式 */
/* 选中状态：显示蓝色渐变背景，并添加放大效果 */
.scan-dialog-btn-selected {
  background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%);
  /* 蓝色渐变 */
  transform: scale(1.1);
  /* 选中状态放大效果 */
  box-shadow: 0 8px 16px rgba(24, 144, 255, 0.4);
  /* 增强阴影效果，带有蓝色色调 */
}

.scan-dialog-btn-selected:hover {
  background: linear-gradient(135deg, #40a9ff 0%, #1890ff 100%);
  transform: scale(1.1);
  /* 保持放大状态 */
}

/* 未选中状态：显示灰色背景 */
.scan-dialog-btn-unselected {
  background: #6c757d;
  /* 灰色背景 */
}

.scan-dialog-btn-unselected:hover {
  background: #5a6268;
  /* 悬停时稍微深一点的灰色 */
}

/* 保留原有的其他按钮样式 */
.scan-dialog-btn-primary {
  background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%);
  /* 蓝色渐变 */
}

.scan-dialog-btn-primary:hover {
  background: linear-gradient(135deg, #40a9ff 0%, #1890ff 100%);
}

.scan-dialog-btn-info {
  background: linear-gradient(135deg, #13c2c2 0%, #08979c 100%);
  /* 青色渐变 */
}

.scan-dialog-btn-info:hover {
  background: linear-gradient(135deg, #36cfc9 0%, #13c2c2 100%);
}

.scan-dialog-btn-success {
  background: linear-gradient(135deg, #52c41a 0%, #389e0d 100%);
  /* 绿色渐变 */
  min-width: 200px;
  /* 确认提交按钮更宽 */
}

.scan-dialog-btn-success:hover {
  background: linear-gradient(135deg, #73d13d 0%, #52c41a 100%);
}

/* 确认提交按钮的禁用状态：当表格无内容时显示灰色背景并取消悬停效果 */
.scan-dialog-btn-success:disabled {
  background: #6c757d !important;
  /* 灰色背景 */
  cursor: not-allowed;
  opacity: 1;
  /* 保持完全不透明 */
  transform: none !important;
  /* 取消任何变换效果 */
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1) !important;
  /* 简单阴影 */
}

.scan-dialog-btn-success:disabled:hover {
  background: #6c757d !important;
  /* 悬停时保持灰色 */
  transform: none !important;
  /* 取消悬停放大效果 */
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1) !important;
  /* 保持简单阴影 */
}

.scan-dialog-btn-warning {
  background: linear-gradient(135deg, #fa8c16 0%, #d46b08 100%);
  /* 橙色渐变 */
}

.scan-dialog-btn-warning:hover {
  background: linear-gradient(135deg, #ffa940 0%, #fa8c16 100%);
}
</style>
