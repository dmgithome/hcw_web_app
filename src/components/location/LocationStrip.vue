<template>
  <div ref="stripRef" class="location-strip">
    <button
      v-for="opt in options"
      :key="opt.value"
      type="button"
      class="location-strip-item"
      :class="{ 'location-strip-item--active': opt.value === innerValue }"
      :data-value="opt.value"
      @click="handleClick(opt.value)"
    >
      {{ opt.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue';
import { listLocations, type LocationItem, getDefaultLocation } from '@/service/api/locations';

const props = defineProps<{
  modelValue?: string;
  /** 是否自动选中默认入库/归还地点 */
  autoFillDefault?: boolean;
  /** 是否排除默认入库/归还地点（取用场景用） */
  excludeDefault?: boolean;
  /** 仅展示中心库地点(type=center)，用于耗材移库等场景 */
  onlyCenter?: boolean;
  /** 仅展示二级库地点(type=room)，用于取用等场景 */
  onlyRoom?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', v?: string): void;
}>();

const innerValue = ref<string | undefined>(props.modelValue);
const options = ref<{ label: string; value: string }[]>([]);
const loading = ref(false);
const stripRef = ref<HTMLDivElement | null>(null);

watch(
  () => props.modelValue,
  v => {
    innerValue.value = v;
  }
);

watch(innerValue, v => {
  emit('update:modelValue', v);
});

async function fetchDefault() {
  const { data } = await getDefaultLocation();
  return data ?? null;
}

function normalizeList(data: any): LocationItem[] {
  if (Array.isArray(data?.data)) return data.data as LocationItem[];
  if (Array.isArray(data?.items)) return data.items as LocationItem[];
  if (Array.isArray(data)) return data as LocationItem[];
  if (Array.isArray(data?.data?.items)) return data.data.items as LocationItem[];
  return [];
}

async function fetchLocations(defId?: string) {
  const { data } = await listLocations();
  let items = normalizeList(data);
  // 只展示启用的地点
  items = items.filter(it => it.is_active !== false);
  // 仅展示中心库地点
  if (props.onlyCenter) {
    items = items.filter(it => it.type === 'center');
  }
  // 仅展示二级库地点（术间/科室）
  if (props.onlyRoom) {
    items = items.filter(it => it.type === 'room');
  }
  // 取用界面：排除默认入库/归还地点
  if (props.excludeDefault) {
    items = items.filter(it => !it.is_default_inbound_return);
  }
  // 按名称进行“自然排序”（术间1, 术间2, 术间10）
  items = items.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));
  options.value = items.map(it => ({ label: it.name, value: String(it.id) }));
  // 若当前选中值已被过滤掉，清空它
  if (innerValue.value && !options.value.some(o => o.value === innerValue.value)) {
    innerValue.value = undefined;
  }
  // 如果需要自动填充且尚未有值，可以用默认地点兜底（但前提是默认也在当前列表中）
  if (!innerValue.value && defId && options.value.some(o => o.value === defId)) {
    innerValue.value = defId;
  }
}

function scrollToActive() {
  if (!stripRef.value || !innerValue.value) return;
  nextTick(() => {
    const el = stripRef.value?.querySelector<HTMLButtonElement>(`[data-value="${innerValue.value}"]`);
    if (!el || !stripRef.value) return;
    const container = stripRef.value;
    const left = el.offsetLeft - (container.clientWidth - el.offsetWidth) / 2;
    container.scrollTo({
      left: Math.max(left, 0),
      behavior: 'smooth'
    });
  });
}

function handleClick(v: string) {
  if (loading.value) return;
  innerValue.value = v;
  scrollToActive();
}

onMounted(async () => {
  try {
    loading.value = true;
    let defId: string | undefined;
    if (props.autoFillDefault && !props.excludeDefault) {
      const def = await fetchDefault();
      if (def?.id) defId = String(def.id);
      if (!innerValue.value && defId) {
        innerValue.value = defId;
      }
    }
    await fetchLocations(defId);
    scrollToActive();
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.location-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.location-strip::-webkit-scrollbar {
  height: 4px;
}

.location-strip::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.15);
  border-radius: 999px;
}

.location-strip-item {
  flex: 0 0 auto;
  min-width: 80px;
  padding: 8px 12px;
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  background-color: #f5f5f5;
  color: #333;
  font-size: 14px;
  line-height: 1.4;
  cursor: pointer;
  white-space: nowrap;
}

.location-strip-item--active {
  border-color: var(--primary-color, #18a058);
  background-color: var(--primary-color, #18a058);
  color: #fff;
}
</style>
