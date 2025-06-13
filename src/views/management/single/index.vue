<template>
  <div class="flex h-screen flex-col">
    <h1 class="text-xl font-bold mb-4">上架入库</h1>
    <h2 class="text-m mb-2 text-l">上架涉及订单数：{{ orders?.length }}个，上架货柜数：{{ cabinet.number }}个，上架耗材数：{{
      inboundData?.length || 0 }}个
    </h2>
    <div v-show="orders?.length === 0">
      <p class="text-center text-2xl text-gray-400">暂无订单数据...</p>
    </div>

    <div class="flex border border-gray-300 ">
      <!-- 左边：待上架订单名称列表 -->
      <!-- 修改此处宽度类 -->
      <div class="w-1/5 border-r border-b  border-gray-50 border p-4 overflow-y-auto" style="border-top: 1px;">
        <ul>
          <li v-for="(order, index) in orders" :key="index" class="p-2 hover:bg-gray-100 cursor-pointer" style="
              font-size: 16px;
              text-align: center;
              width: 100%;
              border-bottom: 1px solid #ddd;
              padding-bottom: 4px;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            " @click="handleSelectedOrder(order)">
            {{ order.orderNo }}
          </li>
        </ul>
      </div>
      <!-- 右边：待上架订单具体详情 -->
      <!-- 修改此处宽度类 -->
      <div class="w-4/5 border-b border-gray-300 border p-4 overflow-y-auto flex flex-col justify-between">
        <div>
          <n-collapse v-model:expanded-names="activeOrder" accordion>
            <n-collapse-item v-for="(order, orderIndex) in orders" :key="orderIndex" :title="order.orderNo"
              :name="order.orderNo" :title-style="{ fontSize: '18px' }">
              <template #header-extra>
                <div class="flex flex-col items-end">
                  <span class="text-gray-500 text-xs">已上架 / 待上架总数量</span>
                  <span class="text-blue-600">{{ order.shelfedNumber }} / {{ order.number }}</span>
                </div>
              </template>

              <n-collapse v-model:value="activeItem" accordion>
                <n-collapse-item v-for="(child, childIndex) in order.children" :key="childIndex" :title="child.name"
                  :name="childIndex">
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
                        <div><strong>名称:</strong> {{ item.name }}</div>
                        <div><strong>批号:</strong> {{ item.batch }}</div>
                        <div><strong>生产日期:</strong> {{ item.productionDate }}</div>
                        <div><strong>失效日期:</strong> {{ item.expiryDate }}</div>

                      </div>
                    </n-collapse-item>
                  </n-collapse>
                </n-collapse-item>
              </n-collapse>
            </n-collapse-item>
          </n-collapse>
        </div>
        <!-- 修改此处样式，让按钮居中并位于底部 -->
        <div class="mt-4 flex justify-center items-center h-20 ">
          <n-button type="primary" @click="confirmShelving">确认上架</n-button>
        </div>
      </div>
    </div>
    <!-- 添加弹窗组件 -->
    <warning-dialog :error-tags="errorTags" @confirm="handleErrorConfirm" />
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import { getWarehousingOrderApi, hasOrderInboundApi } from "@/service/api";
import type { ApiWarehousingOrder } from "@/typings/stock"; // 新增类型导入
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '@/store';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { ManagementSingle } from '@/typings/stock.d';
import WarningDialog from './components/warningDialog.vue'; // 新增导入
import InventoryLoading from '@/components/common/inventory-loading.vue';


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
const inboundData = ref<ManagementSingle.Consumable[]>([]); // 上架耗材数
const cabinetList = ref(deviceStore.getDevicesObj); // 新增货柜列表
const rfidMap = ref();
// 异常标签
const errorTags = ref<{ RFID: string, CabinetName: string }[]>([]);
const showModal = ref(false);
const currentCount = ref(0);
// 修改类型定义
const activeOrder = ref<string[]>();  // 严格使用字符串类型匹配订单号
const activeItem = ref<number>();   // 使用数字类型匹配子项索引
const selectedOrder = ref<ApiWarehousingOrder.Datum>(); // 选中的订单

function handleSelectedOrder(order: ApiWarehousingOrder.Datum) {
  selectedOrder.value = order;
  // 设置第一层激活项
  activeOrder.value = [order.orderNo];
  // 设置第二层默认展开第一个子项
  activeItem.value = 0;
}

async function confirmShelving() {
  // 这里可以添加确认上架逻辑
  if (inboundData.value.length === 0) {
    message.error('没有需要上架的耗材');
    return
  }
  if (!authStore.userInfo.userId) {
    message.error('获取用户信息失败，请先登录');
    return
  }
  const { data, error, message: msg } = await hasOrderInboundApi({
    userID: Number(authStore.userInfo.userId),
    type: "hasOrder",
    items: inboundData.value
  })
  if (error) {
    return
  }
  if (data) {
    message.success(msg + '');
    inboundData.value = [];
    cabinet.value.number = 0;
    cabinet.value.cabinetlist = [];
    orders.value = [];
    EPCList.value = [];
  }
  // 重新调用获取订单数据
  await fetchOrders();
}

function handleErrorConfirm() {
  errorTags.value = [];
}

// 获取待上架订单数据
async function fetchOrders() {
  const { data, error } = await getWarehousingOrderApi();
  // 确保数据结构正确
  if (error) {
    console.log(error)
    orders.value = [];
    return
  }


  orders.value = data || [];
  // 创建RFID到耗材的映射加速查找
  rfidMap.value = new Map(orders.value!.flatMap((order: ApiWarehousingOrder.Datum) =>
    order.children.flatMap((child: ApiWarehousingOrder.DatumChild) =>
      child.children.map(item => [item.rfid, { order, child, item }])
    )
  ));

}
// 处理标签数据
function handleTagData(tagData: any) {
  console.log('收到标签数据:', tagData.EPC);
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

    inboundData.value.push(consumable);
  } else {
    errorTags.value.push({ RFID: tagData.EPC, CabinetName: cabinetList.value[tagData.IP]?.name });

  }

  // 更新货柜计数
  if (!cabinet.value.cabinetlist.includes(tagData.IP)) {
    cabinet.value.cabinetlist.push(tagData.IP);
    cabinet.value.number++;
  }

}

onMounted(async () => {
  console.log('组件挂载');
  systemStore.updateInventoryType("inbound")
  // 清空数据
  inboundData.value = [];
  cabinet.value.number = 0;
  cabinet.value.cabinetlist = [];
  orders.value = [];
  EPCList.value = [];
  await fetchOrders()
  // showModal.value = false;
  // 订阅主题
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload) => {

    let EPC = payload.EPC.replace(/\s+/g, '')  // 去除所有空格
      .replace(/0{2}$/, '') // 去除最后导零
      .padStart(18, '0');

    if (EPC && !EPCList.value.includes(EPC)) {
      EPCList.value.push(EPC);
      currentCount.value++;
      if (!showModal.value && EPCList.value.length > 0) {
        showModal.value = true;
      }
      handleTagData({ ...payload, EPC }); // 改为调用封装后的方法
    }
  });

  // 停止盘点
  // // 监听停止盘点消息
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
    console.log("停止盘点：", payload);
    // 增加存在性检查
    showModal.value = false;
    currentCount.value = 0;
  })
});

onUnmounted(() => {
  console.log('组件卸载');

  mqttStore.unsubscribe(MQTT_TOPICS.RFID_TAGS);
  systemStore.updateInventoryType("other")
})
</script>

<style scoped>
.h-screen {
  height: 85vh;
}
</style>
