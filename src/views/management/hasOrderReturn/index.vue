<template>
	<div>
		<!-- 添加标题和图标 -->
		<div class="flex items-center mb-2">
			<n-icon :component="ShoppingOutlined" class="text-2xl text-blue-600 mr-2" />
			<h2 class="text-xl font-bold">有单退库</h2>
		</div>
		
		<!-- 添加统计信息提示 -->
		<div class="text-sm text-gray-600 mb-4">
			涉及退库单数：{{ statisticsData.returnOrderCount }}个，退库货柜数：{{ statisticsData.cabinetCount }}个，退货耗材数：{{ statisticsData.materialCount }}个
		</div>

		<!-- 添加分割线 -->
		<n-divider />

		<!-- 添加步骤组件 -->
		<n-space vertical :size="16" class="mb-6">
			<n-steps :current="getCurrentStepStatus()?.currentStep || 1" :status="getCurrentStepStatus()?.stepStatus || 'process'">
				<n-step title=" " description="选择退库单，点击”开始退库“" />
				<n-step title=" " description="开门取货" />
				<n-step title=" " description="关门" />
				<n-step title=" " description="确认退库" />
			</n-steps>
		</n-space>

		<!-- 添加分段类型的标签页 - 动态生成 -->
		<n-tabs v-model:value="activeTab" type="line" class="mb-4" @update:value="handleTabChange" v-if="returnOrderList.length > 0">
			<n-tab-pane 
				v-for="order in returnOrderList" 
				:key="order.id" 
				:name="order.id" 
				:tab="order.name"
			>
				<div class="mb-4 flex justify-between items-start">
					<div class="text-sm">
						<span class="text-gray-600">退库单号：{{ tabDataMap[order.id]?.orderNo || '' }}</span>
						<span class="text-gray-500 ml-6">生成时间：{{ tabDataMap[order.id]?.time || '' }}</span>
						<span class="text-gray-500 ml-6">退回仓库：{{ warehouseMap[order.id] || '' }}</span>
					</div>
					<n-button type="primary" @click="handleConfirmReturn">开始退库</n-button>
				</div>
			</n-tab-pane>
		</n-tabs>
		
		<!-- 当没有退库单数据时显示提示 -->
		<div v-else class="text-center py-8 text-gray-500">
			<n-empty description="暂无退库单数据" />
		</div>

		<!-- 数据表格 -->
		<n-card>
			
			<n-data-table 
			  :columns="columns" 
              :data="formData.items"
			  :max-height="415"
			  class="fixed-header-table"
			/>
		</n-card>

		<!-- 添加库存加载组件 -->
		<InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />

		<!-- 添加对话框组件 -->
		<HandleDialog
			v-model:visible="dialogVisible"
			:row-data="currentDialogData"
			:warehouse-name="warehouseMap[activeTab]"
			@cancel="handleDialogCancel"
			@confirm="handleDialogConfirm"
			@refresh="handleDialogRefresh"
		/>
	</div>
</template>

<script setup lang="ts">
// 导入所需的组件和API
import { ref, onMounted, onUnmounted } from "vue";
import { ShoppingOutlined } from '@vicons/antd';
import { useMessage } from 'naive-ui'; // 导入消息组件
import type { StepsProps } from 'naive-ui'; // 导入步骤组件类型
import HandleDialog from "./component/dialog.vue"; // 导入对话框组件
import { getHasOrderReturnDetail, consumeOrReturnConsumablesApi } from '~/src/service'; // 导入API函数
import { useSystemStore, useMqttStore, useDeviceStore } from '~/src/store'; // 导入store
import { MQTT_TOPICS } from '@/settings/mqttTopic'; // 导入MQTT主题
import { debounce } from 'lodash'; // 导入防抖函数
import InventoryLoading from '@/components/common/inventory-loading.vue'; // 导入加载组件

// 初始化消息组件和store
const message = useMessage();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
const mqttStore = useMqttStore();

