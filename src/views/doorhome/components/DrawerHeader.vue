<template>
  <div class="drawer-header" style="padding: 16px; border-bottom: 1px solid #eee;">
    <img 
      src="/highvalue/returnhome.png" 
      alt="返回首页" 
      style="width: 65px; height: 65px; margin-right: 24px; margin-top: 1px; cursor: pointer"
      @click="handleBackHome"
    />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { ref } from 'vue';

const router = useRouter();
const emit = defineEmits(['closeDrawer']);

const handleBackHome = () => {
  emit('closeDrawer');
  router.push('/doorhome');
};
</script>