<template>
  <!-- 首页屏幕方向响应式设计说明：
       本页面现已支持横屏/竖屏自动适配，采用以下技术实现：
       1. JavaScript动态检测：使用window.innerWidth和window.innerHeight判断屏幕方向
       2. 响应式样式计算：通过computed属性为不同方向提供不同的卡片尺寸
       3. CSS媒体查询：使用@media (orientation: portrait/landscape)优化布局
       4. 视窗单位适配：横屏和竖屏模式下使用不同的vw/vh比例

       横屏模式（如1920x1080）：
       - 低值柜：入库出库卡片 w-[18vw] h-[23vh]，预警卡片 w-[16vw] h-[23vh]
       - 高值柜：小卡片 w-[13vw] h-[33vh]，中卡片 w-[15vw] h-[39vh]，预警 w-[42vw] h-[11vh]

       竖屏模式（如1080x1920）：
       - 低值柜：入库出库卡片 w-[35vw] h-[18vh]，预警卡片 w-[30vw] h-[18vh]
       - 高值柜：小卡片 w-[25vw] h-[20vh]，中卡片 w-[30vw] h-[25vh]，预警 w-[80vw] h-[8vh]

       这样确保了在屏幕旋转时，界面能够自动重新布局并保持最佳的用户体验。 -->
  <!-- 背景色从主题中获取theme -->
  <n-layout
    :class="['h-screen', { 'android-optimized-home': isAndroidBuild }]"
    style="opacity: 1; background: var(--hcw-bg-main); display: flex; flex-direction: column"
  >
    <!-- Header -->
    <Header ref="headerRef" class="header" />
    <!-- <Header @toggleLayout="(val) => showLowValueLayout = val" :showToggleButton="false"/> -->

    <!-- Content Area -->
    <div
      class="flex-1 p-4 min-h-[calc(100vh-4rem)]"
      style="background: linear-gradient(135deg, #02122a 0%, #031939 100%)"
    >
      <!-- 顶部状态条已移至标题栏，这里移除右侧浮层 -->

      <!-- 耗材屋首页（唯一首页） -->
      <div class="flex-1 p-4 consumable-house">
        <!-- 顶部功能模块卡片 -->
        <div
          class="w-full h-full flex flex-wrap justify-center items-center content-center gap-8 p-8 consumable-house-grid"
        >
          <div
            v-for="func in menuFunctions"
            v-show="func.name !== 'open'"
            :key="func.name"
            :class="[
              'glass-card',
              'consumable-card',
              'cursor-pointer',
              { 'card-pressed': pressedKey === func.name }
            ]"
            role="button"
            tabindex="0"
            @pointerdown.prevent.stop="handleCardPointerDown(func)"
            @pointerup="handleCardPointerUp(func)"
            @pointercancel="clearCardPressed(func.name)"
            @pointerleave="clearCardPressed(func.name)"
            @keyup.enter.prevent="handleCardKeyActivate(func)"
            @keyup.space.prevent="handleCardKeyActivate(func)"
            @click.prevent="handleCardClickFallback(func)"
          >
            <div class="consumable-card-icon">
              <n-icon :component="func.meta.icon" size="48" color="#ffffff" />
            </div>
            <span class="consumable-card-title">
              {{ func.meta.title }}
            </span>
          </div>
        </div>
      </div>

      <!-- Function Drawer -->
      <n-drawer
        v-model:show="showDrawer"
        style="width: 100%"
        placement="right"
        :display-directive="isAndroidBuild ? 'show' : 'if'"
        :trap-focus="!isAndroidBuild"
        :block-scroll="!isAndroidBuild"
        :mask-closable="false"
        class="rounded-l-lg"
        :auto-focus="false"
        @mask-click="handleDrawerMaskClick"
        @after-enter="handleDrawerAfterEnter"
        :style="{
          backgroundImage: 'white', //'url(/highvalue/login-background.png)'
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          justifyContent: 'center' // 新增此行实现垂直居中
        }"
      >
        <n-drawer-content :title="null" :closable="false">
          <!-- 自定义顶部区域：左侧主页+tab，右侧用户信息 -->
          <div class="flex items-center justify-between mb-4" style="height: 45px; width: 100%">
            <div class="flex items-center">
              <img
                src="/highvalue/returnhome.png"
                style="width: 58px; height: 58px; margin-right: 24px; margin-top: 1px; cursor: pointer"
                decoding="async"
                @click="backHome"
              />
              <!-- 子菜单 -->
              <n-tabs
                v-if="subMenus.length && activeFunction?.name !== 'record'"
                v-model:value="activeTab"
                type="line"
                :default-focused="false"
              >
                <n-tab v-for="menu in subMenus" :key="menu.name" :name="menu.name">
                  {{ menu.meta.title }}
                </n-tab>
              </n-tabs>
            </div>
            <div
              v-if="showHeaderUserInfo"
              class="flex items-center text-white text-base font-semibold leading-tight pr-4"
            >
              <span>{{ headerUserName }}</span>
              <span v-if="headerUserRoleLabel" class="ml-2">- {{ headerUserRoleLabel }}</span>
            </div>
          </div>

          <!-- 显示对应组件的内容（两阶段挂载：先出抽屉壳层，再挂重组件） -->
          <div v-if="!drawerReady" class="drawer-skeleton">
            <div class="drawer-skeleton__line"></div>
            <div class="drawer-skeleton__line drawer-skeleton__line--short"></div>
            <div class="drawer-skeleton__block"></div>
            <div class="drawer-skeleton__block drawer-skeleton__block--small"></div>
          </div>
          <div v-else-if="hasSubComponents">
            <template v-if="activeFunction?.name !== 'record'">
              <keep-alive :max="3">
                <component
                  :is="activeComponent"
                  :selected-material="selectedMaterial"
                  @apply-stock="handleMaterialSelect"
                  @clear-stock="clearSelectedMaterial"
                  @vue:mounted="handleFeatureComponentMounted"
                />
              </keep-alive>
            </template>

            <!-- 记录查询页面 -->
            <div v-else>
              <!-- 移除slot覆盖，使用RecordQuery组件的默认样式 -->
              <RecordQuery
                ref="recordQueryRef"
                :images="recordImages"
                :titles="subMenus.map(m => m?.meta.title || '')"
                @item-click="handleRecordClick"
              />
              <keep-alive :max="3">
                <component
                  :is="activeComponent"
                  :selected-material="selectedMaterial"
                  @clear-stock="clearSelectedMaterial"
                  @apply-stock="handleMaterialSelect"
                  @vue:mounted="handleFeatureComponentMounted"
                />
              </keep-alive>
            </div>
          </div>

          <div v-else>
            <keep-alive :max="3">
              <component
                :is="activeTab"
                :selected-material="selectedMaterial"
                @apply-stock="handleMaterialSelect"
                @clear-stock="clearSelectedMaterial"
                @vue:mounted="handleFeatureComponentMounted"
              />
            </keep-alive>
          </div>
        </n-drawer-content>
      </n-drawer>
    </div>
    <!-- 关门盘点弹窗与实时盘点 Loading 已移除，取用/归还流程改为在各业务页内独立处理 -->
    <TakeConfirm />
  </n-layout>