// MQTT和RFID相关状态
const EPCList = ref<string[]>([]); // 存储所有扫描到的EPC标签列表
const inventoryData = ref<Record<string, {
  MAC: string; // 货柜MAC地址
  RFID: string[]; // RFID 卡号列表
  isStopInventory: boolean; // 是否已经停止盘点
}>>({}); // key: 货柜MAC地址
const showModal = ref(false); // 控制加载模态框显示
const currentCount = ref(0); // 当前扫描到的耗材数量

// API数据相关的响应式变量
// 统计信息数据
const statisticsData = ref({
  returnOrderCount: 4,    // 退库单数量
  cabinetCount: 1,        // 退库货柜数
  materialCount: 3        // 退货耗材数
});

// 仓库信息映射（用于动态显示退回仓库）
const warehouseMap = ref<Record<string, string>>({});

// 退库单列表（用于动态生成标签页）
const returnOrderList = ref<Array<{ id: string; name: string }>>([]);

// 动态生成的标签页数据
const tabDataMap = ref<Record<string, any>>({});

// API接口函数
// 获取退库单详情的API函数
const fetchReturnOrderDetail = async (orderNo?: string) => {
  try {
    // 清空现有数据，确保刷新时数据正确
    returnOrderList.value = [];
    tabDataMap.value = {};
    warehouseMap.value = {};
    tabStepStatus.value = {};
    activeTab.value = '';
    formData.value.items = [];
    
    const response = await getHasOrderReturnDetail({ orderNo });
    if (response && response.orders && response.orders.length > 0) {
      // 更新退库单数据
      const orders = response.orders;
      
      // 更新统计信息
      statisticsData.value = {
        returnOrderCount: orders.length,
        cabinetCount: new Set(orders.flatMap(order => 
          order.items.map((item: { cabinet: { name: any; }; }) => item.cabinet?.name || '')
        ).filter(name => name)).size,
        materialCount: orders.reduce((total, order) => 
          total + order.items.reduce((sum: any, item: { number: any; }) => sum + (item.number || 0), 0), 0
        )
      };
      
      // 动态生成标签页数据
      tabDataMap.value = {};
      warehouseMap.value = {};
      returnOrderList.value = [];
      tabStepStatus.value = {};
      
      orders.forEach((order, index) => {
        const tabKey = `退库单${index + 1}`;
        
        // 添加到标签页列表
        returnOrderList.value.push({
          id: tabKey,
          name: tabKey
        });
        
        // 设置标签页数据
        tabDataMap.value[tabKey] = {
          orderNo: order.orderNo,
          orderType: 'hasOrder',
          reason: order.reason || 'other',
          time: order.createAt,
          items: order.items.map((item: { cabinet: { name: any; }; }) => ({
            ...item,
            cabinet: { name: item.cabinet?.name || '未知货柜' }
          }))
        };
        
        // 设置仓库映射
        warehouseMap.value[tabKey] = order.warehouse || '未知仓库';
        
        // 初始化步骤状态
        tabStepStatus.value[tabKey] = {
          currentStep: 1,
          stepStatus: 'process' as StepsProps['status']
        };
      });
      
      // 设置默认激活的标签页为第一个
      if (returnOrderList.value.length > 0) {
        activeTab.value = returnOrderList.value[0].id;
      }
      
      // 更新当前显示的表格数据
      const currentTabData = tabDataMap.value[activeTab.value];
      if (currentTabData) {
        formData.value.items = currentTabData.items;
      }
      
      console.log('退库单数据加载成功:', orders.length, '个退库单');
    } else {
      console.log('未获取到退库单数据，使用默认数据');
    }
  } catch (error) {
    console.error('获取退库单详情失败:', error);
    message.error('获取退库单详情失败');
  }
};

// 初始化数据的函数
const initializeData = async () => {
  await fetchReturnOrderDetail();
};

