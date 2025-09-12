<template>
  <div class="flex h-screen flex-col">
    <h1 class="text-xl font-bold mb-4">上架入库</h1>
    <div class="flex justify-between items-center mb-4">
      <h2 class="text-sm text-gray-400 flex-1">
        上架涉及订单数：{{ orders?.length }}个，上架货柜数：{{ cabinet.number }}个，上架耗材数：{{
          Object.values(inboundData).reduce((total, item) => total + item.list.length, 0) || 0
        }}个
      </h2>
      <open-order :class="['fixed', 'right-4', 'z-10', showScannerInput ? 'top-11' : 'top-19']" />
      <div class="flex gap-2" style="width: 40%">
        <n-input
          v-if="showScannerInput"
          ref="inputRef"
          v-model:value.trim="searchBarcode"
          placeholder="请输入院内码或条形码"
          clearable
          class="flex-1"
          @keyup.enter="handleSearch"
          @focus="handleInputFocus"
          @blur="handleInputBlur"
        />
        <n-button v-if="showScannerInput" type="primary" @click="handleSearch">添加</n-button>
        <!--  -->
        <n-button
          type="primary"
          :style="!showScannerInput ? { marginLeft: '25vw' } : {}"
          @click="handleUpdate"
          @keydown.enter.prevent
        >
          同步更新
        </n-button>
      </div>
    </div>

    <div v-show="orders?.length === 0">
      <!-- 更新按钮 -->

      <p class="text-center text-2xl text-gray-400">暂无订单数据...</p>
    </div>

    <!-- 设置固定高度的容器，让左右两边都有相同的高度约束 -->
    <div class="flex h-full">
      <!-- 左边：待上架订单名称列表 -->
      <!-- 修改此处宽度类 -->
      <div class="w-1/5 p-4 rounded border border-gray-300 dark:border-gray-700 overflow-y-auto h-full">
        <ul>
          <li
            v-for="(order, index) in orders"
            :key="index"
            class="p-2 hover:bg-gray-100 dark:hover:bg-[#3C3C3C] cursor-pointer border-b border-gray-300 dark:border-gray-600"
            style="
              font-size: 16px;
              text-align: center;
              width: 100%;
              padding-bottom: 4px;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            "
            @click="handleSelectedOrder(order)"
          >
            {{ order.orderNo }}
          </li>
        </ul>
      </div>
      <!-- 右边：待上架订单具体详情 -->
      <!-- 修改此处宽度类，添加固定高度约束 -->
      <div class="w-4/5 rounded border border-gray-300 dark:border-gray-700 p-4 flex flex-col justify-between h-full">
        <!-- 内容区域，设置flex-1让其占据剩余空间 -->
        <div class="flex-1 overflow-y-auto">
          <n-collapse v-model:expanded-names="activeOrder" accordion>
            <n-collapse-item
              v-for="(order, orderIndex) in orders"
              :key="orderIndex"
              :title="order.orderNo"
              :name="order.orderNo"
              :title-style="{ fontSize: '18px' }"
            >
              <template #header-extra>
                <div class="flex flex-col items-end">
                  <span class="text-gray-500 text-xs">已上架 / 待上架总数量</span>
                  <span class="text-blue-600">{{ order.shelfedNumber }} / {{ order.number }}</span>
                </div>
              </template>

              <n-collapse v-model:value="activeItem" accordion>
                <n-collapse-item
                  v-for="(child, childIndex) in order.children"
                  :key="childIndex"
                  :title="child.name"
                  :name="childIndex"
                >
                  <template #header>
                    {{ child.name }}
                  </template>
                  <template #header-extra>
                    <div class="flex flex-col items-end">
                      <span class="text-gray-500 text-xs">已上架 / 待上架总数量</span>
                      <span class="text-blue-600">{{ child.shelfedNumber }} / {{ child.number }}</span>
                    </div>
                  </template>

                  <n-collapse accordion>
                    <n-collapse-item v-for="(item, itemIndex) in child.children" :key="itemIndex" :title="item.rfid">
                      <template #header-extra>
                        <span class="text-blue-600">{{ item.isShelfed === true ? item.number : '' }}</span>
                      </template>
                      <div class="grid grid-cols-4 gap-4 p-2">
                        <div>
                          <strong>名称:</strong>
                          {{ item.name }}
                        </div>
                        <div>
                          <strong>批号:</strong>
                          {{ item.batch }}
                        </div>
                        <div>
                          <strong>生产日期:</strong>
                          {{ item.productionDate }}
                        </div>
                        <div>
                          <strong>失效日期:</strong>
                          {{ item.expiryDate }}
                        </div>
                      </div>
                    </n-collapse-item>
                  </n-collapse>
                </n-collapse-item>
              </n-collapse>
            </n-collapse-item>
          </n-collapse>
        </div>
        <!-- 修改此处样式，让按钮居中并位于底部 -->
        <div class="mt-3 flex justify-center items-center h-3">
          <n-button type="primary" @click="confirmShelving">确认上架</n-button>
        </div>
      </div>
    </div>
    <!-- 添加弹窗组件 -->
    <warning-dialog :error-tags="errorTags" @confirm="handleErrorConfirm" />
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
    <!-- 新增加载弹窗 -->
    <div v-if="isSubmitting" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="p-6 rounded-lg flex items-center space-x-3 bg-white dark:bg-gray-800">
        <n-spin size="medium" />
        <span class="text-lg">正在处理上架订单...请稍候</span>
      </div>
    </div>
    <!-- 添加订单加载提示 -->
    <div v-if="isFetchingOrders" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="p-6 rounded-lg flex items-center space-x-3 bg-white dark:bg-gray-800">
        <n-spin size="medium" />
        <span class="text-lg">正在加载订单数据，请稍候...</span>
      </div>
    </div>
    <!-- 新增：耗材查询加载弹窗 -->
    <div v-if="isQueryingStock" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="p-6 rounded-lg flex items-center space-x-3 bg-white dark:bg-gray-800">
        <n-spin size="medium" />
        <span class="text-lg">正在查询耗材信息，请稍候...</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { NButton, useMessage, NSpin } from 'naive-ui';
