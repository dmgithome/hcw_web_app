<template>
  <n-select v-model:value="model" :options="options" :loading="loading" placeholder="请选择位置" filterable />
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { listLocations, type LocationItem, getDefaultLocation } from '@/service/api/locations';

const props = defineProps<{
  modelValue?: string;
  autoFillDefault?: boolean;
  /** 是否仅显示默认入库/归还地点（归还/入库退库场景） */
  onlyDefaultInboundReturn?: boolean;
  /** 仅展示中心库地点(type=center)，用于移库/归还等场景 */
  onlyCenter?: boolean;
}>();

const emit = defineEmits<{ (e: 'update:modelValue', v?: string): void }>();

const model = ref<string | undefined>(props.modelValue);
watch(
  () => props.modelValue,
  v => {
    model.value = v;
  }
);
watch(model, v => emit('update:modelValue', v));

const options = ref<{ label: string; value: string }[]>([]);
const loading = ref(false);

function normalizeList(data: any): LocationItem[] {
  if (Array.isArray(data?.data)) return data.data as LocationItem[];
  if (Array.isArray(data?.items)) return data.items as LocationItem[];
  if (Array.isArray(data)) return data as LocationItem[];
  if (Array.isArray(data?.data?.items)) return data.data.items as LocationItem[];
  return [];
}

onMounted(async () => {
  try {
    loading.value = true;
    let defId: string | undefined;
    if (props.autoFillDefault) {
      const { data } = await getDefaultLocation();
      if (data?.id) {
        defId = String(data.id);
        if (!model.value) {
          model.value = defId;
        }
      }
    }

    const { data } = await listLocations();
    let items = normalizeList(data);
    // 只展示启用地点
    items = items.filter(it => it.is_active !== false);
    // 仅中心库
    if (props.onlyCenter) {
      items = items.filter(it => it.type === 'center');
    }
    if (props.onlyDefaultInboundReturn) {
      // 归还/入库退库：只展示默认入库/归还地点
      items = items.filter(it => it.is_default_inbound_return);
    }
    // 按名称排序，保证展示稳定
    items = items.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    options.value = items.map(it => ({ label: it.name, value: String(it.id) }));

    // 如果当前选中的值不在选项中，则清空
    if (model.value && !options.value.some(o => o.value === model.value)) {
      model.value = undefined;
    }
    // 若开启默认填充且当前无值，但默认地点在当前列表中，则选中它
    if (!model.value && defId && options.value.some(o => o.value === defId)) {
      model.value = defId;
    }
  } finally {
    loading.value = false;
  }
});
</script>