</template>

<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { NIcon, NTab, NTabs, useMessage } from 'naive-ui';
import { userRoleLabels } from '@/constants';
// 图标等在 homeConfig 中集中维护，此处无需重复引入
// import { useThemeStore } from '@/store';
// 已移除开门API
// 关门盘点全局处理器已移除，各业务页自行订阅 RFID 消息
import RecordQuery from '@/components/common/record-query.vue';
import { useRouterPush } from '@/composables';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '~/src/store';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import TakeConfirm from './takeConfirm/index.vue';
import Header from './component/Header.vue';
import { functions, warmHomeFunctionComponents } from './homeConfig';
// 首页内直接嵌入 读码取用/读码归还 两个页面作为 Tab
// 已移除高频RFID提示对话框组件

// 订阅mqtt 消息
const mqttStore = useMqttStore();
const systemStore = useSystemStore();
const authStore = useAuthStore();
const message = useMessage();
const { toLogin } = useRouterPush();
const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
const isPerfDebug = isAndroidBuild && (import.meta.env.DEV || localStorage.getItem('__android_perf_debug') === '1');
const supportsPointerEvent = typeof window !== 'undefined' && 'PointerEvent' in window;

function nowMs() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function perfMark(name: string) {
  if (!isPerfDebug || typeof performance === 'undefined') return;
  performance.mark(name);
}

function perfMeasure(name: string, start: string, end: string) {
  if (!isPerfDebug || typeof performance === 'undefined') return;
  try {
    performance.measure(name, start, end);
    const entries = performance.getEntriesByName(name);
    const latest = entries[entries.length - 1];
    if (latest) {
      console.log(`[perf-home] ${name}: ${latest.duration.toFixed(1)}ms`);
    }
  } catch {
    // 忽略缺失 mark 的情况，避免影响主流程
  } finally {
    performance.clearMeasures(name);
  }
}
// 首页菜单功能顺序（优先展示：耗材取用、耗材归还）
const menuFunctions = computed(() => {
  const first = ['take_read', 'return_read'];
  const map = new Map(functions.map(f => [f.name, f] as const));
  const head = first.map(n => map.get(n)).filter(Boolean) as any[];
  const tail = functions.filter(f => !first.includes(f.name));
  return [...head, ...tail];
});

