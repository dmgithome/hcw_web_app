// MQTT主题常量
export const MQTT_TOPICS = {
  RFID_TAGS: 'table/rfid/fast_tag/#',  // 盘点标签消息主题
  RFID_INVENTORY_RESULT: 'table/rfid/inventory_result/#', //盘点结束消息主题
//  柜门状态 zk_cabinet/door_status
  CABINET_DOOR_STATUS: 'zk_cabinet/door_status/#',
  // 检测设备心跳cabinet/heartbeat/#
  CABINET_HEARTBEAT: 'cabinet/heartbeat',
} as const;

// NFC 卡号
