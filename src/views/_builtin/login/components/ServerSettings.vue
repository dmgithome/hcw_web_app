<template>
  <n-modal :show="visible" @update:show="$emit('update:visible', $event)">
    <n-card
      class="settings-card"
      :title="''"
      :header-style="{ padding: '16px 20px' }"
      :content-style="{ padding: '0 20px 16px' }"
    >
      <div class="settings-header">
        <div class="settings-title">
          <div class="title-dot" />
          <div>
            <div class="title-text">服务器设置</div>
            <div class="title-sub">为应用配置后端 API 地址，保存后立即生效</div>
          </div>
        </div>
      </div>

      <n-grid :x-gap="16" :y-gap="16" :cols="24" class="mt-4">
        <n-gi :span="16">
          <n-form :model="formData" label-placement="top">
            <n-form-item label="后端服务器地址" required>
              <n-space vertical size="small" class="w-full">
                <n-input
                  v-model:value="formData.serverAddress"
                  placeholder="例如: http://192.168.2.62:5099 或 http://127.0.0.1:5099"
                  size="large"
                  :status="serverAddressStatus"
                  @blur="validateServerAddressInput"
                />

                <n-space wrap>
                  <n-tag v-for="s in suggestions" :key="s" class="suggestion" @click="applySuggestion(s)">
                    {{ s }}
                  </n-tag>
                </n-space>

                <n-space>
                  <n-button type="primary" :loading="testingConnection" @click="testServerConnection">
                    测试连接
                  </n-button>
                  <n-button @click="resetToDefault">使用默认 ({{ defaultServerAddress }})</n-button>
                </n-space>

                <n-alert :type="connectionStatus.type" :show-icon="true">
                  <div class="status-line">
                    <span class="status-text">{{ connectionStatus.text }}</span>
                    <span class="status-url">{{ currentServerUrl }}</span>
                  </div>
                  <template #icon>
                    <n-icon v-if="connectionStatus.type==='success'" color="#18a058">
                      <i class="i-ion:checkmark-circle-outline" />
                    </n-icon>
                    <n-icon v-else-if="connectionStatus.type==='warning'" color="#f0a020">
                      <i class="i-ion:alert-circle-outline" />
                    </n-icon>
                    <n-icon v-else color="#d03050">
                      <i class="i-ion:close-circle-outline" />
                    </n-icon>
                  </template>
                </n-alert>

                <div v-if="serverAddressError" class="error-text">
                  {{ serverAddressError }}
                </div>
              </n-space>
            </n-form-item>
          </n-form>
        </n-gi>
        <n-gi :span="8">
          <div class="tips-panel">
            <div class="tips-title">使用建议</div>
            <ul class="tips-list">
              <li>后端在 PC 上: 例如 <code>http://192.168.2.62:5099</code></li>
              <li>后端与前端同机(安卓 Termux): <code>http://127.0.0.1:5099</code></li>
              <li>保存后会自动刷新，新的地址立即生效</li>
              <li>若使用 http，已在 App 中放行明文访问</li>
            </ul>
          </div>
        </n-gi>
      </n-grid>

      <template #footer>
        <n-divider class="!m-0" />
        <div class="footer-bar">
          <n-button @click="handleCancel">取消</n-button>
          <n-button type="primary" :loading="saving" @click="handleSave">保存</n-button>
        </div>
      </template>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useMessage } from 'naive-ui';
import { useNetworkStore } from '@/store/modules/network';
import { getServiceEnvConfig } from '~/.env-config';

interface Props {
  visible: boolean;
}