// 步骤组件相关数据 - 每个标签页独立的步骤状态
const tabStepStatus = ref<Record<string, { currentStep: number; stepStatus: StepsProps['status'] }>>({});

// 获取当前标签页的步骤状态
const getCurrentStepStatus = () => {
  return tabStepStatus.value[activeTab.value as keyof typeof tabStepStatus.value];
};

// 更新当前标签页的步骤状态
const updateCurrentStepStatus = (step: number, status: StepsProps['status']) => {
  const currentTabStatus = tabStepStatus.value[activeTab.value as keyof typeof tabStepStatus.value];
  if (currentTabStatus) {
    currentTabStatus.currentStep = step;
    currentTabStatus.stepStatus = status;
  }
};

// 步骤控制函数已移除，现在使用tabStepStatus进行每个标签页独立的步骤状态管理

// 标签页相关数据
const activeTab = ref(''); // 当前激活的标签页，初始为空



// 定义表单数据类型
interface FormData {
	items: Array<{
		code: string;
		name: string;
		spec: string;
		manufacturer: string;
		brand: string;
		unit: string;
		rfid: string;
		batch: string;
		number: number;
		cabinet?: {
			name: string;
		};
	}>;
}

// 定义记录项类型
interface InboundOrReturnOrderRecordItem {
  id: string;
  key: string;
  index: number;
  user: {
    name: string;
  };
  cabinet: {
    name: string;
  };
  orderNo: string;
  orderType: string;
  reason: string;
  time: string;
}

// 退库原因选项
const reasonOptions = ref([
	{ label: "近效期", value: "nearExpiry" },
	{ label: "已过期", value: "expired" },
	{ label: "其他", value: "other" }
]);

// 初始化表格数据
const formData = ref<FormData>({
	items: []
});

// 当前选中的行数据
const currentRow = ref<InboundOrReturnOrderRecordItem | null>(null);

// 对话框相关状态
const dialogVisible = ref(false);
const currentDialogData = ref<any>({});

// 处理确认退库按钮点击事件
const handleConfirmReturn = () => {
  // 获取当前标签页的数据
  const selectedData = tabDataMap.value[activeTab.value as keyof typeof tabDataMap.value];
  if (selectedData) {
    // 设置对话框数据
    currentDialogData.value = {
      user: selectedData.user,
      orderNo: selectedData.orderNo,
      orderType: selectedData.orderType,
      reason: selectedData.reason,
      time: selectedData.time,
      items: selectedData.items
    };
    
    // 显示对话框
    dialogVisible.value = true;
  }
  
  // 显示确认消息
  message.success(`${activeTab.value}开始退库操作`);
  
  console.log(`${activeTab.value}: 打开退库详情对话框`);
};

// 处理对话框确认事件（步骤切换逻辑）
const handleDialogConfirm = () => {
  // 获取当前标签页的步骤状态
  const currentTabStatus = getCurrentStepStatus();
  
  if (currentTabStatus && currentTabStatus.currentStep === 1) {
    // 步骤1完成，进入finish状态
    updateCurrentStepStatus(1, 'finish');
    
    // 延迟一下，然后步骤2进入process状态
    setTimeout(() => {
      updateCurrentStepStatus(2, 'process');
    }, 300);
    
    console.log(`${activeTab.value}: 步骤1完成，步骤2开始`);
  }
};

// 处理对话框刷新事件 - 重新获取有单退库数据
const handleDialogRefresh = async () => {
	console.log('对话框触发刷新，重新获取有单退库数据');
	try {
		// 重新调用获取有单退库信息的接口
		await fetchReturnOrderDetail();
		message.success('数据刷新成功');
	} catch (error) {
		console.error('刷新数据失败:', error);
		message.error('刷新数据失败');
	}
};

// 处理对话框取消事件
const handleDialogCancel = () => {
  // dialogVisible会通过v-model自动更新，这里只需要清空数据
  currentDialogData.value = {};
};

