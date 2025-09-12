<template>
  <n-form ref="formRef" :model="model" :rules="rules" size="large" :show-label="false">
    <n-form-item path="userName">
      <!-- 去除前后空格 -->
      <n-input
        v-model:value="model.userName"
        type="text"
        :placeholder="$t('page.login.common.userNamePlaceholder')"
        :allow-input="(value: string) => !value.startsWith(' ') && !value.endsWith(' ')"
      />
    </n-form-item>
    <n-form-item path="password">
      <n-input
        v-model:value="model.password"
        type="password"
        show-password-on="click"
        :placeholder="$t('page.login.common.passwordPlaceholder')"
        :allow-input="(value: string) => !value.startsWith(' ') && !value.endsWith(' ')"
      />
    </n-form-item>
    <n-space :vertical="true" :size="24">
      <!-- <div class="flex-y-center justify-between">
        <n-checkbox v-model:checked="rememberMe">{{ $t('page.login.pwdLogin.rememberMe') }}</n-checkbox>
        <n-button :text="true" @click="toLoginModule('reset-pwd')">
          {{ $t('page.login.pwdLogin.forgetPassword') }}
        </n-button>
      </div> -->
      <n-button
        type="primary"
        size="medium"
        style="min-width: 80px !important"
        :block="true"
        :round="true"
        :loading="auth.loginLoading"
        :disabled="isSubmitDisabled"
        @click="handleSubmit"
      >
        {{ $t('page.login.common.confirm') }}
      </n-button>
      <div class="flex-y-center justify-between">
        <!-- <n-button class="flex-1" :block="true" @click="toLoginModule('code-login')">
          {{ loginModuleLabels['code-login'] }}
        </n-button>
        <div class="w-12px"></div>
        <n-button class="flex-1" :block="true" @click="toLoginModule('register')">
          {{ loginModuleLabels.register }}
        </n-button> -->
      </div>
    </n-space>
    <!-- <other-account @login="handleLoginOtherAccount" /> -->
  </n-form>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from 'vue';
import type { FormInst, FormRules } from 'naive-ui';
import { loginModuleLabels } from '@/constants';
import { REGEXP_PWD } from '@/config';
import { useAuthStore } from '@/store';
import { useRouterPush } from '@/composables';
import { formRules } from '@/utils';
// import { OtherAccount } from './components';

const auth = useAuthStore();
const { login } = useAuthStore();
const { toLoginModule } = useRouterPush();

const formRef = ref<HTMLElement & FormInst>();

const model = reactive({
  userName: '',
  password: ''
});

const rules: FormRules = {
  password: formRules.pwd
};

const rememberMe = ref(false);

// 计算属性：当用户名、密码为空或密码格式不正确时禁用确定按钮
const isSubmitDisabled = computed(() => {
  // 检查用户名和密码是否为空
  if (!model.userName.trim() || !model.password.trim()) {
    return true;
  }

  // 检查密码格式是否符合要求
  if (!REGEXP_PWD.test(model.password)) {
    return true;
  }

  return false;
});

async function handleSubmit() {
  // 如果按钮被禁用，直接返回
  if (isSubmitDisabled.value) {
    return;
  }

  await formRef.value?.validate();

  const { userName, password } = model;

  login(userName, password);
}

// function handleLoginOtherAccount(param: { userName: string; password: string }) {
//   const { userName, password } = param;
//   login(userName, password);
// }
</script>

<style scoped></style>