import dayjs from 'dayjs';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '@/store';
import {
  getConsumeOrReturnConsumablesByBarcodeApi,
  getWarehousingOrderApi,
  hasOrderInboundApi,
  queryStock
} from '@/service/api';
import type { ApiWarehousingOrder } from '@/typings/stock'; // 新增类型导入
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import type { ManagementSingle } from '@/typings/stock.d';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { TranscodingUtils } from '~/src/utils/transcoding';
import WarningDialog from './components/warningDialog.vue'; // 新增导入

interface OrderInboundData {
  orderNumber: number;
  list: ManagementSingle.Consumable[];
}

const deviceStore = useDeviceStore();
const authStore = useAuthStore();
const mqttStore = useMqttStore();
const message = useMessage();
const systemStore = useSystemStore();

// 模拟待上架订单数据
const orders = ref<Array<any>>();
const EPCList = ref<string[]>([]); // 新增EPC列表
const cabinet = ref<{ number: number; cabinetlist: Array<string> }>({
  number: 0, // 货柜数
  cabinetlist: [] // 货柜列表
}); // 上架货柜数

const inboundData = ref<Record<string, OrderInboundData>>({});
const cabinetList = ref(deviceStore.getDevicesObj); // 新增货柜列表
const rfidMap = ref(new Map());
// 异常标签
const errorTags = ref<{ RFID: string; CabinetName: string }[]>([]);
const showModal = ref(false);
const currentCount = ref(0);
// 新增加载状态变量
const isSubmitting = ref(false);
// 添加订单加载状态变量
const isFetchingOrders = ref(false);
// 新增：queryStock接口加载状态
const isQueryingStock = ref(false);
// 添加防抖控制变量
const lastWarningTime = ref(0);
const isDuplicateScan = ref(false); // 添加重复扫描标志
// 修改类型定义
const activeOrder = ref<string[]>(); // 严格使用字符串类型匹配订单号
const activeItem = ref<number>(); // 使用数字类型匹配子项索引
const selectedOrder = ref<ApiWarehousingOrder.Datum>(); // 选中的订单
const showScannerInput = computed(() => {
  return systemStore.systemSettings?.inventoryCountingMethod === 'scanner';
});
const searchBarcode = ref('');
const scanBuffer = ref(''); // 扫码缓冲区
const isInputFocused = ref(false);
const inputRef = ref<HTMLInputElement>();