// 顶部抽屉右侧用户信息（所有业务界面统一展示）
const headerUserName = computed(() => authStore.userInfo?.userName || '未登录');
const headerUserRoleLabel = computed(() => {
  const role = authStore.userInfo?.userRole;
  return role && userRoleLabels[role as Auth.RoleType] ? userRoleLabels[role as Auth.RoleType] : role || '';
});
const showHeaderUserInfo = computed(() => Boolean(authStore.userInfo?.userName));

// 监听 localStorage 变更（跨标签/窗口同步系统设置等）
const handleStorageChange = (e: StorageEvent) => {
  try {
    if (e.key === 'systemSettings') {
      // 强制刷新系统设置并同步请求基址/标题
      systemStore.initSystemSettings({ force: true });
      const next = e.newValue ? JSON.parse(e.newValue) : null;
      if (next && next.systemName) {
        document.title = next.systemName;
      }
    }
  } catch (err) {
    console.warn('处理 localStorage 变更失败: ', err);
  }
};

onMounted(async () => {
  console.log('🚀 首页组件挂载开始');

  recordImages.value = [
    new URL('@/assets/record/take.png', import.meta.url).href,
    new URL('@/assets/record/return.png', import.meta.url).href,
    new URL('@/assets/record/put.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/apply.png', import.meta.url).href,
    new URL('@/assets/record/trace.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href,
    new URL('@/assets/record/returnStock.png', import.meta.url).href
  ];

  await systemStore.initSystemSettings();
  document.title = systemStore.systemSettings?.systemName || '智能柜管理系统';

  // 获取货柜列表
  deviceStore.fetchDevices();

  systemStore.updateInventoryType('home');
  // 每秒仅执行业务轮询，避免在主页组件内更新时钟引起整页重渲染
  // 已移除自动提交逻辑：仅保留人工提交

  handleMqttMessage(); // 监听mqtt盘点消息

  // 添加localStorage变化监听器
  window.addEventListener('storage', handleStorageChange);

  const idleCallback = (cb: () => void) => {
    if ('requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (fn: () => void) => number }).requestIdleCallback(cb);
      return;
    }
    window.setTimeout(cb, 0);
  };

  // 预热高频模块，降低首次点击冷启动开销
  idleCallback(() => {
    warmHomeFunctionComponents(['take_read', 'return_read', 'system_setting']);
  });

  console.log('✅ 首页组件挂载完成');
});
const headerRef = ref<InstanceType<typeof Header>>();
// 新增记录图片数组
const recordImages = ref<string[]>([]);

const testTimer: NodeJS.Timeout | null = null;
const router = useRouter();
// 抽屉控制
const showDrawer = ref<boolean>(false);
const drawerReady = ref(false);
const pressedKey = ref('');
const tapLock = ref(false);
let pendingOpenFrame: number | null = null;
let pendingReadyFrame: number | null = null;
let maskUnlockTimer: number | null = null;
const pendingMountAfterEnter = ref(false);
const suppressClickUntil = ref(0);
const maskCloseLocked = ref(false);
const currentComponent = ref<{ name: string; meta: {} } | null>(null); // 当前激活的组件
const selectedMaterial = ref<any>(null);
const activeFunction = ref<any>(null);
const activeTab = ref<string>('');
const recordQueryRef = ref<InstanceType<typeof RecordQuery>>();
const deviceStore = useDeviceStore();

const subMenus = computed(() => {
  // activeFunction.value?.children || []
  // 如果是入库退库，需要计算显示那些菜单
  if (activeFunction.value?.name === 'management' && activeFunction.value.children.length > 0) {
    let subMenus = activeFunction.value?.children;
    // 需要根据业务设置中onShelfInboundMethod和onShelfOutboundMethod的值来决定显示哪些菜单
    // const inboundMethod = systemStore.businessSettings?.onShelfInboundMethod || 'all';
    // const outboundMethod = systemStore.businessSettings?.outboundMethod || 'all';
    const { onShelfInboundMethod, outboundMethod } = systemStore.businessSettings || {};
    const managementMap = {
      management_none: onShelfInboundMethod === 'noOrder' ? 'management_none' : '',
      management_return: outboundMethod === 'noOrder' ? 'management_return' : '',
      // 有单读码入库/退库 在“有单模式”下展示
      management_readerOrder: onShelfInboundMethod === 'hasOrder' ? 'management_readerOrder' : '',
      management_readerOrderReturn: outboundMethod === 'hasOrder' ? 'management_readerOrderReturn' : ''
    };

    subMenus =
      subMenus?.filter((menu: { name: string | number }) => {
        const flagName = managementMap[menu.name as keyof typeof managementMap];

        if (!flagName && flagName !== '') return true;

        return managementMap[
          flagName as unknown as
            | 'management_none'
            | 'management_return'
            | 'management_readerOrder'
            | 'management_readerOrderReturn'
        ];
      }) || [];
    if (currentComponent.value) {
      if (
        ['management_none', 'management_return', 'management_readerOrder', 'management_readerOrderReturn'].includes(
          currentComponent.value.name
        )
      ) {
        activeTab.value = currentComponent.value.name;
      } else {
        activeTab.value = subMenus[0]?.name || '';
      }
    } else {
      activeTab.value = subMenus[0]?.name || '';
    }
    return subMenus;
  } else if (activeFunction.value?.name === 'alert') {
    let subMenus = activeFunction.value?.children;
    const { isEnableExpiryWarning, isEnableOverprivilegeWarning, isEnableTakeUnreturnWarning, isEnableStockWarning } =
      systemStore.businessSettings || {};
    // 使用对象映射优化条件判断
    const alertFilterMap = {
      alert_take: 'isEnableTakeUnreturnWarning',
      alert_overtake: 'isEnableOverprivilegeWarning',
      alert_expiry: 'isEnableExpiryWarning',
      alert_inventory: 'isEnableStockWarning',
      alert_disabled:
        isEnableExpiryWarning || isEnableOverprivilegeWarning || isEnableTakeUnreturnWarning || isEnableStockWarning
          ? ''
          : 'alert_disabled'
    };

    subMenus =
      subMenus?.filter((menu: { name: string | number }) => {
        const flagName = alertFilterMap[menu.name as keyof typeof alertFilterMap];
        if (flagName === 'alert_disabled') return true;
        return systemStore.businessSettings?.[
          flagName as
            | 'isEnableTakeUnreturnWarning'
            | 'isEnableOverprivilegeWarning'
            | 'isEnableExpiryWarning'
            | 'isEnableStockWarning'
        ];
      }) || [];

    activeTab.value = subMenus[0]?.name || '';
    return subMenus;
  }
  activeTab.value =
    (activeFunction.value?.children && activeFunction.value?.children.length) > 0
      ? activeFunction.value?.children[0].name
      : activeFunction.value?.meta.component;
  return activeFunction.value?.children || [];
});

const hasSubComponents = computed(() => {
  return subMenus.value.length > 0;
});
const activeComponent = computed(() => {
  if (hasSubComponents.value) {
    const found = subMenus.value.find((m: { name: string }) => m.name === activeTab.value);
    return found ? found.meta.component : subMenus.value[0]?.meta.component;
  }
  return activeFunction.value?.meta.component;
});
// 实时时间显示
// 移除主页组件内的时钟响应式状态（时间显示在 Header 组件内独立维护）
// 已移除自动提交定时器
const currentUserId = computed(() => authStore.userInfo?.userId ?? '');

watch(showDrawer, (newVal: any) => {
  if (!newVal) {
    drawerReady.value = false;
    tapLock.value = false;
    pressedKey.value = '';
    pendingMountAfterEnter.value = false;
    maskCloseLocked.value = false;
    if (pendingOpenFrame !== null) {
      cancelAnimationFrame(pendingOpenFrame);
      pendingOpenFrame = null;
    }
    if (pendingReadyFrame !== null) {
      cancelAnimationFrame(pendingReadyFrame);
      pendingReadyFrame = null;
    }
    if (maskUnlockTimer !== null) {
      window.clearTimeout(maskUnlockTimer);
      maskUnlockTimer = null;
    }
    // 添加延迟确保组件完全卸载后重新订阅 MQTT
    setTimeout(() => {
      handleMqttMessage();
    }, 100);
  }
});

watch(
  () => authStore.getIsSameUser,
  newVal => {
    if (newVal === false) {
      showDrawer.value = false;
      activeFunction.value = null;
      drawerReady.value = false;
    }
  }
);

watch(currentUserId, newVal => {
  if (
    newVal === '' &&
    systemStore.systemSettings &&
    systemStore.systemSettings.systemExitLoginDisplayPage === 'homepage'
  ) {
    showDrawer.value = false;
  }
});

// 原有的定时器函数已移除，使用统一定时器管理

function resolveDefaultTab(item: any, child?: any) {
  if (child) return child.name;
  return item.redirect || (item.children && item.children.length > 0 ? item.children[0].name : item.meta.component);
}

function warmFunctionEntry(item: any) {
  const warmTargets = [item.name];
  const defaultChildName = item.redirect || item?.children?.[0]?.name;
  if (typeof defaultChildName === 'string') {
    warmTargets.push(defaultChildName);
  }
  warmHomeFunctionComponents(warmTargets);
}

function scheduleDrawerReady() {
  if (pendingReadyFrame !== null) {
    cancelAnimationFrame(pendingReadyFrame);
  }
  pendingReadyFrame = requestAnimationFrame(() => {
    drawerReady.value = true;
    tapLock.value = false;
    pendingMountAfterEnter.value = false;
    pendingReadyFrame = null;
  });
}

function lockMaskCloseBriefly() {
  if (!isAndroidBuild) return;
  maskCloseLocked.value = true;
  if (maskUnlockTimer !== null) {
    window.clearTimeout(maskUnlockTimer);
  }
  maskUnlockTimer = window.setTimeout(() => {
    maskCloseLocked.value = false;
    maskUnlockTimer = null;
  }, 260);
}

function handleDrawerMaskClick() {
  if (maskCloseLocked.value) return;
  showDrawer.value = false;
}

function handleDrawerAfterEnter() {
  if (!pendingMountAfterEnter.value) return;
  scheduleDrawerReady();
}

function openDrawerWithDeferredMount(item: any, child?: any) {
  if (tapLock.value) return;
  const openingFromClosed = !showDrawer.value;

  tapLock.value = true;
  drawerReady.value = false;
  showDrawer.value = true;
  lockMaskCloseBriefly();
  pendingMountAfterEnter.value = openingFromClosed;
  perfMark('home_drawer_visible');
  perfMeasure('home_pointer_to_drawer_visible', 'home_card_pointerdown', 'home_drawer_visible');

  if (pendingOpenFrame !== null) {
    cancelAnimationFrame(pendingOpenFrame);
  }
  if (pendingReadyFrame !== null) {
    cancelAnimationFrame(pendingReadyFrame);
    pendingReadyFrame = null;
  }

  pendingOpenFrame = requestAnimationFrame(() => {
    activeFunction.value = item;
    currentComponent.value = child ? { name: child.name, meta: child.meta || {} } : null;
    activeTab.value = resolveDefaultTab(item, child);
    if (!openingFromClosed) {
      scheduleDrawerReady();
    }
    pendingOpenFrame = null;
  });
}

const handleFunctionClick = (item: any, child?: any) => {
  if (!headerRef.value?.isLoggedIn) {
    window.$message?.warning('请先登录！');
    toLogin(); // 自动跳转到登录页
    return;
  }
  openDrawerWithDeferredMount(item, child);
};

function handleCardPointerDown(func: any) {
  pressedKey.value = func.name;
  suppressClickUntil.value = nowMs() + 700;
  perfMark('home_card_pointerdown');
  warmFunctionEntry(func);
}

function clearCardPressed(key?: string) {
  if (!key || pressedKey.value === key) {
    pressedKey.value = '';
  }
}

function handleCardPointerUp(func: any) {
  if (pressedKey.value && pressedKey.value !== func.name) return;
  clearCardPressed(func.name);
  handleFunctionClick(func);
}

function handleCardClickFallback(func: any) {
  // pointer 事件可用时忽略 click 回退，避免安卓上 pointer/click 双触发
  if (supportsPointerEvent || nowMs() < suppressClickUntil.value || tapLock.value) return;
  handleFunctionClick(func);
}

function handleCardKeyActivate(func: any) {
  warmFunctionEntry(func);
  perfMark('home_card_pointerdown');
  handleFunctionClick(func);
}

function handleFeatureComponentMounted() {
  perfMark('home_feature_component_mounted');
  perfMeasure('home_pointer_to_feature_mounted', 'home_card_pointerdown', 'home_feature_component_mounted');
  perfMeasure('home_drawer_to_feature_mounted', 'home_drawer_visible', 'home_feature_component_mounted');
}

// 已移除模拟开关门功能

// 接收预警组件传递的数据
const handleMaterialSelect = (params: { type: string; material?: any; isRecordValue?: number }) => {
  const { type, material, isRecordValue } = params;
  selectedMaterial.value = material;

  // 递归查找函数
  const findFunctionByType = (items: any[]): any => {
    for (const item of items) {
      if (item.name === type) return { item, isChild: false };
      if (item.children) {
        const child = item.children.find((c: any) => c.name === type);
        if (child) return { item: child, parent: item, isChild: true };
      }
    }
    return null;
  };

  const result = findFunctionByType(functions);
  if (result) {
    if (result.isChild) {
      currentComponent.value = result.item;
      // 子级需要传递父级信息
      handleFunctionClick(
        result.parent,
        result.item // 只保留当前子项
      );
    } else {
      currentComponent.value = null;
      // 一级直接调用
      handleFunctionClick(result.item);
    }
  }
  if (isRecordValue) {
    nextTick(() => {
      if (recordQueryRef.value) {
        recordQueryRef.value.handleCardClick(isRecordValue);
      } else {
        console.error('RecordQuery组件未正确挂载');
      }
    });
  }
};

const clearSelectedMaterial = () => {
  selectedMaterial.value = null; // 清空选中物料数据
  currentComponent.value = { name: activeTab.value, meta: {} }; // 清空当前组件
};

// 返回首页
function backHome() {
  showDrawer.value = false;
  drawerReady.value = false;
  // 跳转到首页功能模块
  currentComponent.value = null;
  activeFunction.value = null;
  router.push({ name: 'home' });
}

function handleMqttMessage() {
  // 首页不再做全局关门盘点，仅由具体业务页面订阅并处理 RFID 消息
}

// 第二个onMounted已合并到第一个onMounted中

// 旧的预警定时器函数已移除，使用统一定时器管理

// 旧的场景变化监听器已移除，使用统一的监听器管理

onBeforeUnmount(() => {
  // 将 timer 显式转换为 number 类型
  // 无自动提交定时器可清理
  if (testTimer) {
    clearInterval(testTimer);
  }
  if (pendingOpenFrame !== null) {
    cancelAnimationFrame(pendingOpenFrame);
    pendingOpenFrame = null;
  }
  if (pendingReadyFrame !== null) {
    cancelAnimationFrame(pendingReadyFrame);
    pendingReadyFrame = null;
  }
  if (maskUnlockTimer !== null) {
    window.clearTimeout(maskUnlockTimer);
    maskUnlockTimer = null;
  }
  const exitPage = systemStore.systemSettings?.systemExitLoginDisplayPage || 'loginpage';
  if (exitPage === 'homepage') {
    // 保持在首页
  } else {
    router.push('/login');
  }

  // alertTimer已移除，使用统一定时器管理

  // 清理localStorage变化监听器
  window.removeEventListener('storage', handleStorageChange);
});

const handleRecordClick = (index: number) => {
  activeTab.value = subMenus.value[index].name;
};

// 重复的卸载清理已移除，统一在onBeforeUnmount中处理
</script>

<style scoped>
.drawer-skeleton {
  padding: 12px 8px;
}

.drawer-skeleton__line {
  height: 20px;
  margin-bottom: 12px;
  border-radius: 8px;
  background: linear-gradient(90deg, rgba(148, 163, 184, 0.16), rgba(148, 163, 184, 0.3), rgba(148, 163, 184, 0.16));
}

.drawer-skeleton__line--short {
  width: 45%;
}

.drawer-skeleton__block {
  height: 180px;
  margin-top: 14px;
  border-radius: 14px;
  background: rgba(148, 163, 184, 0.14);
}

.drawer-skeleton__block--small {
  height: 110px;
}

.glass-card {
  background: rgba(30, 41, 59, 0.6) !important;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37) !important;
  transition:
    transform 0.22s ease,
    background-color 0.22s ease,
    border-color 0.22s ease,
    box-shadow 0.22s ease;
  border-radius: 16px !important;
  overflow: hidden;
}

