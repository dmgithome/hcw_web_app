// MQTT主题常量
export const MQTT_TOPICS = {
  RFID_TAGS: 'table/rfid/fast_tag',  // 盘点标签消息主题
  RFID_INVENTORY_RESULT: 'table/rfid/inventory_result', //盘点结束消息主题
 
} as const;

// NFC 卡号
