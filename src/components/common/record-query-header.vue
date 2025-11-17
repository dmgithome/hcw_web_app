<template>
  <div>
    <n-form :model="model" :label-width="labelWidth" label-placement="left" inline>
      <div class="grid grid-cols-12 gap-4">
        <div
          v-for="field in fields"
          :key="field.prop"
          :class="{
            'col-span-3': (field.span ?? 3) === 3,
            'col-span-4': field.span === 4,
            'col-span-6': field.span === 6,
            'col-span-12': field.span === 12,
            'sm:col-span-6': true
          }"
        >
          <div class="flex items-center">
            <label class="query-label mr-2">{{ field.label }}</label>
            <!-- eslint-disable-next-line vue/no-mutating-props -->
            <component :is="resolveComp(field)" v-bind="resolveProps(field)" v-model:value="model[field.prop]" />
          </div>
        </div>
      </div>
      <div class="flex justify-end gap-2 mt-4">
        <slot name="actions">
          <n-button type="primary" @click="onSearch">查询</n-button>
          <n-button @click="onReset">重置</n-button>
          <template v-if="dateConfig?.shortcuts">
            <n-button tertiary @click="setToday">今日</n-button>
            <n-button tertiary @click="setYesterday">昨日</n-button>
            <n-button tertiary @click="setLast7">近7天</n-button>
          </template>
        </slot>
      </div>
    </n-form>
  </div>
</template>

<script setup lang="tsx">
/* eslint-disable vue/no-mutating-props */
import { computed } from 'vue';
import { NForm, NSelect, NInput, NDatePicker, NButton } from 'naive-ui';
import { useQueryHeader } from '@/composables/use-query-header';

interface FieldOption {
  label: string;
  value: any;
}

type FieldType = 'input' | 'select' | 'daterange' | 'datetimerange';

interface FieldConfig {
  label: string;
  prop: string;
  type: FieldType;
  options?: FieldOption[];
  placeholder?: string;
  span?: number;
}

const props = defineProps<{
  model: Record<string, any>;
  fields: FieldConfig[];
  labelWidth?: number;
  dateConfig?: {
    type?: 'daterange' | 'datetimerange';
    shortcuts?: boolean;
    shortcutsList?: { label: string; value: () => [number, number] }[];
    actions?: string[];
  };
}>();

const emit = defineEmits(['search', 'reset']);

const { disableFutureDate, todayRange, yesterdayRange, last7DaysRange, resetByFields } = useQueryHeader();

const dateType = computed(() => props.dateConfig?.type ?? 'daterange');

const resolveComp = (field: FieldConfig) => {
  if (field.type === 'select') return NSelect;
  if (field.type === 'daterange' || field.type === 'datetimerange') return NDatePicker;
  return NInput;
};

const resolveProps = (field: FieldConfig) => {
  if (field.type === 'select') {
    return { options: field.options ?? [], placeholder: field.placeholder ?? '请选择', clearable: true };
  }
  if (field.type === 'daterange' || field.type === 'datetimerange') {
    return {
      type: dateType.value,
      placeholder: field.placeholder ?? '请选择日期范围',
      'disabled-date': props.dateConfig?.disabledDate ?? disableFutureDate,
      shortcuts: props.dateConfig?.shortcutsList,
      actions: props.dateConfig?.actions
    };
  }
  return { placeholder: field.placeholder ?? '请输入' };
};

const onSearch = () => emit('search');
const onReset = () => {
  resetByFields(props.model, props.fields);
  emit('reset');
};

const setToday = () => {
  const range = todayRange();
  const target = props.fields.find(f => f.type === 'daterange' || f.type === 'datetimerange');
  // eslint-disable-next-line vue/no-mutating-props
  if (target) props.model[target.prop] = range;
};
const setYesterday = () => {
  const range = yesterdayRange();
  const target = props.fields.find(f => f.type === 'daterange' || f.type === 'datetimerange');
  // eslint-disable-next-line vue/no-mutating-props
  if (target) props.model[target.prop] = range;
};
const setLast7 = () => {
  const range = last7DaysRange();
  const target = props.fields.find(f => f.type === 'daterange' || f.type === 'datetimerange');
  // eslint-disable-next-line vue/no-mutating-props
  if (target) props.model[target.prop] = range;
};
</script>

<style scoped></style>
