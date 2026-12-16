<template>
  <button
    v-if="ota.status.isNative" type="button" class="release-entry"
    :class="{ 'release-entry--notice': showNotice, 'release-entry--settings': settings }"
    aria-haspopup="dialog" @click="open"
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d="M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
    </svg>
    <span class="release-number">v{{ ota.status.currentVersion }}</span>
    <span class="release-badge">{{ badge }}</span>
  </button>
  <n-modal
    v-model:show="visible" :mask-closable="!applying" :close-on-esc="!applying"
    :auto-focus="false" :trap-focus="true"
  >
    <n-card role="dialog" aria-modal="true" aria-label="版本与更新" class="release-card" :bordered="false">
      <div class="release-top">
        <h2>版本与更新</h2>
        <n-button size="small" secondary :disabled="!!ota.operation" :loading="checking" @click="checkForUpdates">
          检查更新
        </n-button>
      </div>
      <div class="release-summary" :class="{ 'release-summary--new': hasUpgrade }">
        <div class="release-label">{{ headline }}</div>
        <div class="release-version">{{ target }}</div>
        <div v-if="hasUpgrade" class="release-meta">当前版本 {{ ota.status.currentVersion }}</div>
        <div class="release-meta">
          安卓应用 {{ ota.status.nativeVersion || '读取中' }}
          <span v-if="date"> · {{ date }} 发布</span>
          <span v-if="hasUpgrade && ota.manifest"> · {{ (ota.manifest.size / 1048576).toFixed(2) }} MB</span>
        </div>
      </div>
      <h3>{{ hasUpgrade ? '更新说明' : '本版更新说明' }}</h3>
      <div class="release-notes">{{ notes }}</div>
      <n-alert v-if="ota.error" type="warning" :show-icon="false" role="alert">{{ ota.error }}</n-alert>
      <div v-if="downloading" role="status">
        <n-progress type="line" :percentage="ota.progress" :processing="true" />
        <p>下载完成后需要你确认才能生效。</p>
      </div>
      <p v-else-if="ota.phase === 'requires-apk'">请先将安卓应用升级到 {{ ota.manifest?.minNativeVersion }} 或更高版本。</p>
      <p v-else-if="ready">已校验更新包。请先完成扫码并确认所有单据，生效时页面会重新加载。</p>
      <p v-else-if="hasUpgrade">下载不会重启应用，可稍后选择生效时间。</p>
      <div class="release-actions">
        <n-button :disabled="applying" @click="visible = false">{{ hasUpgrade ? '稍后处理' : '关闭' }}</n-button>
        <n-button v-if="ota.phase === 'available'" type="primary" :disabled="!!ota.operation" :loading="downloading" @click="downloadUpdate">
          {{ downloading ? '正在下载' : '下载更新' }}
        </n-button>
        <n-button v-if="ready" type="primary" :disabled="!!ota.operation" :loading="applying" @click="apply">
          确认空闲并重载
        </n-button>
      </div>
    </n-card>
  </n-modal>
</template>

<script setup lang="ts">
import { computed, ref, onBeforeUnmount, onDeactivated } from 'vue';
import { ota, hasUpgrade, markVersionViewed, checkForUpdates, downloadUpdate, applyDownloadedBundle } from '@/utils/ota';

defineProps<{ settings?: boolean }>();
const visible = ref(false);
const checking = computed(() => ota.operation === 'checking');
const downloading = computed(() => ota.operation === 'downloading');
const applying = computed(() => ota.operation === 'applying');
const ready = computed(() => ota.phase === 'ready');
const showNotice = computed(() => hasUpgrade.value || ota.unread);
const target = computed(() => hasUpgrade.value ? ota.manifest?.version : ota.status.currentVersion);
const notes = computed(() => (hasUpgrade.value ? ota.manifest?.notes : ota.installedNotes)?.trim() || '此版本未提供更新说明。');
const date = computed(() => {
  if (!ota.manifest || ota.manifest.version !== target.value || !ota.manifest.publishedAt) return '';
  const at = new Date(ota.manifest.publishedAt);
  return Number.isNaN(at.getTime()) ? '' : at.toLocaleDateString('zh-CN');
});
const badge = computed(() => {
  if (downloading.value) return '下载中 ' + ota.progress + '%';
  if (ready.value) return '待生效';
  if (hasUpgrade.value) return '有新版本';
  return ota.unread ? '已更新' : '版本详情';
});
const headline = computed(() => {
  if (checking.value) return '正在检查更新';
  if (ready.value) return '已下载，等待确认';
  if (hasUpgrade.value) return '发现新版本';
  return ota.phase === 'current' ? '已是最新版本' : '当前版本';
});

function open() {
  visible.value = true;
  markVersionViewed();
  void checkForUpdates();
}
function apply() {
  const page = window.location.href;
  void applyDownloadedBundle(() => visible.value && page === window.location.href);
}
function close() { visible.value = false; }
onDeactivated(close);
onBeforeUnmount(close);
</script>

<style scoped>
.release-entry {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 38px; padding: 5px 10px; white-space: nowrap; cursor: pointer;
  color: #d3e6fc; border: 1px solid #749dd761; background: #163960d9; border-radius: 10px;
  font-size: 13px; font-weight: 500; line-height: 20px; font-variant-numeric: tabular-nums;
}
.release-entry:focus-visible { outline: 3px solid #66b8ff; outline-offset: 3px; }
.release-entry--settings { color: #164780; background: #edf5ff; }
.release-badge { font-weight: 600; }
.release-entry--notice .release-badge {
  padding: 1px 9px; color: #172c47; background: #ffda7a; border-radius: 14px;
}
.release-card { width: min(478px, 94vw); max-height: 91vh; overflow: auto; border-radius: 18px; }
.release-top, .release-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.release-top { justify-content: space-between; margin-bottom: 18px; }
.release-top h2 { margin: 0; font-size: 21px; font-weight: 650; }
.release-summary { border-radius: 12px; padding: 16px 18px; background: #7186a414; }
.release-summary--new { background: #368afb15; }
.release-label { font-weight: 600; }
.release-version { margin: 3px 0 6px; font-size: 25px; font-weight: 700; overflow-wrap: anywhere; }
.release-meta, .release-card p { font-size: 13px; opacity: .82; }
.release-card h3 { font-size: 16px; margin: 18px 0 6px; }
.release-notes { white-space: pre-line; overflow-wrap: anywhere; line-height: 1.85; max-height: 26vh; overflow: auto; margin-bottom: 16px; }
.release-actions { justify-content: flex-end; margin-top: 22px; }
@media (max-width: 1140px) {
  .release-entry:not(.release-entry--settings) .release-number { display: none; }
}
</style>
