<template>
  <div>
    <div class="center-title">
      <div class="stock-in">
        <h1 class="text-xl font-bold mb-4" style="font-size: 24px !important">手术耗材取用流程</h1>
      </div>
    </div>

    <n-steps :current="currentStep" :status="stepStatus" class="steps-container">
      <n-step title="选择手术与患者" :status="getStepStatus(0)" @click="() => handleStepClick(0)" />
      <n-step
        title="取用耗材，关门"
        :status="getStepStatus(1)"
        :disabled="!canGoToStep(1)"
        @click="() => handleStepClick(1)"
      />
      <n-step
        title="确认取用耗材数量"
        :status="getStepStatus(2)"
        :disabled="!canGoToStep(2)"
        @click="() => handleStepClick(2)"
      />
    </n-steps>

    <div class="step-content">
      <Step1SelectOperation v-show="currentStep === 0" @next="data => handleNextStep(1, data)" />
      <Step2TakeMaterials
        v-show="currentStep === 1"
        :data="selectedOperation"
        @next="() => handleNextStep(2)"
        @back="() => handlePrevStep(0)"
      />
      <Step3ConfirmMaterials
        v-show="currentStep === 2"
        :data="selectedOperation"
        :take-list="takeList"
        :return-list="returnList"
        @back="() => handlePrevStep(1)"
        @complete="handleComplete"
        @resetSteps="handleResetSteps"
      />
    </div>
    <InventoryLoading v-model:model-value="showModal" :current-count="currentCount" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useMessage } from 'naive-ui';
import { debounce } from 'lodash';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import InventoryLoading from '@/components/common/inventory-loading.vue';
import { useSystemStore, useMqttStore, useDeviceStore } from '~/src/store';
import { consumeOrReturnConsumablesApi } from '~/src/service';
// 添加Consumable类型导入
import type { ManagementTakeOrReturn } from '~/src/typings/stock';
import { TranscodingUtils } from '~/src/utils/transcoding';
import type { OperationRow } from '../operation/components/Step1SelectOperation.vue';
import Step3ConfirmMaterials from '../operation/components/Step3ConfirmMaterials.vue';
import Step2TakeMaterials from '../operation/components/Step2TakeMaterials.vue';
import Step1SelectOperation from '../operation/components/Step1SelectOperation.vue';

const currentStep = ref(0);
const stepStatus = ref<'process' | 'finish' | 'error'>('process');
const selectedOperation = ref<OperationRow | null>(null);
const completedSteps = ref<number[]>([0]);
const systemStore = useSystemStore();
const mqttStore = useMqttStore();
const message = useMessage();
const showModal = ref(false);
const currentCount = ref(0);
const deviceStore = useDeviceStore();
// 添加takeList和returnList状态
const takeList = ref<ManagementTakeOrReturn.Consumable[]>([]);
const returnList = ref<ManagementTakeOrReturn.Consumable[]>([]);

// 保存盘点数据
const inventoryData = ref<
  Record<
    string,
    {
      MAC: string; // 货柜MAC地址
      RFID: string[]; // RFID 卡号列表
      isStopInventory: boolean; // 是否已经停止盘点
    }
  >
>({}); // key-userID： 货柜MAC地址-userID
const EPCList = ref<string[]>([]); // 已扫描的EPC列表

const canGoToStep = (step: number) => {
  if (step === currentStep.value) return true;
  // 第一步总是可以点击
  if (step === 0) return true;
  // 其他步骤需要前序步骤已完成
  return completedSteps.value.includes(step - 1);
};

const getStepStatus = (step: number) => {
  if (completedSteps.value.includes(step)) return 'finish';
  if (step === currentStep.value) return 'process';
  return 'wait';
};

const handleStepClick = (step: number) => {
  if (canGoToStep(step)) {
    currentStep.value = step;
  }
};

const handleNextStep = (targetStep: number, data?: OperationRow) => {
  if (data) {
    selectedOperation.value = data;
  }

  if (!completedSteps.value.includes(currentStep.value)) {
    completedSteps.value.push(currentStep.value);
  }

  currentStep.value = targetStep;
};

const handlePrevStep = (targetStep: number) => {
  currentStep.value = targetStep;
};

const handleComplete = () => {
  if (!completedSteps.value.includes(2)) {
    completedSteps.value.push(2);
  }
  stepStatus.value = 'finish';
  console.log('所有步骤已完成');
  // 添加步骤重置逻辑
  setTimeout(() => {
    currentStep.value = 0;
    completedSteps.value = [];
    stepStatus.value = 'process';
    selectedOperation.value = null;
    takeList.value = [];
    returnList.value = [];
  }, 1500);
};
const handleResetSteps = () => {
  // 清空列表数据
  takeList.value = [];
  returnList.value = [];
  // 重置步骤条到第一步
  currentStep.value = 1;
};

