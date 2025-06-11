<template>
  <div>
    <!-- 添加上架入库图标、文字和无单入库标题 -->
    <div class="center-title">
      <div class="stock-in">
        <h1 class="text-2xl font-bold mb-4">上架入库</h1>
      </div>
    </div>
    <!-- 添加显示数量的文字 -->
    <div class="mt-2">
      入库货柜数量：{{ storageCabinetCount }} 个，入库耗材数量：{{ consumableCount }} 个
    </div>
    <n-data-table :columns="columns" :data="paginatedData" :max-height="480" />
    <!-- 添加分页组件 -->
    <TablePaginate :total="pagination.totalItems" :page-size="pagination.pageSize"
      :current-page="pagination.currentPage" @page-change="handlePageChange" />
    <div class="flex justify-center mt-4">
      <n-button type="primary" @click="handleConfirm">确定上架</n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, onMounted, onUnmounted, watch } from 'vue';
import { NDataTable, NButton, NIcon, useMessage } from 'naive-ui';
import { ArrowUpCircle } from '@vicons/ionicons5';
import TablePaginate from '@/components/common/table-paginate.vue';
import { paginateSize } from '@/settings/table-paginate';
import { useMqttStore } from '@/store';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { consumeOrReturnConsumablesApi, hasOrderInboundApi, queryStock } from '~/src/service/api';
import { useSystemStore, useDeviceStore, useAuthStore } from '~/src/store';
import { debounce } from 'lodash';

type TableDataItem = {
  batch: string;
  brand: string;
  code: string;
  expiryDate: string;
  id: string;
  manufacturer: string;
  name: string;
  num: string;
  price: string;
  productionDate: string;
  rfid: string;
  serialNumber: string;
  sn: string;
  spec: string;
  sphCode: string;
  sphId: number;
  spsId: number;
  unit: string;
  cabinetName: string;
};

const mqttStore = useMqttStore();
const EPCList = ref<string[]>([]);
const message = useMessage();
const authStore = useAuthStore();
const deviceStore = useDeviceStore();
const systemStore = useSystemStore();
// 表格数据，这里使用模拟数据
const tableData = ref<Array<TableDataItem>>([]);

// 定义取消方法
const handleCancel = (row: any) => {
  const index = tableData.value.findIndex(item => item.rfid === row.rfid);
  if (index > -1) {
    tableData.value.splice(index, 1);
    updatePaginationTotal(); // 更新分页总数
    message.success('已取消该耗材入库');
  }
};

// 表格列配置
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
    title: '入库货柜',
    key: 'cabinetName'
  },
  {
    title: '操作',
    key: 'actions',
    render: (row: any) => {
      return h(NButton, { type: 'error', onClick: () => handleCancel(row) }, '取消');
    }
  }
];


// 分页配置
const pagination = ref({
  totalItems: 100,
  pageSize: paginateSize,
  currentPage: 1
});

const inStockCabinet = ref<Record<string, {
  MAC: string; //货柜MAC地址
  RFID: string[]; // RFID 卡号列表
  isStopInventory: boolean; //是否已经停止盘点
}>>({}); //key-userID： 货柜MAC地址-userID

// 计算入库货柜数量
const storageCabinetCount = computed(() => {
  return Object.keys(inStockCabinet.value).length; // 假设 inStockCabinet 是一个对象，计算其键的数量
});

// 计算入库耗材数量
const consumableCount = computed(() => {
  // inStockCabinet.
  return tableData.value.length;
});


// 处理分页变化
// 修改后的分页数据计算
const paginatedData = computed(() => {
  const start = (pagination.value.currentPage - 1) * pagination.value.pageSize;
  const end = start + pagination.value.pageSize;
  return tableData.value.slice(start, end);
});

// 更新分页总数
const updatePaginationTotal = () => {
  pagination.value.totalItems = tableData.value.length;
};

// 修改后的分页变化处理
const handlePageChange = (newPage: number) => {
  pagination.value = {
    ...pagination.value,
    currentPage: newPage
  }
  updatePaginationTotal(); // 确保总条目数同步更新
};

// 添加watch监听tableData变化
watch(() => tableData.value.length, () => {
  updatePaginationTotal();
  // 当数据变化时自动重置到第一页
  if (pagination.value.currentPage !== 1) {
    pagination.value.currentPage = 1
  }
}, {

})