// 处理标签页切换事件（可选）
const handleTabChange = (value: string) => {
  console.log('切换到标签页:', value);
  // 根据选中的标签页更新表格数据
  const selectedData = tabDataMap.value[value as keyof typeof tabDataMap.value];
  if (selectedData) {
    // 更新表格数据
    formData.value.items = selectedData.items;
    // 更新当前行数据
    currentRow.value = {
      id: selectedData.orderNo,
      key: selectedData.orderNo,
      index: 1,
      user: selectedData.user,
      cabinet: selectedData.items[0]?.cabinet || { name: '' },
      orderNo: selectedData.orderNo,
      orderType: selectedData.orderType,
      reason: selectedData.reason,
      time: selectedData.time
    } as InboundOrReturnOrderRecordItem;
    console.log('已切换到', value, '的数据:', selectedData);
    console.log('表格数据已更新，当前商品数量:', formData.value.items.length);
  } else {
    console.error('未找到标签页数据:', value);
  }
};

// 定义表格列
const columns = [
	{
		title: '序号',
		key: 'index',
		render: (row: any, index: number) => index + 1
	},
	{
		title: '耗材子编码',
		key: 'code'
	},
	{
		title: '耗材名称',
		key: 'name'
	},
	{
		title: '规格型号',
		key: 'spec'
	},
	{
		title: '生产厂家',
		key: 'manufacturer'
	},
	{
		title: '品牌',
		key: 'brand'
	},
	{
		title: '单位',
		key: 'unit'
	},
	{
		title: '唯一码',
		key: 'rfid'
	},
	{
		title: '批号',
		key: 'batch'
	},
	{
		title: '退库数量',
		key: 'number'
	}
];

// 防抖处理函数，用于处理RFID扫描结果
const debouncedProcess = debounce(async (MAC) => {
  if (!inventoryData.value[MAC]) return;

  try {
    inventoryData.value[MAC].isStopInventory = true; // 标记停止盘点
    const cabinetID = deviceStore.getDeviceBymac(MAC)?.id;

    if (!cabinetID) {
      message.error(`未找到对应的货柜ID`);
      return;
    }

    // 调用API获取耗材详细信息
    const { data } = await consumeOrReturnConsumablesApi({
      cabinetID,
      dataList: inventoryData.value[MAC].RFID, // 传递扫描到的RFID列表
    });

    // 如果API返回了耗材列表，处理数据
    if (data?.takeList) {
      // 将API返回的数据转换为表格需要的格式
      const _rs = data.takeList.map((item: any) => {
        return {
          rfid: item.rfid,
          id: item.id,
          number: 1,
          name: item.name,
          code: item.code,
          spec: item.spec,
          batch: item.batch,
          manufacture: item.manufacture,
          unit: item.unit,
          brand: item.brand,
          cabinetID: deviceStore.getDeviceBymac(MAC).id!,
          cabinet: { name: deviceStore.getDeviceBymac(MAC)?.name || '未知货柜' }
        }
      });
      
      // 更新当前标签页的表格数据
      const currentTabData = tabDataMap.value[activeTab.value];
      if (currentTabData) {
        // 将实时扫描的数据合并到当前标签页数据中
        _rs.forEach(newItem => {
          const existingIndex = currentTabData.items.findIndex((item: { rfid: any; }) => item.rfid === newItem.rfid);
          if (existingIndex === -1) {
            currentTabData.items.push(newItem);
          }
        });
        // 更新表格显示
        formData.value.items = [...currentTabData.items];
      }
    }
  } catch (e) {
    console.error("处理失败:", e);
  } finally {
    // 重置状态，准备下一次扫描
    inventoryData.value[MAC].isStopInventory = false;
    showModal.value = false;
    currentCount.value = 0;
    EPCList.value = [];
    inventoryData.value[MAC].RFID = []; // 仅清空当前货柜的RFID
    debouncedProcess.cancel();
  }
}, 3000); // 3秒防抖，避免频繁调用API

