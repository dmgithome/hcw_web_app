<template>
  <div class="flex h-screen flex-col">
    <h1 class="text-2xl font-bold mb-4">上架入库</h1>
    <h2 class="text-m">上架涉及订单数：n个，上架货柜数：x个，上架耗材数：x个</h2>
    <div class="flex">
      <!-- 左边：待上架订单名称列表 -->
      <!-- 修改此处宽度类 -->
      <div class="w-1/4 border-r border-b border-gray-50 border p-4 overflow-y-auto">
        <h2 class="text-xl font-bold mb-4">待上架订单</h2>
        <ul>
          <li 
            class="p-2 hover:bg-gray-100 cursor-pointer"
            @click="selectedOrder = null"
          >
            全部订单
          </li>
          <li 
            v-for="(order, index) in orders"
            :key="index"
            class="p-2 hover:bg-gray-100 cursor-pointer"
            @click="selectedOrder = order"
          >
            {{ order.name }}
          </li>
        </ul>
      </div>
      <!-- 右边：待上架订单具体详情 -->
      <!-- 修改此处宽度类 -->
      <div class="w-3/4 border-b border-gray-300 border p-4 overflow-y-auto flex flex-col justify-between">
        <div>
          <template v-if="selectedOrder">
            <h2 class="text-xl font-bold mb-4">订单详情 - {{ selectedOrder.name }}</h2>
            <n-collapse v-model:value="activeOrder">
              <n-collapse-item :title="selectedOrder.name" :name="selectedOrder.id">
                <template #header-extra>
                  <div style="text-align: center;">
                    已上架/待上架单总数
                    <br>
                    20/50
                  </div>
                </template>
                <n-collapse v-model:value="activeItem">
                  <n-collapse-item 
                    v-for="(item, itemIndex) in selectedOrder.items"
                    :key="itemIndex"
                    :title="item.name"
                    :name="itemIndex.toString()"
                  >
                    <!-- 使用 flex 布局让内容横向排列 -->
                    <div class="flex space-x-4">
                      <p><strong>耗材名称:</strong> {{ item.name }}</p>
                      <p><strong>唯一码:</strong> {{ item.uniqueCode }}</p>
                      <p><strong>批号:</strong> {{ item.batchNumber }}</p>
                      <p><strong>生产日期:</strong> {{ item.productionDate }}</p>
                      <p><strong>上架于:</strong> {{ item.storageCabinet }} 货柜</p>
                    </div>
                  </n-collapse-item>
                </n-collapse>
              </n-collapse-item>
            </n-collapse>
          </template>
          <template v-else>
            <h2 class="text-xl font-bold mb-4">全部订单详情</h2>
            <n-collapse v-model:value="activeOrder">
              <n-collapse-item 
                v-for="(order, orderIndex) in orders"
                :key="orderIndex"
                :title="order.name"
                :name="order.id"
              >
              <template #header-extra>
                  <div style="text-align: center;">
                    已上架/待上架单总数
                    <br>
                    20/50
                  </div>
                </template>
                <n-collapse v-model:value="activeItem">
                  <n-collapse-item 
                    v-for="(item, itemIndex) in order.items"
                    :key="itemIndex"
                    :title="item.name"
                    :name="itemIndex.toString()"
                  >
                    <!-- 使用 flex 布局让内容横向排列 -->
                    <div class="flex space-x-4">
                      <p><strong>耗材名称:</strong> {{ item.name }}</p>
                      <p><strong>唯一码:</strong> {{ item.uniqueCode }}</p>
                      <p><strong>批号:</strong> {{ item.batchNumber }}</p>
                      <p><strong>生产日期:</strong> {{ item.productionDate }}</p>
                      <p><strong>上架于:</strong> {{ item.storageCabinet }} 货柜</p>
                    </div>
                  </n-collapse-item>
                </n-collapse>
              </n-collapse-item>
            </n-collapse>
          </template>
        </div>
        <!-- 修改此处样式，让按钮居中并位于底部 -->
        <div class="mt-4 flex justify-center">
          <n-button type="primary" @click="confirmShelving">确认上架</n-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';
import { NCollapse, NCollapseItem, NButton } from 'naive-ui';

export default defineComponent({
  components: { NCollapse, NCollapseItem, NButton },
  setup() {
    // 模拟待上架订单数据
    const orders = ref([
      { 
        id: '001',
        name: '待上架订单1',
        orderTime: '2024-07-01 10:00:00',
        items: [
          { 
            name: '耗材A', 
            uniqueCode: 'A001', 
            batchNumber: 'B001', 
            productionDate: '2024-01-01', 
            storageCabinet: 'C001', 
            quantity: 10 
          },
          { 
            name: '耗材B', 
            uniqueCode: 'A002', 
            batchNumber: 'B002', 
            productionDate: '2024-02-01', 
            storageCabinet: 'C002', 
            quantity: 5 
          },
        ],
      },
      { 
        id: '002',
        name: '待上架订单2',
        orderTime: '2024-07-02 14:30:00',
        items: [
          { 
            name: '耗材C', 
            uniqueCode: 'A003', 
            batchNumber: 'B003', 
            productionDate: '2024-03-01', 
            storageCabinet: 'C003', 
            quantity: 8 
          },
          { 
            name: '耗材D', 
            uniqueCode: 'A004', 
            batchNumber: 'B004', 
            productionDate: '2024-04-01', 
            storageCabinet: 'C004', 
            quantity: 3 
          },
        ],
      },
      { 
        id: '003',
        name: '待上架订单3',
        orderTime: '2024-07-30 22:00:00',
        items: [
          { 
            name: '耗材E', 
            uniqueCode: 'A005', 
            batchNumber: 'B005', 
            productionDate: '2024-05-01', 
            storageCabinet: 'C005', 
            quantity: 5 
          },
          { 
            name: '耗材F', 
            uniqueCode: 'A006', 
            batchNumber: 'B006', 
            productionDate: '2024-06-01', 
            storageCabinet: 'C006', 
            quantity: 11 
          },
        ],
      },
      { 
        id: '004',
        name: '待上架订单4',
        orderTime: '2024-05-11 17:30:00',
        items: [
          { 
            name: '耗材C', 
            uniqueCode: 'A007', 
            batchNumber: 'B007', 
            productionDate: '2024-07-01', 
            storageCabinet: 'C007', 
            quantity: 11 
          },
          { 
            name: '耗材D', 
            uniqueCode: 'A008', 
            batchNumber: 'B008', 
            productionDate: '2024-08-01', 
            storageCabinet: 'C008', 
            quantity: 4 
          },
        ],
      },
    ]);

    // 当前选中的订单
    const selectedOrder = ref(null);
    const activeOrder = ref([]);
    const activeItem = ref([]);

    // 确认上架方法，可根据实际需求实现逻辑
    const confirmShelving = () => {
      console.log('执行确认上架操作');
    };

    return {
      orders,
      selectedOrder,
      activeOrder,
      activeItem,
      confirmShelving
    };
  },
});
</script>

<style scoped>
.h-screen {
    height: 85vh;
}
</style>