function handleSelectedOrder(order: ApiWarehousingOrder.Datum) {
  selectedOrder.value = order;
  // 设置第一层激活项
  activeOrder.value = [order.orderNo];
  // 设置第二层默认展开第一个子项
  activeItem.value = 0;
}

async function confirmShelving() {
  // 新增状态控制
  isSubmitting.value = true;
  try {
    const pendingOrders: string[] = [];

    // 先过滤掉未完成的订单
    const validEntries = Object.entries(inboundData.value).filter(([orderNo, data]) => {
      const isValid = data.list.length >= data.orderNumber;
      if (!isValid) {
        pendingOrders.push(orderNo);
      }
      return isValid;
    });
    console.log('validEntries', validEntries, inboundData.value, pendingOrders);

    if (validEntries.length === 0) {
      message.error('待上架单中耗材未全部入库，该单据的耗材暂时不能入库上架');
      return;
    }

    if (!authStore.userInfo.userId) {
      message.error('获取用户信息失败，请先登录');
      return;
    }

    const allItems = validEntries.flatMap(([_, data]) => data.list);

    const {
      data,
      error,
      message: msg
    } = await hasOrderInboundApi({
      userID: Number(authStore.userInfo.userId),
      type: 'hasOrder',
      timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      items: allItems
    });

    if (error) return;

    if (data) {
      // 处理未完成的订单
      if (pendingOrders.length > 0) {
        message.warning(`${pendingOrders.join(', ')} 待上架入库单上的耗材未全部入库，上述单据的耗材暂时不能入库上架`);
        // 移除未完成的条目
        pendingOrders.forEach(orderNo => {
          delete inboundData.value[orderNo];
        });
      }

      message.success(`${msg}`);
      // 仅清空已提交的数据
      validEntries.forEach(([orderNo]) => {
        delete inboundData.value[orderNo];
      });

      // 其他清理逻辑保持不变
      cabinet.value.number = 0;
      cabinet.value.cabinetlist = [];
      orders.value = [];
      EPCList.value = [];
    }

    await fetchOrders('Get');
  } finally {
    // 确保无论成功失败都关闭弹窗
    isSubmitting.value = false;
  }
}

function handleErrorConfirm() {
  errorTags.value = [];
}