// 处理MQTT消息监听 - 已移至子组件dialog.vue中实现
// function handleMqttMessage() {
//   // 订阅RFID标签消息，当用户取出耗材时，RFID读取器会发送标签信息
//   mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
//     if (systemStore.inventoryType === 'outbound') { // 确认当前是退库模式
//       const { EPC: rawEPC, IP: MAC } = payload;
//       // 处理EPC数据格式
//       const EPC = rawEPC
//         .replace(/\s+/g, '')  // 去除所有空格
//         .replace(/0{2}$/, '') // 去除前后导零
//         .padStart(18, '0'); // 补充前导零到16位长度

//       // 避免重复添加同一个EPC
//       if (EPCList.value.includes(EPC)) {
//         return
//       }
//       // 添加到EPC列表并更新计数
//       EPCList.value.push(EPC)
//       currentCount.value++

//       // 显示加载模态框
//       if (!showModal.value && EPCList.value.length > 0) {
//         showModal.value = true;
//       }
//       // 将RFID信息保存到对应货柜的数据中
//       if (inventoryData.value && inventoryData.value[MAC] && !inventoryData.value[MAC].RFID.includes(EPC)) {
//         inventoryData.value[MAC].RFID.push(EPC);
//       }
//       else {
//         // 如果该货柜的数据不存在，初始化一个
//         if (!inventoryData.value[MAC]) {
//           inventoryData.value[MAC] = {
//             MAC,
//             RFID: [EPC],
//             isStopInventory: false,
//           };
//         }
//       }
//     }
//   })

//   // 订阅盘点结果消息，当RFID读取器完成一轮扫描后会发送此消息
//   mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
//     const { ReaderId: MAC } = payload;
//     console.log("有单退库结果：", payload);
//     // 如果当前没有停止盘点，则处理扫描结果
//     if (inventoryData.value[MAC]?.isStopInventory === false) {
//       debouncedProcess(MAC); // 调用防抖函数处理扫描结果
//     }
//   })
// }


      
//       // 同时更新当前标签页的表格数据
//       const currentTabData = tabDataMap.value[activeTab.value];
//       if (currentTabData) {
//         // 将实时扫描的数据合并到当前标签页数据中
//         _rs.forEach(newItem => {
//           const existingIndex = currentTabData.items.findIndex((item: { rfid: any; }) => item.rfid === newItem.rfid);
//           if (existingIndex === -1) {
//             currentTabData.items.push(newItem);
//           }
//         });
//         // 更新表格显示
//         formData.value.items = [...currentTabData.items];
//       }
//     }
//   } catch (e) {
//     console.error("处理失败:", e);
//   } finally {
//     // 重置状态，准备下一次扫描
//     inventoryData.value[MAC].isStopInventory = false;
//     showModal.value = false;
//     currentCount.value = 0;
//     EPCList.value = [];
//     inventoryData.value[MAC].RFID = []; // 仅清空当前货柜的RFID
//     debouncedProcess.cancel();
//   }
// }, 3000); // 3秒防抖，避免频繁调用API

// 组件挂载时的初始化
onMounted(async () => {
  console.log('父组件已挂载，开始初始化数据');
  // 设置库存类型为出库
  systemStore.updateInventoryType("outbound");
  // 不再初始化MQTT监听，已移至子组件dialog.vue中实现
  // handleMqttMessage();
  // 初始化API数据
  await initializeData();
  console.log('数据初始化完成，当前显示退库单1的数据');
});

// 组件卸载时清理
onUnmounted(() => {
  systemStore.updateInventoryType("other");
  // 不再需要清理MQTT订阅，已移至子组件dialog.vue中实现
});
</script>

<style>
/* 确保表格样式正确 */
.fixed-header-table .n-data-table-thead {
	position: sticky;
	top: 0;
	z-index: 1;
}
</style>