interface Emits {
  (e: 'update:visible', value: boolean): void;
  (e: 'saved'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const message = useMessage();
const networkStore = useNetworkStore();

// 表单数据
const formData = ref({ serverAddress: '' });

// 状态变量
const testingConnection = ref(false);
const saving = ref(false);
const serverAddressStatus = ref<'success' | 'warning' | 'error' | undefined>(undefined);
const serverAddressError = ref('');

// 获取默认服务器地址
const defaultServerAddress = computed(() => getServiceEnvConfig(import.meta.env).url);

// 常用地址建议（动态构造）
const suggestions = computed(() => {
  const items = new Set<string>();
  const def = defaultServerAddress.value;
  if (def) items.add(def);
  // 用户当前给定的 PC 地址（本项目场景）
  items.add('http://192.168.2.62:5099');
  // 常见本机
  items.add('http://127.0.0.1:5099');
  return Array.from(items);
});

// 获取当前使用的服务器地址
const currentServerUrl = computed(() => {
  try {
    const systemSettings = localStorage.getItem('systemSettings');
    if (systemSettings) {
      const settings = JSON.parse(systemSettings);
      if (settings.serverAddress && settings.serverAddress.trim()) {
        return settings.serverAddress.trim();
      }
    }
  } catch (error) {
    console.warn('获取当前服务器地址失败:', error);
  }
  return defaultServerAddress.value;
});

// 连接状态
const connectionStatus = computed(() => {
  if (currentServerUrl.value === defaultServerAddress.value) {
    return { type: 'info' as const, text: '使用默认配置' };
  }
  return { type: 'success' as const, text: '使用自定义配置' };
});

// 监听弹窗显示状态，初始化表单数据
watch(
  () => props.visible,
  visible => {
    if (visible) {
      // 从localStorage加载当前设置
      try {
        const systemSettings = localStorage.getItem('systemSettings');
        if (systemSettings) {
          const settings = JSON.parse(systemSettings);
          formData.value.serverAddress = settings.serverAddress || '';
        } else {
          formData.value.serverAddress = '';
        }
      } catch (error) {
        formData.value.serverAddress = '';
      }

      // 重置状态
      serverAddressStatus.value = undefined;
      serverAddressError.value = '';
    }
  }
);

/**
 * 验证服务器地址格式
 */
const validateServerAddress = (address: string): { valid: boolean; message?: string } => {
  if (!address || !address.trim()) {
    return { valid: true }; // 空地址是允许的，表示使用默认配置
  }

  // URL格式验证
  const urlPattern = /^https?:\/\/[^\s/$.?#].[^\s]*$/;
  if (!urlPattern.test(address)) {
    return { valid: false, message: '服务器地址格式不正确，请使用 http:// 或 https:// 开头' };
  }

  // 检查是否包含端口号
  const hasPort = /:\d+/.test(address);
  if (!hasPort) {
    return { valid: false, message: '建议包含端口号，例如: http://192.168.1.100:5099' };
  }

  return { valid: true };
};

/**
 * 验证服务器地址输入
 */
const validateServerAddressInput = () => {
  const address = formData.value.serverAddress;

  if (!address || !address.trim()) {
    serverAddressStatus.value = undefined;
    serverAddressError.value = '';
    return;
  }

  const validation = validateServerAddress(address);
  if (validation.valid) {
    serverAddressStatus.value = 'success';
    serverAddressError.value = '';
  } else {
    serverAddressStatus.value = 'error';
    serverAddressError.value = validation.message || '';
  }
};

/**
 * 测试服务器连接
 */
const testServerConnection = async () => {
  if (!formData.value.serverAddress) {
    message.warning('请先输入服务器地址');
    return;
  }

  // 验证地址格式
  const validation = validateServerAddress(formData.value.serverAddress);
  if (!validation.valid) {
    message.error(validation.message || '服务器地址格式不正确');
    return;
  }

  testingConnection.value = true;
  try {
    // 尝试访问多个可能的健康检查接口
    const baseUrl = formData.value.serverAddress.endsWith('/')
      ? formData.value.serverAddress.slice(0, -1)
      : formData.value.serverAddress;

    const testUrls = [
      `${baseUrl}/api/v1/system/util/version`,
      `${baseUrl}/api/hv3/system/getSystemSettingList`,
      `${baseUrl}/`
    ];

    let success = false;
    let lastError = null;

    for (const testUrl of testUrls) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时

        const response = await fetch(testUrl, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json'
          }
        });

        clearTimeout(timeoutId);

        if (response.ok || response.status === 401 || response.status === 403) {
          // 200 OK, 401 Unauthorized, 403 Forbidden 都表示服务器可访问
          success = true;
          break;
        }
      } catch (error) {
        lastError = error;
        continue;
      }
    }