// 获取待上架订单数据
async function fetchOrders(type?: 'Get' | 'Update') {
  isFetchingOrders.value = true; // 开始加载
  try {
    const { data, error } = await getWarehousingOrderApi(type || 'Get');
    // 确保数据结构正确
    if (error) {
      console.log(error);
      orders.value = [];
      return;
    }
    // 将数据处理逻辑移至try块内部
    orders.value = data || [];
    // 创建RFID到耗材的映射加速查找
    rfidMap.value = new Map(
      orders.value!.flatMap((order: ApiWarehousingOrder.Datum) =>
        order.children.flatMap((child: ApiWarehousingOrder.DatumChild) =>
          child.children.map(item => [item.rfid, { order, child, item }])
        )
      )
    );
  } finally {
    isFetchingOrders.value = false; // 无论成功失败都关闭加载
  }
}
// 处理标签数据
function handleTagData(tagData: any) {
  console.log('收到标签数据:', tagData.EPC);

  // 安全检查：确保 rfidMap 已初始化
  if (!rfidMap.value) {
    console.warn('rfidMap 未初始化，跳过标签处理');
    return;
  }

  const matched = rfidMap.value.get(tagData.EPC);

  if (matched) {
    const { order, child, item } = matched;
    // 原子操作更新各级数量
    order.shelfedNumber = (order.shelfedNumber || 0) + 1;
    child.shelfedNumber = (child.shelfedNumber || 0) + 1;
    item.isShelfed = true;

    // 获取货柜ID（根据IP地址匹配）
    const cabinetID = cabinetList.value[tagData.IP]?.id;

    // 构造入库数据
    const consumable: ManagementSingle.Consumable = {
      rfid: tagData.EPC,
      cabinetID,
      name: item.name,
      batch: item.batch,
      code: item.code,
      spec: item.spec,
      brand: item.brand,
      manufacturer: item.manufacturer,
      productionDate: item.productionDate,
      expiryDate: item.expiryDate,
      number: 1, // 每个EPC对应1个耗材
      unit: null,
      price: null
    };

    if (!inboundData.value[order.orderNo]) {
      inboundData.value[order.orderNo] = {
        orderNumber: order.number,
        list: []
      };
    }
    inboundData.value[order.orderNo].list.push(consumable);
  } else {
    errorTags.value.push({ RFID: tagData.EPC, CabinetName: cabinetList.value[tagData.IP]?.name });
  }

  // 更新货柜计数
  if (!cabinet.value.cabinetlist.includes(tagData.IP)) {
    cabinet.value.cabinetlist.push(tagData.IP);
    cabinet.value.number++;
  }
}

// 订阅MQTT消息
function subscribeMQTT() {
  // 订阅主题
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, payload => {
    const EPC = payload.EPC.replace(/\s+/g, ''); // 去除所有空格

    if (EPC && !EPCList.value.includes(EPC)) {
      EPCList.value.push(EPC);
      currentCount.value++;
      // if (!showModal.value && EPCList.value.length > 0) {
      //   showModal.value = true;
      // }
      const decodedEPC =
        systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID'
          ? TranscodingUtils.asciiToString(EPC)
          : EPC;
      handleTagData({ ...payload, EPC: decodedEPC }); // 改为调用封装后的方法
    }
  });

  // 停止盘点
  // // 监听停止盘点消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, async payload => {
    // 增加存在性检查
    const { ReaderId: MAC, IsStopped = '' } = payload;
    if (IsStopped !== '' && IsStopped === false) {
      showModal.value = false;
      currentCount.value = 0;
    } else if (IsStopped === true) {
      message.warning(`盘点被中断，有可能是因为柜门被打开！`);
      showModal.value = false;
      currentCount.value = 0;
    } else {
      // 开始盘点
      // 显示加载框
      message.info(`准备开始盘点...`);
      showModal.value = true;
      currentCount.value = 0;
    }
  });
}

// 新增：模拟queryStock接口的方法
// const mockQueryStock = (barcode: string) => {

//   // 查找匹配的RFID数据
//   const matched = rfidMap.value.get(barcode);

//   if (!matched) {
//     console.log('return matched', matched);
//     return {
//       data: {
//         items: [{
//           "orderNo": "PO202508001",
//           "name": "高值耗材演示商品",
//           "code": "00002-0201",
//           "rfid": "202405212327000201",
//           "spec": "TEST-2",
//           "batch": "2024052102",
//           "productionDate": "2024-05-02",
//           "expiryDate": "2031-05-04",
//           "manufacturer": "待补充",
//           "brand": "待补充",
//           "unit": "个",
//           "quantity": 1,
//           "createTime": "2025-08-28T04:54:18.688Z"
//         }]
//       },
//       msg: "success",
//       status: 200
//     };
//   }

//   // 如果找到匹配的RFID，返回相应数据
//   return {
//     data: {
//       items: {
//         data: [matched]
//       }
//     },
//     msg: "success",
//     status: 200
//   };
// };