// 处理盘点数据 -
const debouncedProcess = debounce(async MAC => {
  try {
    // inventoryData.value[MAC].isStopInventory = true;
    const cabinetID = deviceStore.getDeviceBymac(MAC)?.id;

    if (!cabinetID) {
      message.error(`未找到对应的货柜ID`);
      return;
    }

    const { data } = await consumeOrReturnConsumablesApi({
      cabinetID,
      dataList: inventoryData.value[MAC] ? inventoryData.value[MAC].RFID : []
    });

    if (data?.takeList && data.takeList.length > 0) {
      // const _rs = data.takeList.map((item: any) => {
      //   return {
      //     rfid: item.rfid,
      //     id: item.id,
      //     number: 1,
      //     name: item.name,
      //     code: item.code,
      //     spec: item.spec,
      //     batch: item.batch,
      //     manufacture: item.manufacture,
      //     unit: item.unit,
      //     brand: item.brand,
      //     cabinetID: deviceStore.getDeviceBymac(MAC).id!
      //   }
      // }).filter(newItem =>
      //   !returnData.value.some(existingItem => existingItem.rfid === newItem.rfid)
      // );
      // returnData.value.push(..._rs);

      takeList.value = data.takeList; // 添加这行代码
      message.success(`成功获取${data.takeList.length}条取用耗材信息`);
    }
    if (data?.returnList && data.returnList.length > 0) {
      // 修改为单独的if判断
      returnList.value = data.returnList; // 添加这行代码
      message.success(`成功获取${data.returnList.length}条归还耗材信息`);
    } else if (data?.takeList && data.takeList.length === 0) {
      message.warning('没有找到对应的耗材信息，请检查！');
      // speakText("本次无退库耗材，请检查！")
    }
    // API返回数据后自动跳转到第三步
    handleNextStep(2);
  } catch (e) {
    console.error('处理失败:', e);
    message.error('获取耗材信息失败，请重试');
  } finally {
    // inventoryData.value[MAC].isStopInventory = false;
    showModal.value = false;
    currentCount.value = 0;
    EPCList.value = [];
    inventoryData.value[MAC].RFID = []; // 仅清空当前货柜的RFID
    debouncedProcess.cancel();
  }
}, 500);

// 订阅mqtt 事件
const subscribeMqttEvents = () => {
  // 获取盘点标签
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload: any) => {
    console.log('RFID_TAGS 事件', payload);
    if (systemStore.inventoryType === 'surgeryMode') {
      const { EPC: rawEPC, IP: MAC } = payload;
      // 新增数据处理逻辑
      console.log('收到库存盘点开始消息：', rawEPC);
      const EPC = rawEPC.replace(/\s+/g, ''); // 去除所有空格

      if (EPCList.value.includes(EPC)) {
        return;
      }
      EPCList.value.push(EPC);
      currentCount.value++;

      const decodedEPC =
        systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID'
          ? TranscodingUtils.asciiToString(EPC)
          : EPC;

      if (inventoryData.value && inventoryData.value[MAC] && !inventoryData.value[MAC].RFID.includes(decodedEPC)) {
        inventoryData.value[MAC].RFID.push(decodedEPC);
      } else {
        // 检查 inventoryData.value 是否为 undefined，如果是则初始化为一个空对象
        if (!inventoryData.value[MAC]) {
          inventoryData.value[MAC] = {
            MAC,
            RFID: [decodedEPC],
            isStopInventory: false
          };
        }
      }
    }
  });

  // 盘点开始，结束
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, (payload: any) => {
    console.log('RFID_INVENTORY_START 事件', payload);
    const { ReaderId: MAC, IsStopped = '' } = payload;
    if (IsStopped !== '' && IsStopped === false) {
      if (!inventoryData.value[MAC]) {
        inventoryData.value[MAC] = {
          MAC,
          RFID: [],
          isStopInventory: false
        };
      }
      debouncedProcess(MAC); // 直接调用外层防抖函数
    } else if (IsStopped === true) {
      message.warning(`盘点被中断，有可能是因为柜门被打开！`);
      showModal.value = false;
      currentCount.value = 0;
    } else {
      message.info('盘点开始...');
      showModal.value = true;
      currentCount.value = 0;
    }
  });
};

onMounted(() => {
  systemStore.updateInventoryType('surgeryMode');
  inventoryData.value = {};
  EPCList.value = [];
  currentCount.value = 0;
  showModal.value = false;
  // 监听mqtt 事件
  subscribeMqttEvents();
});

onUnmounted(() => {
  systemStore.updateInventoryType('other');
  // 取消订阅
});
</script>
<style scoped>
.operation-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.main-card {
  min-height: 600px;
  padding: 20px;
}

.steps-container {
  margin: 20px 0 40px;
}

.step-content {
  margin-top: 20px;
  min-height: 400px;
}

.n-step:not(.n-step--disabled) {
  cursor: pointer;
}

.n-step:not(.n-step--disabled):hover .n-step-indicator {
  box-shadow: 0 0 0 2px rgba(24, 160, 88, 0.2);
}

.n-step.n-step--current .n-step-indicator {
  background-color: var(--n-primary-color);
  color: white;
}

.n-step.n-step--finish .n-step-indicator {
  background-color: var(--n-success-color);
  color: white;
}

.n-step--disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
