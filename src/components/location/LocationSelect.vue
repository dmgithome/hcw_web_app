<template>
  <n-select
    :options="options"
    v-model:value="model"
    :loading="loading"
    placeholder="请选择位置"
    filterable
  />
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { request } from '@/service/request'

type DefaultLoc = { id: string; name: string } | null
let defaultCache: { val: DefaultLoc; ts: number } = { val: null, ts: 0 }
const DEFAULT_TTL = 5 * 60 * 1000 // 5min

const props = defineProps<{ modelValue?: string; autoFillDefault?: boolean; excludeDefault?: boolean }>()
const emit = defineEmits<{ (e: 'update:modelValue', v?: string): void }>()

const model = ref<string | undefined>(props.modelValue)
watch(model, v => emit('update:modelValue', v))

const options = ref<{ label: string; value: string }[]>([])
const loading = ref(false)

async function fetchDefaultOnce(): Promise<DefaultLoc> {
  const now = Date.now()
  if (defaultCache.val && now - defaultCache.ts < DEFAULT_TTL) return defaultCache.val
  try {
    const { data } = await request.get<DefaultLoc>('/api/locations/default')
    defaultCache = { val: data ?? null, ts: now }
    return defaultCache.val
  } catch {
    // 后端未升级或网络异常时忽略
    defaultCache = { val: null, ts: now }
    return null
  }
}

onMounted(async () => {
  try {
    loading.value = true
    // 1) 若需要自动填充且当前未有值，先尝试读取默认
    const def = await fetchDefaultOnce()
    if ((props.autoFillDefault ?? true) && !model.value && def?.id && !props.excludeDefault) {
      model.value = String(def.id)
    }
    // 2) 拉取地点列表
    const { data } = await request.get<{ items: { id: string; name: string }[] }>(
      '/api/locations/list'
    )
    const full = (data?.items || []).map(it => ({ label: it.name, value: String(it.id) }))
    if (props.excludeDefault && def?.id) {
      const defId = String(def.id)
      options.value = full.filter(o => o.value !== defId)
      if (model.value === defId) model.value = undefined
    } else {
      options.value = full
    }
  } finally {
    loading.value = false
  }
})
</script>
