<template>
  <div class="flex flex-nowrap justify-center mb-4 overflow-x-auto" :style="{ height: height + 'px' }">
    <n-card 
      v-for="(img, index) in images" 
      :key="index" 
      class="w-[170px] h-[120px] flex-shrink-0" 
      :style="{ backgroundColor: 'transparent', border: 'none' }"
      @click="$emit('item-click', index)"
    >
      <slot name="item" :item="img" :index="index">
        <img :src="img" :alt="'image-' + index" class="w-full h-full object-cover" />
        <div class="text-center text-white font-bold" style="margin-top: -30px;font-size: 14px">
          {{ titles[index] || '' }}
        </div>
      </slot>
    </n-card>
  </div>
</template>

<script setup lang="ts">
defineProps({
  images: {
    type: Array as () => string[],
    required: true
  },
  titles: {
    type: Array as () => string[],
    default: () => []
  },
  height: {
    type: Number,
    default: 190
  }
});

defineEmits(['item-click']);
</script>