.glass-card:hover {
  transform: translateY(-4px);
  background: rgba(64, 158, 255, 0.2) !important;
  border-color: rgba(64, 158, 255, 0.5) !important;
  box-shadow: 0 12px 40px 0 rgba(64, 158, 255, 0.3) !important;
}

.glass-card-content {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  width: 100%;
  position: relative;
  z-index: 10;
}

.glass-card-title {
  font-size: 1.5rem;
  font-weight: bold;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  letter-spacing: 1px;
}

/* Gradient Text for emphasis if needed */
.gradient-text {
  background: linear-gradient(to right, #fff, #a5c8ff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

/* 耗材屋首页卡片布局与主题色适配 */
.consumable-house {
  /* 复用主背景渐变，不额外叠加背景图片，保持轻量 */
}

.consumable-house-grid {
  overflow-y: auto;
}

.consumable-card {
  width: 18vw;
  height: 18vh;
  min-width: 200px;
  min-height: 160px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

.card-pressed {
  transform: scale(0.98) !important;
  transition: transform 80ms ease-out;
}

.android-optimized-home .glass-card {
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  box-shadow: 0 4px 14px 0 rgba(0, 0, 0, 0.28) !important;
  will-change: transform, opacity;
  transition:
    transform 0.16s ease-out,
    background-color 0.16s ease-out,
    border-color 0.16s ease-out,
    box-shadow 0.16s ease-out;
}

@media (hover: none) {
  .android-optimized-home .glass-card:hover {
    transform: none;
    background: rgba(30, 41, 59, 0.6) !important;
    border-color: rgba(255, 255, 255, 0.1) !important;
    box-shadow: 0 4px 14px 0 rgba(0, 0, 0, 0.28) !important;
  }
}

.consumable-card-icon {
  border-radius: 9999px;
  padding: 1rem;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--hcw-card-icon-bg);
  box-shadow: var(--hcw-card-icon-shadow);
}

.consumable-card-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--hcw-text-main);
  letter-spacing: 0.1em;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

/* 自定义水平滚动条样式 - 适配深蓝色渐变背景 */
.scrollbar-custom {
  scrollbar-width: thin;
  scrollbar-color: rgba(1, 14, 27, 0.5) rgba(2, 18, 43, 0.3);
}

/* WebKit浏览器兼容 */
.scrollbar-custom::-webkit-scrollbar {
  height: 6px;
}

.scrollbar-custom::-webkit-scrollbar-track {
  background: rgba(3, 25, 57, 0.3);
  /* 背景渐变深色部分半透明 */
  border-radius: 3px;
}

.scrollbar-custom::-webkit-scrollbar-thumb {
  background-color: rgba(100, 120, 140, 0.5);
  /* 蓝灰色半透明滑块 */
  border-radius: 3px;
  border: 1px solid rgba(2, 18, 42, 0.8);
  /* 边框与背景融合 */
}

.scrollbar-custom::-webkit-scrollbar-thumb:hover {
  background-color: rgba(120, 140, 160, 0.7);
  /* 悬停时略微提亮 */
}

/* 修改子菜单字体大小 */
:deep(.n-tabs-tab__label) {
  font-size: 20px;
}

.header {
  height: 4rem;
}

/* 高值柜样式 */
#high-value-cabinet {
  /* display: grid;
  grid-template-columns: 1fr; */
  /* 默认1列 */
  /* gap: 16px; */
  /* 卡片间距 */
  /* grid-auto-rows: minmax(100px, auto); */
  /* 设置行高，最小100px，根据内容扩展 */
  justify-content: center;
  align-items: center;
}