// 修改为异步函数并添加1秒延迟
// const mockQueryStock = async (barcode: string): Promise<{ data: any, msg: string, status: number }> => {
//   // 1秒延迟
//   await new Promise(resolve => setTimeout(resolve, 1000));

//   // 查找匹配的RFID数据
//   const matched = rfidMap.value.get(barcode);
//   console.log('return matched', matched);

//   if (!matched) {
//     return {
//       data: {
//         items: [{
//           "orderNo": "PO202508001",
//           "name": "高值耗材演示商品",
//           "code": "00002-0201",
//           "rfid": "202405212327000201",
//           "spec": "TEST-2",
//           "batch": "2024052102",
//           "productionDate": "2024-05-02",
//           "expiryDate": "2031-05-04",
//           "manufacturer": "待补充",
//           "brand": "待补充",
//           "unit": "个",
//           "quantity": 1,
//           "createTime": "2025-08-28T04:54:18.688Z"
//         }]
//       },
//       msg: "success",
//       status: 200
//     };
//   }

//   // 如果找到匹配的RFID，返回相应数据
//   return {
//     data: {
//       items: {
//         data: [matched]
//       }
//     },
//     msg: "success",
//     status: 200
//   };
// };

// 扫码有单入库
async function handleSearch() {
  if (!searchBarcode.value) {
    message.error('请输入院内码或条形码');
    return;
  }
  // 耗材报数据
  let consumablePackage: Array<any> | null = null;
  // 新增自动清空逻辑
  const currentBarcode = searchBarcode.value;
  let consumablePackagefidList = []; // 耗材包中的数组
  searchBarcode.value = ''; // 清空输入框以便下次扫码

  // 先判断这个标签是都再待上架单里
  if (!rfidMap.value) {
    message.error('系统未初始化完成，请稍后重试');
    return;
  }
  const matched = rfidMap.value.get(currentBarcode);

  if (!matched) {
    // message.error('该标签不在待上架单里，无法入库！')
    // message.info("该标签不在待上架单里，正在查询该耗材是否为耗材包...")
    // console.log('查询', matched);

    isQueryingStock.value = true;
    try {
      const { data: stockData } = (await queryStock(currentBarcode)) as { data: { items: { data: any[] } } };
      // await mockQueryStock(currentBarcode) as unknown as { data: { items: { data: any[] } } };
      //
      console.log('stockData', stockData);
      if (stockData && Array.isArray(stockData.items) && stockData.items.length > 0) {
        // 耗材包数据
        consumablePackage = stockData.items;
        // 并将数组对象中rfid提取出来
        consumablePackagefidList = consumablePackage.map(item => item.rfid);
      } else {
        message.error('该标签不在待上架单里，无法入库！');
        return;
      }
    } finally {
      isQueryingStock.value = false;
    }
  }

  const { data } = await getConsumeOrReturnConsumablesByBarcodeApi({
    dataList: consumablePackage ? [currentBarcode] : consumablePackagefidList
  });

  if (data) {
    if (data.takeList.length > 0) {
      message.warning(`下述耗材已在其他货柜入库，无需再次入库:${data.takeList.forEach(item => item.rfid)}`);
    } else if (data.returnList.length > 0) {
      message.warning('该耗材已在其他货柜出库，无需再次入库！');
    } else if (data.errorData.length > 0) {
      message.warning('耗材异常！');
    } else {
      // 新增耗材包逻辑
      if (consumablePackage) {
        // 耗材包
        let successCount = 0;
        let failCount = 0;
        const failedRfids = [];

        for (const item of consumablePackage) {
          if (!rfidMap.value) {
            message.error('系统未初始化完成，请稍后重试');
            return;
          }
          const matched = rfidMap.value.get(item.rfid);
          if (matched) {
            const isAdd = searchRfidInOrders(matched, item.rfid);
            if (isAdd) {
              successCount++;
            }
          } else {
            // 收集失败信息，不直接弹出提示
            failCount++;
            failedRfids.push(item.rfid);
          }
        }

        // 循环结束后统一显示提示
        if (failCount > 0) {
          message.warning(`耗材包中共有${failCount}个RFID不在待上架单里，无法入库：${failedRfids.join(', ')}`);
        }
        if (successCount > 0) {
          message.success(`已成功添加${successCount}个耗材`);
        }
      } else {
        // 单个耗材
        searchRfidInOrders(matched, currentBarcode);
        // 添加条件判断，仅当非重复扫描时显示成功提示
        if (!isDuplicateScan.value) {
          message.success('已成功添加该耗材');
        }
        isDuplicateScan.value = false; // 重置标志
      }
    }

    function searchRfidInOrders(matched: any, rfid: string) {
      const { order, child, item } = matched;
      if (item.isShelfed && item.isShelfed === true) {
        const now = Date.now();
        // 检查是否在1秒内已显示过警告
        if (now - lastWarningTime.value > 1000) {
          message.warning('该耗材已添加，无需再次入库！');
          lastWarningTime.value = now;
          isDuplicateScan.value = true; // 设置重复扫描标志
        }
        return false;
      }
      // 原子操作更新各级数量
      order.shelfedNumber = (order.shelfedNumber || 0) + 1;
      child.shelfedNumber = (child.shelfedNumber || 0) + 1;
      item.isShelfed = true;

      // 获取主柜货架IP地址，获取货柜组第一个
      const cabinetID = deviceStore.getMainCabinet?.id || Object.values(deviceStore.getDevicesObj)[0]?.id || 0; // cabinetList.value[tagData.IP]?.id;

      // 构造入库数据
      const consumable: ManagementSingle.Consumable = {
        rfid,
        cabinetID,
        name: item.name,
        batch: item.batch,
        code: item.code,
        spec: item.spec,
        brand: item.brand,
        manufacturer: item.manufacturer,
        productionDate: item.productionDate,
        expiryDate: item.expiryDate,
        number: 1, // 每个EPC对应1个耗材
        unit: null,
        price: null
      };
      if (!inboundData.value[order.orderNo]) {
        inboundData.value[order.orderNo] = {
          orderNumber: order.number,
          list: []
        };
      }
      inboundData.value[order.orderNo].list.push(consumable);

      return true;
    }
  }
}

