
// 原文件内容中添加 export 关键字
export function adapterOfFetchDictionaryList(response: { page: number, pagesize: number, total: number, items: Array<CabinetManagement.ConsumablesDictionarySearchParams> }): { items: CabinetManagement.ConsumablesDictionarySearchParams[], page: number, total: number, pagesize: number } {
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

    const processedItems = items.map((item) => {
        
        const dictionary: CabinetManagement.ConsumablesDictionarySearchParams = {
            ...item, // 其他属性  
        };
        return dictionary;
    });

    return { items: processedItems, page, total, pagesize };
}


export function adapterOfFetchLocalDictionaryList(response: { page: number, pagesize: number, total: number, items: Array<CabinetManagement.ConsumablesDictionarySearchParams> }): { items: CabinetManagement.ConsumablesDictionarySearchParams[], page: number, total: number, pagesize: number } {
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

    const processedItems = items.map((item) => {
        
        const localdictionary: CabinetManagement.ConsumablesDictionarySearchParams = {
            ...item, // 其他属性  
        };
        return localdictionary;
    });

    return { items: processedItems, page, total, pagesize };
}
  
