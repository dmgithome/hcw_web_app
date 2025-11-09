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
import { request } from '@/service/request/request'

const props = defineProps<{ modelValue?: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', v?: string): void }>()

const model = ref<string | undefined>(props.modelValue)
watch(model, v => emit('update:modelValue', v))

const options = ref<{ label: string; value: string }[]>([])
const loading = ref(false)

onMounted(async () => {
  try {
    loading.value = true
    const { data } = await request.get<{ items: { id: string; name: string }[] }>(
      '/api/locations/list'
    )
    options.value = (data?.items || []).map(it => ({ label: it.name, value: it.id }))
  } finally {
    loading.value = false
  }
})
</script>

