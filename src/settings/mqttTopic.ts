// MQTT主题常量
export const MQTT_TOPICS = {
  RFID_TAGS: 'table/rfid/fast_tag/#', // 使用+匹配单级主题
  RFID_INVENTORY_RESULT: 'table/rfid/fast_inventory/#', // 盘点结束消息主题（保留但当前不使用）
  // 盘点状态：开始/结束 提示用，不参与解析
  RFID_INVENTORY_STATUS: 'table/rfid/inventory_status/#',
  // 设备/驱动连接状态
  // 后端上报：device/connection/status/<ReaderId>
  DEVICE_STATUS: 'device/connection/status/#',
  // 检测设备心跳cabinet/heartbeat/#
  CABINET_HEARTBEAT: 'cabinet/heartbeat',
  // 货柜报警信息 zk_cabinet/alarm
  CABINET_ALARM: 'zk_cabinet/alarm/#',
  // 货柜灯状态 zk_cabinet/door_light
  CABINET_DOOR_LIGHT: 'zk_cabinet/door_light/#',
  // 指静脉识别结果 finger_vein/recognition
  FINGER_VEIN_RECOGNITION: 'finger_vein/recognition/#',
  // 指静脉注册进度 finger_vein/register
  FINGER_VEIN_REGISTER: 'finger_vein/register/#',
  // nfc读卡器 dk25_nfc/card
  NFC_CARD: 'dk25_nfc/card/#',
  // 压缩机信号 zk_cabinet/compressor_status
  COMPRESSOR_STATUS: 'zk_cabinet/compressor_status/#',
  // zk_cabinet/temperature/#
  CABINET_TEMPERATURE: 'zk_cabinet/temperature/#',
  // 人脸识别 face_detected
  FACE_DETECTED: 'face_detected'
} as const;

// NFC 卡号