#high-value-cabinet-content1,
#high-value-cabinet-content3 {
  display: flex;
  /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
  justify-content: center;
  align-items: center;
}
#high-value-cabinet-content4 {
  display: flex;
  /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
  justify-content: center;
  align-items: center;
}

/* 0-400px 超小屏 */
@media (max-width: 449px) {
  .header {
    height: 10rem;
  }

  #high-value-cabinet-content1,
  #high-value-cabinet-content3 {
    display: flex;
    /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
    justify-content: center;
    align-items: center;
    flex-direction: column;
  }
  #high-value-cabinet-content4 {
    display: flex;
    /* flex-wrap: wrap;
  gap: min(1vw, 20px); */
    justify-content: center;
    align-items: center;
    flex-direction: column;
  }

  #high-value-cabinet-content1 {
    margin-top: 0vh !important;
  }

  .small,
  .medium,
  .alert {
    width: 218px;
    height: 270px;
    margin: 8px 0;
  }

  .door {
    width: 9rem;
    height: 9rem;
  }
}

@media (max-width: 600px) {
  .header {
    height: 5rem;
  }
}

/* 401-699px 小屏 */
@media (min-width: 450px) and (max-width: 699px) {
  #high-value-cabinet [id^='high-value-cabinet-content'] {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
    height: auto;
  }

  #high-value-cabinet-content1 {
    margin-top: 6vh !important;
  }

  .small {
    width: 46rem;
  }

  .medium {
    width: 52rem;
  }

  .door {
    width: 10rem;
    height: 10rem;
  }
}

