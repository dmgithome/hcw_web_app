<template>
	<n-modal :show="visible" @update:show="handleCancel" preset="card" closable style="width: 80%;height: 45rem; margin: 0 auto;">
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
					<strong>退库人:</strong> {{ userName || rowData.user?.name || '' }}
				</div>
				<div>
					<strong>退库单号:</strong> {{ rowData.orderNo || '' }}
				</div>
				<div>
					<strong>退库类型:</strong> {{ rowData.orderType === 'hasOrder' ? '有单退库' : '无单退库' }}
				</div>
				<div>
					<strong>退库原因:</strong> 
					<n-select 
						v-model:value="selectedReason" 
						:options="reasonOptions" 
						placeholder="请选择退库原因"
						style="width: 150px;"
					/>
				</div>
			</div>
			<div class="grid grid-cols-1 gap-4 mt-4 mb-4">
				<div>
					<strong>退库时间:</strong> {{ rowData.time || '' }}
				</div>
			</div>
			<n-data-table 
			  :columns="columns" 
			  :data="formData.items" 
			  :max-height="415"
			  class="fixed-header-table"
			/>
			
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
import { ref, watch, toRefs, h, computed, onMounted, onUnmounted } from "vue";
import { ShoppingOutlined } from '@vicons/antd';
import { useMessage, NButton } from 'naive-ui'; // 导入消息组件和按钮组件
import { submitHasOrderReturnApi, consumeOrReturnConsumablesApi } from '~/src/service'; // 导入API函数
import { useAuthStore, useMqttStore, useSystemStore, useDeviceStore } from '@/store'; // 导入store
import { MQTT_TOPICS } from '@/settings/mqttTopic'; // 导入MQTT主题
import { debounce } from 'lodash'; // 导入防抖函数
import type { ManagementOutbound } from '@/typings/stock'; // 导入类型定义

// 初始化消息组件
const message = useMessage();

// 初始化store
const authStore = useAuthStore();
const mqttStore = useMqttStore(); // MQTT状态管理，用于订阅和取消订阅MQTT主题
const systemStore = useSystemStore(); // 系统状态管理，用于获取当前库存类型
const deviceStore = useDeviceStore(); // 设备状态管理，用于获取货柜信息

// 获取用户信息
const userId = computed(() => authStore.userInfo?.userId);
const userName = computed(() => authStore.userInfo?.userName);

// MQTT和RFID相关状态
const EPCList = ref<string[]>([]); // 存储所有扫描到的EPC标签列表
const inventoryData = ref<Record<string, {
  MAC: string; // 货柜MAC地址
  RFID: string[]; // RFID 卡号列表
  isStopInventory: boolean; // 是否已经停止盘点
}>>({}); // key: 货柜MAC地址
const currentCount = ref(0); // 当前扫描到的耗材数量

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

// 定义props接口
const props = defineProps<{
	visible: boolean;
	rowData: Record<string, any>;
	warehouseName?: string; // 仓库名称
	formData?: any; // 表单数据
}>();

// 解构props以便在模板中使用
const { visible, rowData } = toRefs(props);

// 定义emit事件
// 注意：每个事件都需要明确声明其参数类型
const emit = defineEmits<{
	(e: "update:visible", value: boolean): void;
	(e: "submit", payload: FormData): void;
	(e: "cancel"): void;
	// 修复：为 confirm 事件添加参数类型，接收退库单数据
	(e: "confirm", data: ManagementOutbound.HasOrderReturnParams): void;
	(e: "refresh"): void; // 新增刷新事件
}>();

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

// 选中的退库原因
const selectedReason = ref('');

// 选中的退库项目
const selectedItems = ref<any[]>([]);

// 生成退库单号
const generateOrderNo = () => {
	const now = new Date();
	const timestamp = now.getTime();
	return `RET${timestamp}`;
};