// 
const debouncedConsumeApi = debounce(async (MAC: string) => {
  try {
    let cabinetID = deviceStore.getDeviceBymac(MAC)?.id;
    if (!cabinetID) {
      message.error(`未找到对应的货柜ID`);
      return;
    }
    const { data, error } = await consumeOrReturnConsumablesApi({
      cabinetID,
      dataList: inStockCabinet.value[MAC].RFID,
    })
    if (error) {
      return
    }
    let { notInStockData } = data
    // 这些数据需要获取耗材信息
    if (notInStockData.length > 0) {
      // 将数组转换成字符串，用逗号分隔
      const RFIDString = notInStockData.join(',');

      let { data: stockData } = await queryStock(RFIDString) as { data: { items: { data: any[] } } };

      if (stockData && Array.isArray(stockData.items.data)) {

        message.success(`已获取到${stockData.items.data.length}条库存数据`);
        stockData.items.data.forEach(newItem => {
          const existingIndex = tableData.value.findIndex(
            item => item.rfid === newItem.rfid
          );
          if (existingIndex > -1) {
            // 更新已存在条目
            tableData.value[existingIndex] = {
              ...newItem,
              cabinetName: deviceStore.getDeviceBymac(MAC)?.name || ""
            };
          } else {
            // 新增条目
            tableData.value.push({
              ...newItem,
              cabinetName: deviceStore.getDeviceBymac(MAC)?.name || ""
            });
          }
        });
        return;
      }

      message.error(`未找到对应的库存数据`);
      return
    } else if (notInStockData.length === 0) {
      message.info(`暂无要上架入库的耗材信息！`);
      return
    }
  } catch (e) {
    message.error(`停止盘点处理失败: ${e}`);
  }
}, 1000);


function handletMqttMessage() {

  // 在这里处理接收到的 MQTT 消息
  // 监听盘点结果消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
    console.log("收到盘点消息：", payload);
    if (systemStore.inventoryType === 'inbound') {
      const { EPC: rawEPC, IP: MAC } = payload;
      // 新增数据处理逻辑
      const EPC = rawEPC
        .replace(/\s+/g, '')  // 去除所有空格
        .replace(/0{2}$/, '') // 去除前后导零
        .padStart(18, '0'); // 补充前导零到16位长度（根据实际业务需求调整）

      if (EPCList.value.includes(EPC)) {
        return
      }
      EPCList.value.push(EPC)
      // 将信息保存到inStockCabinet
      if (inStockCabinet.value && inStockCabinet.value[MAC]) {
        if (!inStockCabinet.value[MAC].RFID.includes(EPC)) {
          inStockCabinet.value[MAC].RFID.push(EPC);
        }
      }
      else {
        // 检查 inStockCabinet.value 是否为 undefined，如果是则初始化为一个空对象
        if (!inStockCabinet.value[MAC]) {
          inStockCabinet.value[MAC] = {
            MAC,
            RFID: [EPC],
            isStopInventory: false,
          };
        }
      }
    }

  })

  // // 监听停止盘点消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
    const { ReaderId: MAC } = payload;
    console.log("停止盘点：", payload);
    // 增加存在性检查
    if (inStockCabinet.value && inStockCabinet.value[MAC] && inStockCabinet.value[MAC].RFID) {
      // 添加100ms延迟
      inStockCabinet.value[MAC].isStopInventory = true;
      debouncedConsumeApi(MAC); //使用防抖函数
    }
  })

}

// 确认上架
const handleConfirm = async () => {
  try {
    // 转换数据格式并调用hasOrderInboundApi
    const params = {
      userID: Number(authStore.userInfo.userId),
      type: "noOrder",
      items: tableData.value.map(item => ({
        code: item.code,
        name: item.name,
        spec: item.spec,
        manufacturer: item.manufacturer,
        brand: item.brand,
        unit: item.unit,
        rfid: item.rfid,
        batch: item.batch,
        productionDate: item.productionDate,
        expiryDate: item.expiryDate,
        number: Number(item.num),
        price: item.price,
        cabinetID: deviceStore.getDeviceByName(
          item.cabinetName
        )
      }))
    };

    const { data, error } = await hasOrderInboundApi(params);
    if (error) {
      return
    }
    message.success("" + data);
    // 清空数据
    tableData.value = [];
    inStockCabinet.value = {};
    pagination.value.currentPage = 1;

  } catch (e: any) {
    message.error("上架失败：" + e.message);
  }
};

onMounted(() => {

  // 初始化时加载第一页数据
  systemStore.updateInventoryType("inbound");
  EPCList.value = [];
  inStockCabinet.value = {};
  handletMqttMessage()
  handlePageChange(pagination.value.currentPage);
});

onUnmounted(() => {
  systemStore.updateInventoryType("other");
  

})
</script>

<style scoped>
.center-title {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}

.stock-in {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  font-size: larger;
}

.special-title {
  text-align: center;
  /* 文字居中对齐 */
  font-size: 1.5em;
  /* 字体调大 */
  flex-grow: 1;
  /* 让标题占据剩余空间 */
}

/* 可以根据需要添加样式 */
</style>