/* 700-1080px 中屏 */
@media (min-width: 700px) and (max-width: 900px) {
  #high-value-cabinet [id^='high-value-cabinet-content'] {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
    height: auto;
  }

  #high-value-cabinet-content1 {
    margin-top: 4vh !important;
  }

  .small {
    width: 24vw;
  }

  .medium {
    width: 28vw;
  }

  .alert {
    width: 78vw;
  }

  .door {
    width: 9rem;
    height: 9rem;
  }
}

/* 1081-1280px 大屏 */
@media (min-width: 901px) and (max-width: 1280px) {
  #high-value-cabinet {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
  }

  #high-value-cabinet-content1 {
    margin-top: 2vh !important;
  }

  @media (min-height: 1200px) and (max-height: 1400px) {
    #high-value-cabinet-content1 {
      margin-top: 3vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 2vh !important;
    }
  }

  @media (min-height: 1401px) {
    #high-value-cabinet-content1 {
      margin-top: 15vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 3vh !important;
    }

    .small {
      width: 16rem !important;
    }

    .medium {
      width: 18rem !important;
    }

    .alert {
      width: 56rem !important;
    }
  }

  .small {
    width: 14rem;
  }

  .medium {
    width: 16rem;
  }

  .alert {
    width: 52rem;
  }

  .door {
    width: 11rem;
    height: 11rem;
  }
}