// 获取退库原因标签的方法
const getReasonLabel = (reason: string) => {
	const option = reasonOptions.value.find(opt => opt.value === reason);
	return option?.label || '其他';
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
		errors.push(`数据数量不一致：对话框中有${formData.value.items.length}条记录，父组件中有${parentItems.length}条记录`);
	}
	
	// 遍历子组件表格中的每一项，与父组件数据进行比对
	formData.value.items.forEach((childItem, index) => {
		// 在父组件数据中查找对应的耗材（优先通过RFID匹配，其次通过编码）
		const parentItem = parentItems.find((item: any) => 
			item.rfid === childItem.rfid
		) || parentItems.find((item: any) => 
			item.code === childItem.code
		);
		
		if (!parentItem) {
			const errorMsg = `第${index + 1}行：耗材"${childItem.name}"(编码:${childItem.code})在退库单中不存在`;
			errors.push(errorMsg);
			analysisResult.missingItems.push(errorMsg);
			return;
		}
		
		// 比对退库货柜
		if (childItem.cabinet?.name !== parentItem.cabinet?.name) {
			const errorMsg = `第${index + 1}行：退库货柜不一致，期望"${parentItem.cabinet?.name}"，实际"${childItem.cabinet?.name}"`;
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
		const childItem = formData.value.items.find(item => 
			item.rfid === parentItem.rfid || item.code === parentItem.code
		);
		
		if (!childItem) {
			const errorMsg = `退库单中的耗材"${parentItem.name}"(编码:${parentItem.code})在对话框中缺失`;
			errors.push(errorMsg);
			analysisResult.missingItems.push(errorMsg);
		}
	});
	
	return { errors, analysisResult };
};

/**
 * 处理确认退库按钮点击事件
 * 该函数负责验证表单数据、比对MQTT扫描数据与退库单数据、提交退库单
 * 验证流程：
 * 1. 检查是否选择了退库原因
 * 2. 检查是否有要退库的耗材
 * 3. 比对MQTT扫描数据与退库单数据是否一致
 * 4. 如果数据一致，则提交退库单
 * 5. 如果数据不一致，则显示详细的错误信息
 */
const handleConfirmReturn = async () => {
	try {
		// 验证表单数据
		if (!selectedReason.value) {
			message.error('请选择退库原因');
			return;
		}

		if (formData.value.items.length === 0) {
			message.error('请选择要退库的耗材');
			return;
		}

		// 设置选中的项目为当前表格数据
		selectedItems.value = formData.value.items;

		// 进行数据比对
		const { errors: compareErrors, analysisResult } = compareData();
		if (compareErrors.length > 0) {
			// 分析错误类型并生成详细的错误提示
			let errorMessage = '数据比对失败，发现以下问题：\n\n';
			
			if (analysisResult.quantityErrors.length > 0) {
				errorMessage += '【数量不一致】\n' + analysisResult.quantityErrors.join('\n') + '\n\n';
			}
			
			if (analysisResult.codeErrors.length > 0) {
				errorMessage += '【耗材子编码不一致】\n' + analysisResult.codeErrors.join('\n') + '\n\n';
			}
			
			if (analysisResult.cabinetErrors.length > 0) {
				errorMessage += '【货柜信息不一致】\n' + analysisResult.cabinetErrors.join('\n') + '\n\n';
			}
			
			if (analysisResult.missingItems.length > 0) {
				errorMessage += '【缺失或多余的耗材】\n' + analysisResult.missingItems.join('\n') + '\n\n';
			}
			
			errorMessage += '请检查RFID扫描结果，确保与退库单信息完全一致后再提交。';
			
			message.error(errorMessage, {
				duration: 10000, // 延长显示时间以便用户阅读
			});
			return;
		}

		// 调用实际的API接口提交有单退库
		// 构建符合 HasOrderReturnParams 类型的数据结构
		const returnOrderData = {
			userID: Number(userId.value), // 退库人ID
			type: 'hasOrder', // 退库类型，hasOrder-有单
			orderNo: generateOrderNo(), // 退库单号
			// 将所有选中的项目转换为符合 HasOrderReturnParams.items 格式的数组
			items: selectedItems.value.map(item => ({
				id: Number(item.id || 0), // 确保 id 是数字类型
				rfid: item.rfid || '', // 耗材唯一码
				number: Number(item.number || 1), // 确保 number 是数字类型
				cabinetID: Number(item.cabinetID || 0) // 确保 cabinetID 是数字类型
			})),
			// 以下字段不是 HasOrderReturnParams 所需，但保留用于其他用途
			reason: selectedReason.value,
			warehouse: props.warehouseName,
			user: {
				id: userId.value,
				name: userName.value
			}
		};
		
		const response = await submitHasOrderReturnApi(returnOrderData);
		
		if (response) {
			message.success('退库单提交成功');
			// 触发父组件刷新数据
			emit('refresh');
			// 提取符合 HasOrderReturnParams 类型的字段
			const hasOrderReturnData: ManagementOutbound.HasOrderReturnParams = {
				userID: returnOrderData.userID,
				type: returnOrderData.type,
				orderNo: returnOrderData.orderNo,
				items: returnOrderData.items
			};
			emit('confirm', hasOrderReturnData);
			handleCancel();
		} else {
			message.error('退库单提交失败');
		}
		
	} catch (error) {
		console.error('提交退库单失败:', error);
		message.error('提交退库单失败');
	}
};

