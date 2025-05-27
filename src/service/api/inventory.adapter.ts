
// 原文件内容中添加 export 关键字
export function adapterOfFetchInventoryList(response: { page: number, pagesize: number, total: number, items: Array<InventoryManagement.InventoryTableColumn> }): { items: InventoryManagement.InventoryTableColumn[], page: number, total: number, pagesize: number } {
    if (!response) {
        // 如果 response 为空，返回空数组
        return { items: [], page: 0, total: 0, pagesize: 10 };
    }
    // 解构 response 中的数据
    const { page, pagesize, total, items } = response;

    if (!items) {
        // 如果数据为空，返回空数组
        return { items: [], page: 0, total: 0, pagesize: 10 };
    }

    const processedItems = items.map((item, index) => {
        
        const inventory: InventoryManagement.InventoryTableColumn = {
            index: index + 1, // 索引从1开始
            key: item.id, // 假设每个项目都有一个唯一的ID
            ...item, // 其他属性  
        };
        return inventory;
    });

    return { items: processedItems, page, total, pagesize };
}
  