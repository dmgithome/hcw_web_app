
// 系统管理相关API的适配器函数
export function adapterOfFetchExceptionRecordList(response: { page: number, pagesize: number, total: number, items: Array<SystemManagement.ExceptionRecordList> }): { items: SystemManagement.ExceptionRecordList[], page: number, total: number, pagesize: number } {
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
        
        const exceptionRecord: SystemManagement.ExceptionRecordList = {
            index: index + 1, // 索引从1开始
            key: item.id, // 假设每个项目都有一个唯一的ID
            ...item, // 其他属性  
        };
        return exceptionRecord;
    });

    return { items: processedItems, page, total, pagesize };
}

/**
 * 适配器函数：处理获取自动申领规则API的响应数据
 * @param response API响应数据
 * @returns 处理后的自动申领规则数据
 */
export function adapterOfFetchAutoApplyRule(data: CabinetManagement.AutoApplySetting | null): CabinetManagement.AutoApplySetting | null {
    console.log('适配器收到的data:', data);
    
    if (!data) {
        console.warn('获取自动申领规则失败: 数据为空');
        return null;
    }

    // 直接返回业务数据，因为已经是提取后的数据
    console.log('适配器成功处理数据，返回:', data);
    return data;
}

export function adapterOfFetchUserInfoList(response: { page: number, pagesize: number, total: number, items: Array<SystemManagement.UserInfoList> }): { items: SystemManagement.UserInfoList[], page: number, total: number, pagesize: number } {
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
        
        const UserInfoList: SystemManagement.UserInfoList = {
            index: index + 1, // 索引从1开始
            key: item.id, // 假设每个项目都有一个唯一的ID
            ...item, // 其他属性  
        };
        return UserInfoList;
    });

    return { items: processedItems, page, total, pagesize };
}
  