/**
 * 处理取消/关闭对话框
 * 该函数负责关闭对话框并触发取消事件
 * @param value 可选参数，表示对话框的显示状态
 */
const handleCancel = (value?: boolean) => {
	// 如果是通过n-modal的@update:show触发，value会是false
	// 如果是手动调用，则直接设置为false
	const newValue = value !== undefined ? value : false;
	emit("update:visible", newValue);
	if (!newValue) {
		emit("cancel");
	}
};

// 定义表格列
const columns = [
	{
		title: '退库货柜',
		key: 'cabinet.name'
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
	},
    {
    title: "操作",
    key: "actions",
    render(row: any) {
      return h(
        NButton,
        {
          type: "primary",
          onClick: () => handleApplyStock(row),
        },
        "移除",
      );
    },
  },
];

/**
 * 处理移除行数据的函数
 * 该函数用于从表格数据中移除指定行，通常在用户点击"移除"按钮时调用
 * @param row 要移除的行数据
 */
const handleApplyStock = (row: any) => {
	// 从表格数据中移除指定行
	formData.value.items = formData.value.items.filter(item => 
		item.code !== row.code || item.rfid !== row.rfid
	);
	console.log('已移除行数据:', row);
	message.success('已移除该项退库记录');
};

// 组件挂载时的初始化
onMounted(() => {
  console.log('对话框组件已挂载，初始化MQTT监听');
  // 初始化MQTT监听，订阅RFID标签和盘点结果主题
  handleMqttMessage();
});

// 组件卸载时清理
onUnmounted(() => {
  console.log('对话框组件已卸载，清理资源');
  // 取消所有MQTT订阅，避免内存泄漏
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  mqttStore.unsubscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT);
});

// 监听props变化，当对话框打开时清空表格数据，等待MQTT数据填充
watch(visible,
	(isVisible) => {
		if (isVisible) {
			// 对话框打开时，只设置退库原因，不再从父组件加载表格数据
			// 表格数据将只通过MQTT实时更新
			formData.value.items = []; // 清空表格数据，等待MQTT数据填充
			console.log('对话框打开，等待MQTT实时数据');
			
			// 重置退库原因选择
			selectedReason.value = rowData.value?.reason || '';
		} else {
			// 对话框关闭时，清空数据
			formData.value.items = [];
			selectedReason.value = '';
			console.log('对话框关闭，清空数据');
			
			// 清空MQTT相关状态
			EPCList.value = [];
			currentCount.value = 0;
			Object.keys(inventoryData.value).forEach(mac => {
				inventoryData.value[mac].RFID = [];
				inventoryData.value[mac].isStopInventory = false;
			});
		}
	}
);