/* 1081-1280px 大屏 */
@media (min-width: 1281px) {
  #high-value-cabinet [id^='high-value-cabinet-content'] {
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
  }

  #high-value-cabinet-content1 {
    margin-top: 3vh !important;
  }

  @media (min-height: 1200px) and (max-height: 1400px) {
    #high-value-cabinet-content1 {
      margin-top: 10vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 2vh !important;
    }
  }

  @media (min-height: 1401px) {
    #high-value-cabinet-content1 {
      margin-top: 15vh !important;
    }

    .header {
      height: 6rem !important;
    }

    #high-value-cabinet-content3,
    #high-value-cabinet-content4,
    #high-value-cabinet-content1,
    #high-value-cabinet-content2 {
      margin-bottom: 3vh !important;
    }

    .small {
      width: 16rem !important;
    }

    .medium {
      width: 18rem !important;
    }

    .alert {
      width: 56rem !important;
    }

    .door {
      width: 13rem !important;
      height: 13rem !important;
    }
  }

  #high-value-cabinet-content3,
  #high-value-cabinet-content4,
  #high-value-cabinet-content1,
  #high-value-cabinet-content2 {
    margin-bottom: 3vh !important;
  }

  .small {
    width: 14rem;
  }

  .medium {
    width: 16rem;
  }

  .alert {
    width: 52rem;
  }

  .door {
    width: 11rem;
    height: 11rem;
  }
}

