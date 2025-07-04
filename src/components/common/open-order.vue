<template>
  <n-card 
    hoverable 
    @click="handleClick"
    style="width: 8rem;"
    :style="cardStyle"
    v-if="visible"
  >
    <template #cover>
      <div class="p-4 text-center">
        <img src="/highvalue/door.png" alt="开门" class="full-size-image" style="width:100%" />
      </div>
    </template>
  </n-card>
</template>

<script setup lang="ts">
import { NCard } from 'naive-ui'
import { useDeviceStore } from '@/store'
import { openDoor } from '@/service/api/door'
import { useMessage } from 'naive-ui'

const message = useMessage()
const deviceStore = useDeviceStore()

const props = defineProps({
  visible: {
    type: Boolean,
    default: true
  },
  cardStyle: {
    type: Object,
    default: () => ({
      background: 'transparent',
      border: 'none',
      boxShadow: 'none'
    })
  }
})

const emit = defineEmits(['click'])

const handleClick = async () => {
//   emit('click')
  
  const onlineDevices = deviceStore.devices.filter(device => 
    device.status === "online"
  );

  if (onlineDevices.length === 0) {
    message.warning('货柜组中暂无货柜设备在线或货柜组中未添加设备...');
    return;
  }

  const results = await Promise.all(onlineDevices.map(device =>
    openDoor(device.ipAddress)
      .then(() => ({ success: true, device }))
      .catch(() => ({ success: false, device }))
  ));

  const successCount = results.filter(r => r.success).length;
  const errorCount = results.length - successCount;

  if (errorCount === 0) {
    message.success(`成功发送${successCount}个设备开门指令`);
  } else {
    message.error(`成功${successCount}个，失败${errorCount}个设备开门指令`);
  }
}
</script>

<style scoped>
.full-size-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>