// 全局扫码监听方法
const handleGlobalKeydown = (e: KeyboardEvent) => {
  if (!isInputFocused.value) {
    // 仅在非聚焦状态处理扫码枪输入
    if (e.key === 'Enter') {
      if (scanBuffer.value.length > 0) {
        searchBarcode.value = scanBuffer.value;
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

const handleInputBlur = () => {
  isInputFocused.value = false;
  // 设置只读属性阻止软件盘弹出
  if (inputRef.value) {
    inputRef.value.readOnly = true;
    // 触发虚拟键盘隐藏（Android/iOS通用方案）
    inputRef.value.blur();
  }
};

onMounted(async () => {
  systemStore.updateInventoryType('inbound');
  // 清空数据
  inboundData.value = {};
  cabinet.value.number = 0;
  cabinet.value.cabinetlist = [];
  orders.value = [];
  EPCList.value = [];
  await fetchOrders('Get');
  // showModal.value = false;
  if (showScannerInput.value) {
    // 扫码
    window.addEventListener('keydown', handleGlobalKeydown);
    handleInputBlur();
  } else {
    subscribeMQTT();
  }
});

function handleUpdate() {
  fetchOrders('Update');
}

onUnmounted(() => {
  if (showScannerInput.value) {
    window.removeEventListener('keydown', handleGlobalKeydown);
  } else {
    mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  }
  systemStore.updateInventoryType('other');
  inboundData.value = {};
});
</script>

<style scoped>
.h-screen {
  height: 85vh;
}
</style>