/* 屏幕方向响应式样式 */
/* 竖屏模式样式 */

@media (orientation: portrait) {
  /* .card-row { 低值柜样式容器卡片
    flex-direction: column;
    align-items: center;
    gap: 1rem;
  } */

  /* 竖屏时调整底部菜单 */
  /* .bottom-menu {
    height: 80px;
    padding: 0 0.5rem;
  }

  .menu-btn {
    padding: 15px 25px;
    font-size: 18px;
  } */

  /* 竖屏时调整开门按钮位置 - 使用视窗单位实现响应式 */
  /* .fixed.bottom-8.right-8 {
    bottom: 20vh;
    right: 2vw;
  } */

  /* 竖屏时开门按钮的额外样式调整 - 基于视窗比例 */
  /* @media (orientation: portrait) and (max-height: 1000px) {
    .fixed.bottom-8.right-8 {
      bottom: 8vh;
    }
  } */

  /* @media (orientation: portrait) and (min-height: 1800px) {
    .fixed.bottom-8.right-8 {
      bottom: 10vh;
    }
  }*/
}

/* 横屏模式样式 */
/* @media (orientation: landscape) {
  .card-row {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
  }
} */

/* 原有的响应式样式保持不变 */
@media (max-width: 1024px) {
  .menu-button {
    padding: 0.5rem 0.8rem;
    font-size: 0.9rem;
  }
}

@media (max-width: 768px) {
  .menu-button {
    padding: 0.3rem 0.6rem;
    font-size: 0.8rem;
  }
}

@media (max-width: 480px) {
  .menu-button {
    padding: 0.2rem 0.4rem;
    font-size: 0.7rem;
  }
}

@media (max-width: 1024px) {
  .n-layout {
    min-width: 100%;
  }
}

/* 修改卡片容器 */
.card-row {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  justify-content: center;
}

/* 修改底部菜单 */
.bottom-menu {
  position: fixed;
  bottom: 0;
  width: 100%;
  height: 20rem;
  background-color: MidnightBlue;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 0 1rem;
}

.menu-button {
  color: white;
  background: DodgerBlue;
  border: none;
  padding: 4.8rem 8rem;
  cursor: pointer;
  border-radius: 0.5rem;
  font-size: 1.5rem;
  white-space: nowrap;
}

.n-layout {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.template {
  height: calc(100vh - var(--header-height));
  overflow: hidden;
}

/* 功能卡片悬停动画 */
.n-card {
  transition: transform 0.3s;

  &:hover {
    transform: translateY(-5px);
  }
}

/* 移除原有的负边距样式，改用绝对定位 */
.n-card h3 {
  font-size: 24px;
}

/* 科技感渐变边框 */
.n-layout-header {
  border-bottom: 1px solid rgba(0, 191, 255, 0.2);
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.15);
}

/* 子菜单样式 */
.n-tabs {
  margin-top: 12px;
}

.card-row {
  @apply flex flex-wrap justify-center items-center gap-16;
  margin-bottom: 80px;
}

.bottom-menu {
  position: fixed;
  bottom: 0;
  width: 100%;
  height: 100px;
  background-color: MidnightBlue;
  display: flex;
  justify-content: space-around;
  align-items: center;
}

.menu-btn {
  color: white;
  background: DodgerBlue;
  border: none;
  padding: 20px 40px;
  font-size: 24px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    transform: scale(1.05);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }

  &:active {
    transform: scale(0.95);
  }
}

/* 模拟开关门按钮样式 */
.simulate-door {
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3) !important;
    background: rgba(255, 140, 0, 0.9) !important;
  }

  &:active {
    transform: translateY(0);
  }
}

/* 小尺寸模拟开关门按钮样式 */
.simulate-door-small {
  width: 8vw;
  height: 4vh;
  min-width: 60px;
  min-height: 30px;
  max-width: 100px;
  max-height: 40px;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3) !important;
    background: rgba(255, 140, 0, 0.9) !important;
  }

  &:active {
    transform: translateY(0);
  }
}

/* 响应式适配 */
@media (max-width: 768px) {
  .simulate-door-small {
    width: 15vw;
    height: 5vh;
    min-width: 80px;
    min-height: 35px;
  }
}

@media (orientation: portrait) {
  .simulate-door-small {
    width: 20vw;
    height: 4vh;
    min-width: 70px;
    min-height: 32px;
  }
}
</style>