// 注释掉对rowData的监听，不再从父组件同步表格数据
// watch(rowData,
// 	(newRowData) => {
// 		if (visible.value && newRowData && newRowData.items) {
// 			formData.value.items = [...newRowData.items]; // 使用展开运算符创建新数组
// 			console.log('rowData变化，更新表格数据:', newRowData.items.length, '条记录');
// 		}
// 	},
// 	{ deep: true }
// );

// 移除对父组件formData的监听，因为现在表格数据直接通过MQTT更新
// watch(() => props.formData?.items,
// 	(newItems) => {
// 		if (visible.value && newItems && newItems.length > 0) {
// 			// 更新表格数据为MQTT实时数据
// 			formData.value.items = [...newItems];
// 			console.log('接收到MQTT实时数据，更新表格:', newItems.length, '条记录');
// 		}
// 	},
// 	{ deep: true }
// );

// 注释：表格数据现在只通过MQTT实时更新，不再监听父组件的formData或rowData
// 父组件数据仅在点击"确认退库"按钮时用于数据比对验证

/**
 * 处理MQTT消息监听函数
 * 该函数负责订阅RFID标签和盘点结果主题，实时接收RFID扫描数据
 */
function handleMqttMessage() {
  // 订阅RFID标签消息，当用户取出耗材时，RFID读取器会发送标签信息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    // 只有在退库模式且对话框打开时才处理RFID标签消息
    if (systemStore.inventoryType === 'outbound' && visible.value) { 
      const { EPC: rawEPC, IP: MAC } = payload;
      // 处理EPC数据格式：去除空格、去除前后导零、补充前导零到16位长度
      const EPC = rawEPC
        .replace(/\s+/g, '')  // 去除所有空格
        .replace(/0{2}$/, '') // 去除前后导零
        .padStart(18, '0'); // 补充前导零到16位长度

      // 避免重复添加同一个EPC
      if (EPCList.value.includes(EPC)) {
        return
      }
      // 添加到EPC列表并更新计数
      EPCList.value.push(EPC)
      currentCount.value++

      // 将RFID信息保存到对应货柜的数据中
      if (inventoryData.value && inventoryData.value[MAC] && !inventoryData.value[MAC].RFID.includes(EPC)) {
        inventoryData.value[MAC].RFID.push(EPC);
      }
      else {
        // 如果该货柜的数据不存在，初始化一个
        if (!inventoryData.value[MAC]) {
          inventoryData.value[MAC] = {
            MAC,
            RFID: [EPC],
            isStopInventory: false,
          };
        }
      }
    }
  })

  // 订阅盘点结果消息，当RFID读取器完成一轮扫描后会发送此消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
    const { ReaderId: MAC } = payload;
    console.log("有单退库结果：", payload);
    // 如果当前没有停止盘点且对话框打开，则处理扫描结果
    if (visible.value && inventoryData.value[MAC]?.isStopInventory === false) {
      debouncedProcess(MAC); // 调用防抖函数处理扫描结果，更新表格数据
    }
  })
}

/**
 * 防抖处理函数，用于处理RFID扫描结果
 * 使用防抖技术避免频繁调用API，提高性能和用户体验
 * 当RFID读取器完成一轮扫描后，等待3秒再处理结果，避免重复处理
 */