    if (success) {
      // 测试成功：更新全局网络状态为 Online，
      // 以便登录页去除“服务器不可达”提示并允许点击“确认”
      try {
        networkStore.markOnline();
      } catch (_) {
        // 忽略状态切换异常
      }
      message.success('服务器连接测试成功！服务器可正常访问');
    } else {
      console.error('服务器连接测试失败:', lastError);
      // 测试失败：同步为“服务器不可达/超时”离线状态，便于 UI 呈现
      try {
        networkStore.markOffline('server');
      } catch (_) {}
      message.error('服务器连接测试失败，请检查地址是否正确或服务器是否可访问');
    }
  } catch (error) {
    console.error('服务器连接测试失败:', error);
    try {
      networkStore.markOffline('server');
    } catch (_) {}
    message.error('服务器连接测试失败，请检查地址是否正确或服务器是否可访问');
  } finally {
    testingConnection.value = false;
  }
};

/**
 * 保存设置
 */
const handleSave = async () => {
  // 验证地址格式
  if (formData.value.serverAddress) {
    const validation = validateServerAddress(formData.value.serverAddress);
    if (!validation.valid) {
      message.error(validation.message || '服务器地址格式不正确');
      return;
    }
  }

  saving.value = true;
  try {
    // 保存到localStorage
    const currentSettings = localStorage.getItem('systemSettings');
    let settings = {};

    if (currentSettings) {
      try {
        settings = JSON.parse(currentSettings);
      } catch (error) {
        console.warn('解析现有设置失败:', error);
      }
    }

    // 更新服务器地址
    const newSettings = {
      ...settings,
      serverAddress: formData.value.serverAddress.trim()
    };

    localStorage.setItem('systemSettings', JSON.stringify(newSettings));

    // 更新请求baseURL（开发环境走代理，不覆盖为直连地址）
    const { updateRequestBaseURL } = await import('@/service/request');
    const usingProxy = import.meta.env.VITE_HTTP_PROXY === 'Y';
    if (usingProxy) {
      updateRequestBaseURL();
    } else {
      updateRequestBaseURL(formData.value.serverAddress.trim());
    }

    message.success('服务器设置保存成功！');
    emit('saved');
    emit('update:visible', false);
  } catch (error) {
    console.error('保存服务器设置失败:', error);
    message.error('保存设置失败，请重试');
  } finally {
    saving.value = false;
  }
};

/**
 * 取消操作
 */
const handleCancel = () => {
  emit('update:visible', false);
};

function applySuggestion(s: string) {
  formData.value.serverAddress = s;
  validateServerAddressInput();
}

function resetToDefault() {
  formData.value.serverAddress = defaultServerAddress.value || '';
  validateServerAddressInput();
}
</script>

<style scoped>
.settings-card {
  width: min(860px, 92vw);
  border-radius: 14px;
}
.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.settings-title {
  display: flex;
  align-items: center;
  gap: 12px;
}
.title-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: linear-gradient(135deg, #cadfff, #1a469a);
}
.title-text {
  font-size: 18px;
  font-weight: 600;
}
.title-sub {
  font-size: 12px;
  color: #909399;
}
.suggestion {
  cursor: pointer;
  user-select: none;
}
.status-line {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.status-text {
  font-weight: 500;
}
.status-url {
  font-size: 12px;
  color: #909399;
}
.error-text {
  color: #d03050;
  font-size: 12px;
}
.tips-panel {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 10px;
  padding: 12px 14px;
}
.tips-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}
.tips-list {
  margin: 0;
  padding-left: 16px;
  font-size: 12px;
  color: #666;
}
.footer-bar {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 10px 16px;
}
</style>
