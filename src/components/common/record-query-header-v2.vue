<template>
  <n-card size="small" content-style="padding: 12px;">
    <n-form
      :model="model"
      :label-placement="labelPlacement"
      :label-width="labelWidth"
      :size="size"
      :inline="inline"
      :show-require-mark="false"
    >
      <n-grid :x-gap="16" :y-gap="12" cols="12">
        <n-gi
          v-for="field in fields"
          :key="field.prop"
          :span="field.span ?? 3"
          :xs="field.xs ?? 12"
          :sm="field.sm ?? 6"
          :md="field.md ?? 4"
          :lg="field.lg ?? 3"
        >
          <n-form-item :label="field.label">
            <template v-if="field.type === 'checkbox-group'">
              <n-checkbox-group
                v-model:value="localModel[field.prop]"
                @update:value="val => field.onUpdateValue?.(val)"
              >
                <n-space>
                  <n-checkbox v-for="opt in field.options || []" :key="String(opt.value)" :value="opt.value">
                    {{ opt.label }}
                  </n-checkbox>
                </n-space>
              </n-checkbox-group>
            </template>
            <template v-else>
              <component
                :is="resolveComp(field)"
                v-bind="resolveProps(field)"
                v-model:value="localModel[field.prop]"
                :style="{
                  width: field.controlWidth
                    ? field.controlWidth + 'px'
                    : controlWidth
                    ? controlWidth + 'px'
                    : undefined
                }"
                @update:value="val => field.onUpdateValue?.(val)"
              />
            </template>
          </n-form-item>
        </n-gi>
        <!-- Grid Actions (Scheme B: Right Aligned) -->
        <n-gi
          v-if="useGridActions"
          :span="gridActionSpan"
          :xs="gridActionXs"
          :sm="gridActionSm"
          :md="gridActionMd"
          :lg="gridActionLg"
        >
          <n-form-item label-width="0">
            <n-space justify="end" class="w-full">
              <slot name="actions">
                <n-button type="primary" size="medium" @click="onSearch">查询</n-button>
                <n-button size="medium" @click="onReset">重置</n-button>
                <template v-if="dateConfig?.shortcuts">
                  <n-button tertiary size="medium" @click="setToday">今日</n-button>
                  <n-button tertiary size="medium" @click="setYesterday">昨日</n-button>
                  <n-button tertiary size="medium" @click="setLast7">近7天</n-button>
                  <n-button
                    v-if="dateConfig?.shortcutsList?.some(s => s.label === '本月')"
                    tertiary
                    size="medium"
                    @click="setShortcut('本月')"
                  >
                    本月
                  </n-button>
                </template>
              </slot>
              <slot name="extra-actions"></slot>
            </n-space>
          </n-form-item>
        </n-gi>
      </n-grid>
      <n-space v-if="!useGridActions" justify="end" wrap class="mt-4">
        <slot name="actions">
          <n-button type="primary" @click="onSearch">查询</n-button>
          <n-button @click="onReset">重置</n-button>
          <template v-if="dateConfig?.shortcuts">
            <n-button tertiary @click="setToday">今日</n-button>
            <n-button tertiary @click="setYesterday">昨日</n-button>
            <n-button tertiary @click="setLast7">近7天</n-button>
            <n-button
              v-if="dateConfig?.shortcutsList?.some(s => s.label === '本月')"
              tertiary
              @click="setShortcut('本月')"
            >
              本月
            </n-button>
          </template>
        </slot>
        <slot name="extra-actions"></slot>
      </n-space>
    </n-form>
  </n-card>
</template>

<script setup lang="tsx">
/* eslint-disable vue/no-mutating-props */
import { computed } from 'vue';
import {
  NCard,
  NForm,
  NFormItem,
  NGrid,
  NGi,
  NSelect,
  NInput,
  NDatePicker,
  NCascader,
  NCheckbox,
  NCheckboxGroup,
  NSpace,
  NButton
} from 'naive-ui';
import { useQueryHeader } from '@/composables/use-query-header';

