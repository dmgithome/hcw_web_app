<template>
  <div class="system-setting p-4 h-full">
    <!-- 标题部分 -->
    <n-card>
      <div class="flex items-center">
        <n-icon class="mr-1" size="23">
          <Settings />
        </n-icon>
        <h1 class="text-xl font-semibold" style="font-size: 24px !important">系统设置</h1>
      </div>
    </n-card>
    <!-- 设置表单 - 带加载状态 -->
    <n-spin :show="loadingSystem" description="数据加载中...">
      <n-card>
        <n-form
          :model="formData"
          label-placement="left"
          label-width="230"
          :label-style="{ marginRight: '30px' }"
          label-align="left"
        >
          <n-collapse v-model:expanded-names="expandedNames" class="mt-4">
            <n-collapse-item title="基础设置" name="basic">
              <div v-if="expandedNames.includes('basic')" class="px-16 py-4 space-y-1">
                <!-- 第一行：系统名称 和 系统首页 -->
                <div class="flex gap-8">
                  <n-form-item label="系统名称" class="flex-1">
                    <n-input
                      ref="firstInputRef"
                      v-model:value="formData.systemName"
                      placeholder="请输入系统名称"
                      class="w-full"
                      style="width: 180px"
                      @focus="handleFirstInputFocus"
                      @blur="handleFirstInputBlur"
                    />
                  </n-form-item>

                  <n-form-item label="系统首页" class="flex-1">
                    <n-radio-group v-model:value="formData.systemApplicationScene" :disabled="true">
                      <n-radio value="consumableHouse">耗材屋</n-radio>
                    </n-radio-group>
                  </n-form-item>
                </div>

                <!-- 第二行：系统其他登录方式 + 取用归还页面 -->
                <div class="flex gap-8">
                  <n-form-item label="系统其他登录方式" class="flex-1">
                    <n-checkbox-group v-model:value="formData.systemLoginMethods">
                      <n-checkbox value="face">人脸识别</n-checkbox>
                      <n-checkbox value="vein">指静脉登录</n-checkbox>
                      <n-checkbox value="nfc">NFC登录</n-checkbox>
                      <n-checkbox value="finger">指纹登录</n-checkbox>
                    </n-checkbox-group>
                  </n-form-item>

                  <n-form-item label="取用归还页面" class="flex-1">
                    <n-select
                      v-model:value="formData.takeReturnPage"
                      :options="takeReturnPageOptions"
                      clearable
                      style="width: 180px"
                    />
                  </n-form-item>
                </div>

                <!-- 指静脉检测间隔配置 -->
                <div class="flex gap-8">
                  <n-form-item label="指静脉检测间隔（毫秒）" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.veinDetectionInterval"
                        :min="500"
                        :max="10000"
                        :step="100"
                        class="w-full max-w-[180px]"
                        :disabled="!formData.systemLoginMethods.includes('vein')"
                        @update:value="
                          val => {
                            if (val === null || val < 500) {
                              formData.veinDetectionInterval = 500;
                            } else if (val > 10000) {
                              formData.veinDetectionInterval = 10000;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">建议1000毫秒（仅在启用指静脉登录时生效）</span>
                    </div>
                  </n-form-item>
                </div>

                <!-- 无操作时退出登录等待时长 + 退出登录后显示页 -->
                <div class="flex gap-8">
                  <n-form-item label="无操作时退出登录等待时长（秒）" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.noOperationExitLoginWaitTime"
                        :min="0"
                        :max="10800"
                        :step="1"
                        class="w-full max-w-[180px]"
                        @update:value="
                          val => {
                            if (val === null || val < 0) {
                              formData.noOperationExitLoginWaitTime = 0;
                            } else if (val > 10800) {
                              formData.noOperationExitLoginWaitTime = 10800;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">0表示不退出</span>
                    </div>
                  </n-form-item>

                  <n-form-item label="系统退出登录后显示页" class="flex-1">
                    <n-radio-group v-model:value="formData.systemExitLoginDisplayPage">
                      <n-radio value="loginpage">登录页</n-radio>
                      <n-radio value="homepage">首页</n-radio>
                    </n-radio-group>
                  </n-form-item>
                </div>

                <div v-if="false" class="flex gap-8">
                  <n-form-item label="摄像头方向" class="flex-1">
                    <n-radio-group v-model:value="formData.cameraDirection">
                      <n-radio value="up">上</n-radio>
                      <n-radio value="down">下</n-radio>
                      <n-radio value="left">左</n-radio>
                      <n-radio value="right">右</n-radio>
                    </n-radio-group>
                  </n-form-item>
                </div>
              </div>
            </n-collapse-item>

            <n-collapse-item title="盘点与上报" name="inventory">
              <div v-if="expandedNames.includes('inventory')" class="px-16 py-4 space-y-1">
                <div class="flex gap-8">
                  <n-form-item label="盘点方式" class="flex-1">
                    <n-select
                      v-model:value="formData.inventoryCountingMethod"
                      :options="inventoryCountingMethodOptions"
                      clearable
                      style="width: 180px"
                    />
                  </n-form-item>

                  <n-form-item label="整库盘点模式" class="flex-1">
                    <n-radio-group v-model:value="formData.fullInventoryMode">
                      <n-radio value="RFID">RFID盘点</n-radio>
                      <n-radio value="scanner">扫码盘点</n-radio>
                      <n-radio value="Reader">RFID读码器盘点</n-radio>
                    </n-radio-group>
                  </n-form-item>
                </div>

                <div class="flex gap-8">
                  <n-form-item label="库存盘点轮次" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.inventoryCountingCycle"
                        :min="0"
                        :max="10"
                        :step="1"
                        class="w-full max-w-[180px]"
                        @update:value="
                          val => {
                            if (val !== null && val > 10) {
                              formData.inventoryCountingCycle = 10;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">0表示不控制轮次</span>
                    </div>
                  </n-form-item>

                  <n-form-item label="库存盘点时长(秒)" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.inventoryCountingTime"
                        :min="0"
                        :max="100"
                        :step="1"
                        class="w-full max-w-[180px]"
                        @update:value="
                          val => {
                            if (val !== null && val > 100) {
                              formData.inventoryCountingTime = 100;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">0表示不控制时长</span>
                    </div>
                  </n-form-item>
                </div>

                <div class="flex gap-8">
                  <n-form-item label="上报数据间隔（分钟）" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.reportCabinetDataInterval"
                        :min="0"
                        :max="10080"
                        :step="1"
                        class="w-full max-w-[180px]"
                        @update:value="
                          val => {
                            if (val !== null && val > 10080) {
                              formData.reportCabinetDataInterval = 10080;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">0表示不上报</span>
                    </div>
                  </n-form-item>

                  <n-form-item label="更新待上架单间隔（分钟）" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.pendingTime"
                        :min="0"
                        :max="10080"
                        :step="1"
                        class="w-full max-w-[180px]"
                        @update:value="
                          val => {
                            if (val === null || val < 0) {
                              formData.pendingTime = 0;
                            } else if (val > 10080) {
                              formData.pendingTime = 10080;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">0表示不更新</span>
                    </div>
                  </n-form-item>
                </div>

                <div class="flex gap-8">
                  <n-form-item label="更新商品消耗记录间隔（分钟）" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.consumeRecord"
                        :min="0"
                        :max="10080"
                        :step="1"
                        class="w-full max-w-[180px]"
                        @update:value="
                          val => {
                            if (val === null || val < 0) {
                              formData.consumeRecord = 0;
                            } else if (val > 10080) {
                              formData.consumeRecord = 10080;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">0表示不更新</span>
                    </div>
                  </n-form-item>

                  <n-form-item label="全量更新字典时间" class="flex-1">
                    <n-time-picker
                      v-model:formatted-value="formData.dictionaryTime"
                      format="HH:mm"
                      value-format="HH:mm"
                      class="w-[160px]"
                    />
                  </n-form-item>
                </div>

                <div class="flex gap-8">
                  <n-form-item label="更新字典间隔（分钟）" class="flex-1">
                    <div class="flex items-center">
                      <n-input-number
                        v-model:value="formData.dictionaryInterval"
                        :min="0"
                        :max="10080"
                        :step="1"
                        class="w-full max-w-[180px]"
                        @update:value="
                          val => {
                            if (val === null || val < 0) {
                              formData.dictionaryInterval = 0;
                            } else if (val > 10080) {
                              formData.dictionaryInterval = 10080;
                            }
                          }
                        "
                      />
                      <span class="hint-text ml-3">0表示不更新</span>
                    </div>
                  </n-form-item>

                  <n-form-item label="更新耗材效期状态时间设置" class="flex-1">
                    <n-time-picker
                      v-model:formatted-value="formData.expiryStatusTime"
                      format="HH:mm"
                      value-format="HH:mm"
                      class="w-[160px]"
                    />
                  </n-form-item>
                </div>
              </div>
            </n-collapse-item>

            <n-collapse-item title="视图获取统一开始时间" name="view-fetch">
              <div v-if="expandedNames.includes('view-fetch')" class="px-16 py-4">
                <n-spin :show="loadingViewFetch" description="加载中...">
                  <div class="flex gap-8">
                    <n-form-item label="启用视图获取统一开始时间" class="flex-1">
                      <n-switch v-model:value="viewFetchEnabled" />
                    </n-form-item>
                    <n-form-item label="视图获取开始时刻" class="flex-1">
                      <n-date-picker
                        v-model:formatted-value="viewFetchBeginTime"
                        type="datetime"
                        value-format="yyyy-MM-dd HH:mm:ss"
                        format="yyyy-MM-dd HH:mm:ss"
                        :disabled="!viewFetchEnabled"
                        style="width: 240px"
                      />
                      <n-button type="primary" class="ml-3" @click="handleSaveViewFetchTime">保存</n-button>
                      <span class="hint-text ml-3">用于统一控制待消耗/待上架/退库的首次读取时间</span>
                    </n-form-item>
                  </div>
                </n-spin>
              </div>
            </n-collapse-item>

            <n-collapse-item title="定时重启与取用确认" name="schedule">
              <div v-if="expandedNames.includes('schedule')" class="px-16 py-4 space-y-1">
                <div class="flex gap-8">
                  <div class="flex-1">
                    <n-form-item label="spd接口使用类型" class="flex-1">
                      <n-radio-group v-model:value="formData.spdinterfaceType">
                        <n-radio :value="0">诺浦系统</n-radio>
                        <n-radio :value="1">第三方系统</n-radio>
                      </n-radio-group>
                    </n-form-item>
                  </div>

                  <div class="flex-1">
                    <n-form-item label="前一日取用签字确认">
                      <n-radio-group v-model:value="formData.previousDayTakeConfirm">
                        <n-radio :value="true">启用</n-radio>
                        <n-radio :value="false">停用</n-radio>
                      </n-radio-group>
                    </n-form-item>

                    <n-form-item v-if="formData.previousDayTakeConfirm" label="">
                      <div class="p-4 rounded border border-gray-300 dark:border-gray-600">
                        <div class="text-sm mb-3">取用归还确认时间设置 - 每日按设定时间更新确认状态</div>
                        <div class="flex items-center">
                          <span class="mr-3">更新时间：</span>
                          <n-time-picker
                            v-model:formatted-value="formData.takeOrReturnConfirmTime"
                            format="HH:mm"
                            value-format="HH:mm"
                            class="w-[160px]"
                          />
                        </div>
                      </div>
                    </n-form-item>
                  </div>
                </div>

                <div class="flex gap-8">
                  <div class="flex-1"></div>

                  <div class="flex-1">
                    <n-form-item label="是否开启定时重启">
                      <n-radio-group v-model:value="formData.isEnableScheduledRestart">
                        <n-radio :value="true">是</n-radio>
                        <n-radio :value="false">否</n-radio>
                      </n-radio-group>
                    </n-form-item>
                    <n-form-item v-if="formData.isEnableScheduledRestart" label="">
                      <div class="p-4 rounded border border-gray-300 dark:border-gray-600">
                        <div class="text-sm mb-3">重启软件系统设置 - 每日按设定时间重启软件</div>
                        <div class="flex items-center">
                          <span class="mr-3">重启时间：</span>
                          <n-time-picker
                            v-model:formatted-value="formData.restartTime"
                            format="HH:mm"
                            value-format="HH:mm"
                            class="w-[160px]"
                          />
                        </div>
                      </div>
                    </n-form-item>
                  </div>
                </div>
              </div>
            </n-collapse-item>

            <n-collapse-item title="MQTT 配置" name="mqtt">
              <template #header-extra>
                <n-button
                  size="small"
                  secondary
                  :loading="restoringMqtt"
                  @click.stop="handleRestoreMqtt"
                >
                  恢复默认
                </n-button>
              </template>

              <div v-if="expandedNames.includes('mqtt')" class="px-16 py-4">
                <n-spin :show="loadingMqtt" description="MQTT 配置加载中...">
                  <div class="flex gap-8">
                    <n-form-item label="主机地址" class="flex-1">
                      <n-input v-model:value="mqttForm.host" placeholder="例如 192.168.0.10" />
                    </n-form-item>

                    <n-form-item label="端口" class="flex-1">
                      <div class="flex items-center">
                        <n-input-number
                          v-model:value="mqttForm.port"
                          :min="1"
                          :max="65535"
                          :step="1"
                          class="w-full max-w-[180px]"
                        />
                        <span class="hint-text ml-3">默认 8083</span>
                      </div>
                    </n-form-item>
                  </div>

                  <div class="flex gap-8">
                    <n-form-item label="连接路径" class="flex-1">
                      <div class="flex items-center">
                        <n-input v-model:value="mqttForm.path" placeholder="/mqtt" />
                        <span class="hint-text ml-3">自动补齐前导斜杠</span>
                      </div>
                    </n-form-item>

                    <n-form-item label="客户端 ID" class="flex-1">
                      <n-input v-model:value="mqttForm.clientId" placeholder="可留空自动生成" />
                    </n-form-item>
                  </div>

                  <div class="flex gap-8">
                    <n-form-item label="用户名" class="flex-1">
                      <n-input v-model:value="mqttForm.username" placeholder="可选" />
                    </n-form-item>

                    <n-form-item label="密码" class="flex-1">
                      <n-input
                        v-model:value="mqttForm.password"
                        type="password"
                        show-password-on="click"
                        placeholder="可选"
                      />
                    </n-form-item>
                  </div>
                </n-spin>
              </div>
            </n-collapse-item>

            <n-collapse-item title="应用版本与内网热更新" name="ota">
              <div v-if="expandedNames.includes('ota')" class="px-16 py-4 space-y-3">
                <div class="flex gap-8">
                  <n-form-item label="当前前端版本" class="flex-1">
                    <span class="hint-text">{{ otaStatus.currentVersion }}（构建：{{ buildTime }}）</span>
                  </n-form-item>
                  <n-form-item label="原生壳版本" class="flex-1">
                    <span class="hint-text">
                      {{ otaStatus.nativeVersion }}（Bundle：{{ otaStatus.currentBundleId }}）
                    </span>
                  </n-form-item>
                </div>

                <div class="flex gap-8">
                  <n-form-item label="内网更新清单地址" class="flex-1">
                    <span class="hint-text break-all">{{ otaStatus.manifestUrl || '未配置后端服务器地址' }}</span>
                  </n-form-item>
                </div>

                <div class="flex items-center gap-3">
                  <n-button
                    type="primary"
                    secondary
                    :loading="checkingOta"
                    :disabled="!otaStatus.isNative"
                    @click="handleCheckOtaUpdate"
                  >
                    检查并下载更新
                  </n-button>
                  <n-button
                    v-if="pendingOtaBundleId"
                    type="success"
                    @click="handleApplyPendingOta"
                  >
                    立即重启生效
                  </n-button>
                  <n-button
                    secondary
                    :loading="resettingOta"
                    :disabled="!otaStatus.isNative || otaStatus.currentBundleId === 'builtin'"
                    @click="handleResetOta"
                  >
                    回退内置版本
                  </n-button>
                  <span v-if="otaResultText" class="hint-text ml-2">{{ otaResultText }}</span>
                  <span v-else-if="!otaStatus.isNative" class="hint-text ml-2">
                    仅在 Android App 中支持热更新
                  </span>
                </div>
              </div>
            </n-collapse-item>
          </n-collapse>

          <!-- 操作按钮 -->
          <div class="pt-6 flex justify-end">
            <n-button type="primary" class="w-[120px]" @click="handleSave">保存</n-button>
          </div>
        </n-form>
      </n-card>
    </n-spin>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue';
import { useMessage } from 'naive-ui';
import { Settings } from '@vicons/ionicons5';
// 引入 API 方法
import { useSystemStore } from '@/store';
import {
  fetchSystemSettingList,
  updateSystemSettingList,
  getViewFetchBeginTime,
  setViewFetchBeginTime
} from '@/service/api/system';
// 引入系统状态管理
import { useVeinStore } from '@/store/modules/vein';
import { useMqttStore } from '@/store/mqtt';
import type { MqttConfig } from '@/utils/mqtt/configStorage';
import { sanitizeMqttConfig } from '@/utils/mqtt/configStorage';
import {
  applyDownloadedBundle,
  checkAndApplyOtaUpdate,
  getOtaStatus,
  resetToBuiltinBundle,
  type OtaStatus
} from '@/utils/ota';
const message = useMessage();
const systemStore = useSystemStore(); // 初始化系统状态管理
const mqttStore = useMqttStore();

// 页面加载状态
const loadingSystem = ref(true);
const loadingMqtt = ref(false);
const loadingViewFetch = ref(false);
const checkingOta = ref(false);
const resettingOta = ref(false);
const otaResultText = ref('');
const pendingOtaBundleId = ref('');
const buildTime = typeof PROJECT_BUILD_TIME === 'string' ? PROJECT_BUILD_TIME : '';
const otaStatus = ref<OtaStatus>({
  isNative: false,
  builtinVersion: typeof PROJECT_APP_VERSION === 'string' ? PROJECT_APP_VERSION : '0.0.0',
  currentVersion: typeof PROJECT_APP_VERSION === 'string' ? PROJECT_APP_VERSION : '0.0.0',
  currentBundleId: 'builtin',
  nativeVersion: 'web',
  manifestUrl: ''
});

async function loadOtaStatus() {
  otaStatus.value = await getOtaStatus();
}

async function handleCheckOtaUpdate() {
  checkingOta.value = true;
  otaResultText.value = '正在检查内网更新...';
  try {
    const result = await checkAndApplyOtaUpdate({ applyImmediately: false });
    otaResultText.value = result.message;
    await loadOtaStatus();
    if (result.status === 'downloaded' && result.bundleId) {
      pendingOtaBundleId.value = result.bundleId;
      window.$dialog?.info({
        title: '发现新版本并已下载',
        content: `${result.manifest?.version || ''} ${result.manifest?.notes ? `\n${result.manifest.notes}` : ''}\n是否立即重新加载生效？`,
        positiveText: '立即生效',
        negativeText: '下次重启生效',
        onPositiveClick: async () => {
          await applyDownloadedBundle(result.bundleId!);
        }
      });
    } else if (result.status === 'up-to-date') {
      message.success(result.message);
    } else if (result.status === 'native-update-required') {
      message.warning(result.message);
    } else if (result.status === 'error') {
      message.error(result.message);
    }
  } finally {
    checkingOta.value = false;
  }
}

async function handleApplyPendingOta() {
  if (!pendingOtaBundleId.value) return;
  await applyDownloadedBundle(pendingOtaBundleId.value);
}

async function handleResetOta() {
  window.$dialog?.warning({
    title: '回退到内置版本',
    content: '确认回退到 APK 内置的初始前端版本并重新加载？',
    positiveText: '确认回退',
    negativeText: '取消',
    onPositiveClick: async () => {
      resettingOta.value = true;
      try {
        await resetToBuiltinBundle();
      } catch {
        message.error('回退内置版本失败');
      } finally {
        resettingOta.value = false;
      }
    }
  });
}

// 折叠面板：默认只展开基础设置，重页面按需挂载
const expandedNames = ref<string[]>(['basic']);

// 测试连接状态

// 盘点方式选项
const inventoryCountingMethodOptions = [
  { label: '扫码枪', value: 'scanner' },
  { label: 'RFID读码器', value: 'RFIDReader' }
];

// 取还页选项
const takeReturnPageOptions = [
  { label: '扫码取用归还', value: 'scantakeReturn' },
  { label: '读码器取用归还', value: 'ReadertakeReturn' }
];
const veinStore = useVeinStore(); // 初始化指静脉状态管理

type MqttFormState = {
  host: string;
  port: number | null;
  path: string;
  username: string;
  password: string;
  clientId: string;
};

const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

const defaultMqttForm: MqttFormState = {
  host: '',
  port: 8083,
  path: '/mqtt',
  username: '',
  password: '',
  clientId: ''
};

const mqttForm = ref<MqttFormState>({ ...defaultMqttForm });
const restoringMqtt = ref(false);
// 视图获取统一开始时间
const viewFetchEnabled = ref<boolean>(false);
const viewFetchBeginTime = ref<string | null>(null);
const viewFetchLoaded = ref(false);

let viewFetchPromise: Promise<void> | null = null;
async function loadViewFetchTime() {
  if (viewFetchLoaded.value) return;
  if (viewFetchPromise) return viewFetchPromise;
  loadingViewFetch.value = true;
  viewFetchPromise = (async () => {
    try {
      const { data, error } = await getViewFetchBeginTime();
      if (!error) {
        const val = (data as any)?.value || '';
        viewFetchEnabled.value = Boolean(val);
        viewFetchBeginTime.value = val || null;
        viewFetchLoaded.value = true;
      }
    } catch (_) {
      // keep loaded=false to allow retry on re-open
    } finally {
      loadingViewFetch.value = false;
      viewFetchPromise = null;
    }
  })();
  return viewFetchPromise;
}

async function handleSaveViewFetchTime() {
  try {
    if (!viewFetchEnabled.value) {
      const { error } = await setViewFetchBeginTime({ enabled: false });
      if (error) return;
      window.$message?.success('视图获取统一开始时间已关闭');
      return;
    }
    if (!viewFetchBeginTime.value) {
      window.$message?.warning('请选择开始时刻');
      return;
    }
    const { error } = await setViewFetchBeginTime({ enabled: true, value: viewFetchBeginTime.value });
    if (error) return;
    window.$message?.success('视图获取统一开始时间已保存');
  } catch (e) {
    window.$message?.error('保存失败');
  }
}

function populateMqttForm(config: MqttConfig | null) {
  const merged: MqttFormState = {
    ...defaultMqttForm,
    ...(config || {})
  } as MqttFormState;
  const portValue = merged.port ?? defaultMqttForm.port;
  mqttForm.value = {
    host: merged.host ?? '',
    port: typeof portValue === 'number' && !Number.isNaN(portValue) ? portValue : defaultMqttForm.port,
    path: merged.path && merged.path.length > 0 ? merged.path : defaultMqttForm.path,
    username: merged.username ?? '',
    password: merged.password ?? '',
    clientId: merged.clientId ?? ''
  };
}

//

const mqttLoaded = ref(false);
let mqttLoadPromise: Promise<void> | null = null;
async function loadMqttConfigIntoForm() {
  if (mqttLoaded.value) return;
  if (mqttLoadPromise) return mqttLoadPromise;
  loadingMqtt.value = true;
  mqttLoadPromise = (async () => {
    try {
      const config = await systemStore.initMqttConfig({ baseUrl });
      populateMqttForm(config ?? null);
      mqttLoaded.value = true;
    } finally {
      loadingMqtt.value = false;
      mqttLoadPromise = null;
    }
  })();
  return mqttLoadPromise;
}

function buildMqttConfigFromForm(): MqttConfig {
  const sanitized = sanitizeMqttConfig({
    host: mqttForm.value.host,
    port: mqttForm.value.port ?? undefined,
    path: mqttForm.value.path,
    username: mqttForm.value.username,
    password: mqttForm.value.password,
    clientId: mqttForm.value.clientId
  });
  if (!sanitized.port || Number.isNaN(sanitized.port) || sanitized.port <= 0) {
    sanitized.port = defaultMqttForm.port ?? 8083;
  }
  if (!sanitized.path || sanitized.path.length === 0) {
    sanitized.path = defaultMqttForm.path;
  }
  return sanitized;
}

// 第一个输入框的引用
const firstInputRef = ref();
// 标记是否是首次自动聚焦
const isFirstAutoFocus = ref(true);
// 标记是否正在处理自动聚焦
const isHandlingAutoFocus = ref(false);
// 初始化 formData 时添加类型声明
const formData = ref({
  //
  systemName: '', // 系统名称
  systemApplicationScene: 'consumableHouse', // 系统首页锁定为耗材屋
  systemLoginMethods: [] as string[], // 系统其他登录方式：人脸识别、指静脉登录、NFC登录、指纹登录
  noOperationExitLoginWaitTime: 0, // 无操作时退出登录等待时长
  systemExitLoginDisplayPage: '登录页', // 系统退出登录后显示页：登录页、首页
  inventoryCountingMethod: 'RFIDReader', // 仅保留：RFID读码器、扫码枪
  inventoryCountingCycle: 0, // 库存盘点轮次
  inventoryCountingTime: 0, // 库存盘点时长
  fullInventoryMode: '', // 整库盘点模式
  reportCabinetDataInterval: 0, // 上报数据间隔
  previousDayTakeConfirm: true, // 前一日取用签字确认
  // isEnableInStationMessage: false, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
  isEnableScheduledRestart: false, // 是否开启定时重启
  restartTime: '00:00' as string | null, // 重启时间
  dictionaryTime: '00:00' as string | null, // 设定更新字典时间
  dictionaryInterval: 0, // 设定更新字典时间间隔，单位：分钟
  expiryStatusTime: '00:00' as string | null, // 设定更新耗材效期状态的时间
  consumeRecord: 0, // 获取商品消耗记录的时间间隔，分钟
  pendingTime: 0, // 获取待上架单的时间间隔，单位：分钟
  takeOrReturnConfirmTime: '00:00' as string | null, // 设定更新取用归还确认时间
  spdinterfaceType: 0, // 设定更新取用归还确认时间
  // 已移除高频盘点确认与开关门相关设置
  veinDetectionInterval: 1000, // 指静脉检测轮询间隔（毫秒）
  takeReturnPage: 'ReadertakeReturn', // 取用归还页面
  cameraDirection: 'up' // 摄像头方向
  // 已移除首页开关门模拟按钮
});

// 处理第一个输入框聚焦事件 - 防止安卓系统自动弹出软键盘
const handleFirstInputFocus = () => {
  // 如果是首次自动聚焦，则阻止软键盘弹出
  if (isFirstAutoFocus.value && !isHandlingAutoFocus.value) {
    isHandlingAutoFocus.value = true;
    // 立即失去焦点，防止软键盘弹出
    nextTick(() => {
      if (firstInputRef.value && firstInputRef.value.blur) {
        firstInputRef.value.blur();
      }
      isFirstAutoFocus.value = false;
      isHandlingAutoFocus.value = false;
    });
  }
};

// 处理第一个输入框失去焦点事件
const handleFirstInputBlur = () => {
  // 重置处理状态
  if (isHandlingAutoFocus.value) {
    isHandlingAutoFocus.value = false;
  }
};

const handleRestoreMqtt = async () => {
  try {
    restoringMqtt.value = true;
    const defaults = await systemStore.resetMqttConfig({ baseUrl });
    if (!defaults) {
      message.error('未找到默认 MQTT 配置文件');
      return;
    }
    populateMqttForm(defaults);
    mqttLoaded.value = true;
    await mqttStore.applyConfig(defaults);
    message.success('已恢复默认 MQTT 配置并重新连接');
  } catch (error) {
    console.error('恢复 MQTT 默认配置失败:', error);
    message.error('恢复 MQTT 默认配置失败');
  } finally {
    restoringMqtt.value = false;
  }
};

// 懒加载：仅阻塞系统设置加载，其余配置后台拉取或按需加载
onMounted(async () => {
  loadingSystem.value = true;
  try {
    const systemResponse = await fetchSystemSettingList();

    if (systemResponse.data) {
      // 更新表单数据，保持向后兼容
      formData.value = {
        ...formData.value,
        systemName: systemResponse.data!.systemName || '',
        systemApplicationScene: 'consumableHouse',
        systemLoginMethods: systemResponse.data!.systemLoginMethods || [],
        noOperationExitLoginWaitTime: systemResponse.data!.noOperationExitLoginWaitTime,
        systemExitLoginDisplayPage: systemResponse.data!.systemExitLoginDisplayPage || '登录页',
        inventoryCountingMethod: systemResponse.data!.inventoryCountingMethod || 'RFIDReader',
        fullInventoryMode: systemResponse.data!.fullInventoryMode || '',
        inventoryCountingCycle: systemResponse.data!.inventoryCountingCycle,
        inventoryCountingTime: systemResponse.data!.inventoryCountingTime,
        reportCabinetDataInterval: systemResponse.data!.reportCabinetDataInterval,
        previousDayTakeConfirm: systemResponse.data!.previousDayTakeConfirm,
        isEnableScheduledRestart: Boolean(systemResponse.data!.isEnableScheduledRestart),
        restartTime: systemResponse.data!.restartTime?.substring(0, 5) || null,
        dictionaryTime: systemResponse.data!.dictionaryTime?.substring(0, 5) || null,
        dictionaryInterval: systemResponse.data!.dictionaryInterval,
        expiryStatusTime: systemResponse.data!.expiryStatusTime?.substring(0, 5) || null,
        consumeRecord: systemResponse.data!.consumeRecord || 0,
        pendingTime: systemResponse.data!.pendingTime || 0,
        takeOrReturnConfirmTime: systemResponse.data!.takeOrReturnConfirmTime?.substring(0, 5) || null,
        spdinterfaceType: systemResponse.data!.spdinterfaceType || 0,
        veinDetectionInterval: systemResponse.data!.veinDetectionInterval ?? 1000,
        takeReturnPage: systemResponse.data!.takeReturnPage || 'ReadertakeReturn',
        cameraDirection: systemResponse.data!.cameraDirection || 'up'
      };
    }
  } catch (error) {
    console.log('获取系统设置列表失败:', error);
  } finally {
    loadingSystem.value = false;
  }

  // 非阻塞后台预热，避免“点保存”时才触发加载造成误判
  setTimeout(() => {
    void loadMqttConfigIntoForm();
    void loadViewFetchTime();
  }, 0);
});

watch(
  expandedNames,
  names => {
    if (names.includes('mqtt')) void loadMqttConfigIntoForm();
    if (names.includes('view-fetch')) void loadViewFetchTime();
    if (names.includes('ota')) void loadOtaStatus();
  },
  { deep: true }
);

const handleSave = async () => {
  try {
    // 保存前确保 MQTT 配置已就绪（未展开面板时也不应误报“未填写”）
    await loadMqttConfigIntoForm();

    const mqttConfig = buildMqttConfigFromForm();
    if (!mqttConfig.host) {
      message.error('请填写 MQTT 主机地址');
      return;
    }
    if (mqttConfig.port! < 1 || mqttConfig.port! > 65535) {
      message.error('MQTT 端口需在 1-65535 之间');
      return;
    }
    if (!mqttConfig.username || !mqttConfig.password) {
      message.error('请填写 MQTT 用户名与密码');
      return;
    }

    // 从请求数据中排除本地字段，只发送后端需要的字段
    const backendData = {
      ...formData.value,
      // 系统首页锁定为耗材屋
      systemApplicationScene: 'consumableHouse'
    };
    const requestData = {
      systemName: backendData.systemName, // 新增字段
      systemApplicationScene: backendData.systemApplicationScene, // 新增字段
      systemLoginMethods: backendData.systemLoginMethods, // 新增字段
      noOperationExitLoginWaitTime: backendData.noOperationExitLoginWaitTime,
      systemExitLoginDisplayPage: backendData.systemExitLoginDisplayPage, // 新增字段
      inventoryCountingMethod: backendData.inventoryCountingMethod, // 新增字段
      inventoryCountingCycle: backendData.inventoryCountingCycle,
      fullInventoryMode: backendData.fullInventoryMode, // 新增字段
      inventoryCountingTime: backendData.inventoryCountingTime,
      reportCabinetDataInterval: backendData.reportCabinetDataInterval,
      previousDayTakeConfirm: backendData.previousDayTakeConfirm, // 修改为布尔类型
      // isEnableInStationMessage: backendData.isEnableInStationMessage, // 站内信功能暂时不需要，但保留字段以保持接口兼容性
      isEnableScheduledRestart: backendData.isEnableScheduledRestart,
      restartTime: backendData.restartTime ? backendData.restartTime : null, // 补全秒数，处理空值情况
      dictionaryTime: backendData.dictionaryTime, // 设定更新字典时间
      expiryStatusTime: backendData.expiryStatusTime ? backendData.expiryStatusTime : null, // 设定更新耗材效期状态的时间
      consumeRecord: backendData.consumeRecord, // 获取商品消耗记录的时间间隔，分钟
      pendingTime: backendData.pendingTime, // 获取待上架单的时间间隔，单位：分钟
      takeOrReturnConfirmTime: backendData.takeOrReturnConfirmTime ? backendData.takeOrReturnConfirmTime : null, // 设定更新取用归还确认时间
      spdinterfaceType: backendData.spdinterfaceType, // 对接接口
      // 已移除高频盘点确认与开关门相关设置
      veinDetectionInterval: backendData.veinDetectionInterval, // 指静脉检测轮询间隔（毫秒）
      takeReturnPage: backendData.takeReturnPage, // 取用归还页面
      cameraDirection: backendData.cameraDirection // 摄像头方向
    };
    const { data, error } = await updateSystemSettingList(requestData as any); // 临时使用类型断言解决类型不匹配问题
    if (error) {
      message.error(`修改系统设置失败,错误信息:${data}`);
      return;
    }

    // 服务器地址维护不在此处处理，统一在登录页“服务器设置”维护

    // 保存 MQTT 配置并立即生效
    const persistedMqtt = await systemStore.saveMqttConfig(mqttConfig);
    populateMqttForm(persistedMqtt);
    await mqttStore.applyConfig(persistedMqtt);

    // 保存成功后，更新全局系统设置
    await systemStore.initSystemSettings({ force: true });

    // 实时更新指静脉检测配置
    veinStore.updateDetectionConfig(formData.value.veinDetectionInterval);

    // 实时更新登录方式配置
    veinStore.updateLoginMethodsConfig(formData.value.systemLoginMethods);

    message.success('设置保存成功，MQTT 配置已刷新');
  } catch (error) {
    console.error('更新系统设置失败:', error);
    message.error('保存失败，请检查控制台日志');
  }
};
</script>

<style scoped>
/* 系统设置页面容器样式 - 支持深色模式 */
.system-setting {
  @apply min-h-screen;
  /* 浅色模式背景 */
  background-color: #f9fafb;
  /* 深色模式下的边框 */
  border: 1px solid var(--n-border-color);
}

/* 深色模式下的背景色 */
.dark .system-setting {
  background-color: var(--n-color);
}

/* 表单项间距 */
.n-form-item {
  @apply mb-6;
}

/* 提示文本样式 - 支持深色模式 */
.hint-text {
  /* 浅色模式提示文本颜色 */
  color: #6b7280;
}

/* 深色模式下的提示文本 */
.dark .hint-text {
  color: var(--n-text-color-disabled);
}
</style>
