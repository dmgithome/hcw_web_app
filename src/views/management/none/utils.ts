
export function generateMockConsumables(params: { rfids: string }) {
    // 处理中英文逗号和空格分隔
    const rfidList = params.rfids.split(/[，, ]+/).filter(Boolean);
    const MANUFACTURER = "天津华燕康源科技有限公司";
    const PRODUCT_NAME = "诊断试剂演示商品";
    
    return {
      data: {
        items: rfidList.map((rfid, index) => ({
          batch: (147258369 + index).toString(),
          brand: "华燕康源科技有限公司",
          code: `${rfid.slice(0,5)}-${rfid.slice(-4)}`,
          expiryDate: new Date(Date.now() + 3*365*24*60*60*1000).toISOString().split('T')[0],
          id: (2808 + index).toString(),
          manufacturer: MANUFACTURER,
          name: PRODUCT_NAME,
          num: "1.000",
          price: "100.0000",
          productionDate: new Date().toISOString().split('T')[0],
          rfid,
          serialNumber: (11111 + index).toString(),
          sn: "supply_room_test",
          spec: `TEST-${index + 1}`,
          sphCode: `JM${new Date().toISOString().slice(0,10).replace(/-/g, '')}${index.toString().padStart(4, '0')}`,
          sphId: 1,
          spsId: 1,
          unit: "个"
        }))
      },
      message: "院内码获取耗材信息成功",
      status: 200
    };
  }