interface FieldOption {
  label: string;
  value: any;
}
type FieldType = 'input' | 'select' | 'daterange' | 'datetimerange' | 'checkbox-group' | 'cascader';
  interface FieldConfig {
    label: string;
    prop: string;
    type: FieldType;
    options?: FieldOption[];
    placeholder?: string;
    span?: number;
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    multiple?: boolean;
    checkStrategy?: 'all' | 'parent' | 'child';
    filterable?: boolean;
    virtual?: boolean;
    maxTagCount?: number;
    onUpdateValue?: (v: any) => void;
    /** 单字段宽度覆盖（px） */
    controlWidth?: number;
  }

const props = defineProps<{
  model: Record<string, any>;
  fields: FieldConfig[];
  labelPlacement?: 'top' | 'left';
  labelWidth?: number;
  controlWidth?: number;
  size?: 'small' | 'medium' | 'large';
  inline?: boolean;
  useGridActions?: boolean;
  gridActionSpan?: number;
  gridActionXs?: number;
  gridActionSm?: number;
  gridActionMd?: number;
  gridActionLg?: number;
  dateConfig?: {
    type?: 'daterange' | 'datetimerange';
    shortcuts?: boolean;
    shortcutsList?: { label: string; value: () => [number, number] }[];
    actions?: string[];
    disabledDate?: (ts: number) => boolean;
  };
}>();

const emit = defineEmits(['search', 'reset']);
const { disableFutureDate, todayRange, yesterdayRange, last7DaysRange, resetByFields } = useQueryHeader();
const dateType = computed(() => props.dateConfig?.type ?? 'daterange');
const labelPlacement = computed(() => props.labelPlacement ?? 'left');
const labelWidth = computed(() => props.labelWidth ?? 96);
const controlWidth = computed(() => props.controlWidth ?? 200);
const size = computed(() => props.size ?? 'small');
const inline = computed(() => props.inline ?? true);
const gridActionSpan = computed(() => props.gridActionSpan ?? 4); // Default span for actions

const resolveComp = (field: FieldConfig) => {
  if (field.type === 'select') return NSelect;
  if (field.type === 'daterange' || field.type === 'datetimerange') return NDatePicker;
  if (field.type === 'cascader') return NCascader;
  return NInput;
};

const resolveProps = (field: FieldConfig) => {
  if (field.type === 'select')
    return {
      options: field.options ?? [],
      placeholder: field.placeholder ?? '请选择',
      clearable: true,
      multiple: field.multiple,
      filterable: field.filterable ?? true,
      'virtual-scroll': field.virtual ?? true,
      'max-tag-count': field.maxTagCount ?? (field.multiple ? 1 : undefined)
    };
  if (field.type === 'daterange' || field.type === 'datetimerange') {
    return {
      type: dateType.value,
      placeholder: field.placeholder ?? '请选择日期范围',
      disabledDate: props.dateConfig?.disabledDate ?? disableFutureDate,
      shortcuts: props.dateConfig?.shortcutsList,
      actions: props.dateConfig?.actions
    };
  }
  if (field.type === 'cascader') {
    return {
      options: field.options ?? [],
      placeholder: field.placeholder ?? '请选择',
      multiple: field.multiple ?? true,
      checkStrategy: field.checkStrategy ?? 'child',
      clearable: true
    };
  }
  return { placeholder: field.placeholder ?? '请输入' };
};

const localModel = props.model;

const onSearch = () => emit('search');
const onReset = () => {
  resetByFields(localModel, props.fields);
  emit('reset');
};

function assignFirstDateField(range: [number, number]) {
  const target = props.fields.find(f => f.type === 'daterange' || f.type === 'datetimerange');
  if (target) {
    localModel[target.prop] = range;
  }
}

const setToday = () => {
  const t = todayRange();
  assignFirstDateField(t);
};
const setYesterday = () => {
  const t = yesterdayRange();
  assignFirstDateField(t);
};
const setLast7 = () => {
  const t = last7DaysRange();
  assignFirstDateField(t);
};
const setShortcut = (label: string) => {
  const s = props.dateConfig?.shortcutsList?.find(x => x.label === label);
  if (s) assignFirstDateField(s.value());
};
</script>

<style scoped></style>