const debouncedProcess = debounce(async (MAC: string) => {
  try {
    // 标记当前货柜已停止盘点，避免重复处理
    if (inventoryData.value[MAC]) {
      inventoryData.value[MAC].isStopInventory = true;
    }

    // 如果没有扫描到RFID标签，则不处理
    if (!inventoryData.value[MAC]?.RFID || inventoryData.value[MAC].RFID.length === 0) {
      console.log("未扫描到RFID标签，不处理");
      return;
    }

    // 调用API获取RFID对应的耗材信息
    // 根据接口定义 ManagementTakeOrReturn.consumeOrReturnConsumablesRequestParams
    // 必须提供 dataList(RFID列表) 和 cabinetID(货柜ID)
    const response = await consumeOrReturnConsumablesApi({
      dataList: inventoryData.value[MAC].RFID, // RFID标签列表
      cabinetID: deviceStore.getDeviceBymac(MAC).id! // 货柜ID
    });

    // 处理API返回的耗材数据
    // 返回数据结构为 ManagementTakeOrReturn.TakeAndReturnResponse
    if (response && response.data) {
      console.log('API返回数据:', response.data);
      
      // 获取returnList中的耗材数据（退库场景）
      // 根据接口定义，退库场景应使用returnList字段
      const returnItems = response.data.returnList || [];
      const errorItems = response.data.errorData || [];
      const notInStockItems = response.data.notInStockData || [];
      
      // 记录异常情况
      if (errorItems.length > 0) {
        console.warn('发现异常数据（已消耗/已退库）:', errorItems);
        message.warning(`发现${errorItems.length}个已消耗或已退库的耗材`);
      }
      
      if (notInStockItems.length > 0) {
        console.warn('发现未入库耗材:', notInStockItems);
        message.warning(`发现${notInStockItems.length}个未入库耗材`);
      }
      
      // 将API返回的耗材数据转换为表格需要的格式
      // 确保字段名称与Consumable接口定义一致
      const _rs = returnItems.map((item: any) => {
        return {
          rfid: item.rfid,
          id: item.id,
          number: 1, // 默认退库数量为1
          name: item.name,
          code: item.code,
          spec: item.spec,
          batch: item.batch,
          manufacturer: item.manufacturer, // 生产厂家
          unit: item.unit || '-', // 单位，如果不存在则显示'-'
          brand: item.brand,
          cabinetID: deviceStore.getDeviceBymac(MAC).id!,
          cabinet: { name: deviceStore.getDeviceBymac(MAC)?.name || '未知货柜' }
        }
      // 过滤掉已经存在于表格数据中的耗材，避免重复添加
      }).filter(newItem =>
        !formData.value.items.some(existingItem => existingItem.rfid === newItem.rfid)
      );

      // 将新的耗材数据添加到表格中
      if (_rs.length > 0) {
        formData.value.items.push(..._rs);
        console.log('已添加新扫描到的耗材数据:', _rs.length, '条记录');
        message.success(`成功识别${_rs.length}个耗材`);
        
        // 更新当前扫描状态提示
        const totalItems = formData.value.items.length;
        const expectedItems = rowData.value?.items?.length || 0;
        
        if (totalItems > 0) {
          if (expectedItems > 0) {
            // 如果有退库单数据，显示进度
            const progress = Math.min(100, Math.round((totalItems / expectedItems) * 100));
            message.info(`当前已扫描${totalItems}/${expectedItems}个耗材 (${progress}%)`);
          } else {
            // 如果没有退库单数据，只显示数量
            message.info(`当前已扫描${totalItems}个耗材`);
          }
        }
      } else if (returnItems.length === 0 && inventoryData.value[MAC].RFID.length > 0) {
        // 有RFID但没有匹配到耗材，可能是未入库或已退库
        message.warning('未找到匹配的耗材信息，请确认RFID标签是否正确');
      }
    }
  } catch (e) {
    console.error("处理失败:", e);
  } finally {
    // 重置状态，准备下一次扫描
    inventoryData.value[MAC].isStopInventory = false;
    currentCount.value = 0;
    EPCList.value = [];
    inventoryData.value[MAC].RFID = []; // 仅清空当前货柜的RFID
    debouncedProcess.cancel();
  }
}, 3000); // 3秒防抖，避免频繁调用API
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