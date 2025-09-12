<template>
  <n-modal :show="visible" @update:show="$emit('update:visible', $event)">
    <n-card
      style="width: 600px"
      title="服务器设置"
      :header-style="{ padding: '20px 24px', fontSize: '20px' }"
      :content-style="{ padding: '0 24px 20px' }"
    >
      <n-form :model="formData" label-placement="left" label-width="120">
        <n-form-item label="后端服务器地址" required>
          <div class="flex items-center gap-2 w-full">
            <n-input
              v-model:value="formData.serverAddress"
              placeholder="例如: http://192.168.1.100:5099"
              class="flex-1"
              :status="serverAddressStatus"
              @blur="validateServerAddressInput"
            />
            <n-button
              size="small"
              type="primary"
              :loading="testingConnection"
              :disabled="!formData.serverAddress"
              @click="testServerConnection"
            >
              测试连接
            </n-button>
          </div>
          <div class="text-gray-500 text-sm mt-1">留空则使用默认配置 ({{ defaultServerAddress }})</div>
          <div v-if="serverAddressError" class="text-red-500 text-sm mt-1">
            {{ serverAddressError }}
          </div>
        </n-form-item>

        <n-form-item label="当前状态">
          <div class="flex items-center gap-2">
            <n-tag :type="connectionStatus.type">
              {{ connectionStatus.text }}
            </n-tag>
            <span class="text-sm text-gray-500">
              {{ currentServerUrl }}
            </span>
          </div>
        </n-form-item>
      </n-form>

      <template #footer>
        <n-divider class="!m-0" />
        <div class="flex justify-end gap-3 px-4 py-3">
          <n-button size="medium" @click="handleCancel">取消</n-button>
          <n-button size="medium" type="primary" :loading="saving" @click="handleSave">保存设置</n-button>
        </div>
      </template>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useMessage } from 'naive-ui';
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

// 表单数据
const formData = ref({
  serverAddress: ''
});

// 状态变量
const testingConnection = ref(false);
const saving = ref(false);
const serverAddressStatus = ref<'success' | 'warning' | 'error' | undefined>(undefined);
const serverAddressError = ref('');

// 获取默认服务器地址
const defaultServerAddress = computed(() => {
  const { url } = getServiceEnvConfig(import.meta.env);
  return url;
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

    const testUrls = [`${baseUrl}/api/health`, `${baseUrl}/api/system/getSystemSettingList`, `${baseUrl}/`];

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
      message.success('服务器连接测试成功！服务器可正常访问');
    } else {
      console.error('服务器连接测试失败:', lastError);
      message.error('服务器连接测试失败，请检查地址是否正确或服务器是否可访问');
    }
  } catch (error) {
    console.error('服务器连接测试失败:', error);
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

    // 更新请求baseURL（无论是否有自定义地址，都需要重新评估）
    const { updateRequestBaseURL } = await import('@/service/request');
    updateRequestBaseURL(formData.value.serverAddress.trim());

    // 强制刷新页面以确保所有请求都使用新配置
    setTimeout(() => {
      window.location.reload();
    }, 1000);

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
</script>

<style scoped>
.flex {
  display: flex;
}

.items-center {
  align-items: center;
}

.gap-2 {
  gap: 0.5rem;
}

.gap-3 {
  gap: 0.75rem;
}

.w-full {
  width: 100%;
}

.flex-1 {
  flex: 1;
}

.text-sm {
  font-size: 0.875rem;
}

.text-gray-500 {
  color: #6b7280;
}

.text-red-500 {
  color: #ef4444;
}

.mt-1 {
  margin-top: 0.25rem;
}

.justify-end {
  justify-content: flex-end;
}

.px-4 {
  padding-left: 1rem;
  padding-right: 1rem;
}

.py-3 {
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}
</style>
