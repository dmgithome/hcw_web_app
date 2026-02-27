import {
  AlertFilled,
  FileSearchOutlined,
  ShoppingOutlined,
  PieChartOutlined,
  AppstoreOutlined,
  SettingFilled,
  SafetyCertificateFilled,
  DesktopOutlined
} from '@vicons/antd';
import { defineAsyncComponent, h } from 'vue';

const AsyncLoading = {
  name: 'HomeAsyncLoading',
  render() {
    return h('div', { class: 'home-async-loading' }, '页面加载中...');
  }
};

const AsyncError = {
  name: 'HomeAsyncError',
  render() {
    return h('div', { class: 'home-async-error' }, '页面加载失败，请重试');
  }
};

function lazyView(loader: () => Promise<unknown>) {
  return defineAsyncComponent({
    loader: loader as () => Promise<{ default: unknown }>,
    loadingComponent: AsyncLoading,
    errorComponent: AsyncError,
    delay: 0,
    timeout: 12000,
    suspensible: false,
    onError(error, retry, fail, attempts) {
      if (attempts <= 1) {
        retry();
      } else {
        console.error('[home-async] component load failed:', error);
        fail();
      }
    }
  });
}

const TakeRecord = lazyView(() => import('@/views/record/take/index.vue'));
const ReturnRecord = lazyView(() => import('@/views/record/return/index.vue'));
const PutRecord = lazyView(() => import('@/views/record/put/index.vue'));
const ReturnStockRecord = lazyView(() => import('@/views/record/returnStock/index.vue'));
const ApplyRecord = lazyView(() => import('@/views/record/apply/index.vue'));
const TraceRecord = lazyView(() => import('@/views/record/trace/index.vue'));
const LedgerRecord = lazyView(() => import('@/views/record/ledger/index.vue'));
const overtakeHandleRecord = lazyView(() => import('@/views/record/overtakeHandle/index.vue'));
// 已移除盘点异常处理记录页面
const takeOrReturnConfirm = lazyView(() => import('@/views/record/takeOrReturnConfirm/index.vue'));
const ExclusionRecord = lazyView(() => import('@/views/record/exclusion/index.vue'));
const SubcodeQuery = lazyView(() => import('@/views/inventory/subcode/index.vue'));
const BatchQuery = lazyView(() => import('@/views/inventory/batch/index.vue'));
const UniqueQuery = lazyView(() => import('@/views/inventory/unique/index.vue'));
const InventoryTask = lazyView(() => import('@/views/inventory/task/index.vue'));
const TakeAlert = lazyView(() => import('@/views/alert/take/index.vue'));
const InventoryAlert = lazyView(() => import('@/views/alert/inventory/index.vue'));
const OvertakeAlert = lazyView(() => import('@/views/alert/overtake/index.vue'));
const ExpiryAlert = lazyView(() => import('@/views/alert/expiry/index.vue'));
const ApplyIndex = lazyView(() => import('@/views/apply/index.vue'));
const DepartmentCabinet = lazyView(() => import('@/views/cabinet/department/index.vue'));
const BusinessSetting = lazyView(() => import('@/views/cabinet/setting/index.vue'));
const ConsumableDictionary = lazyView(() => import('@/views/cabinet/dictionary/index.vue'));
const NonePutManagement = lazyView(() => import('@/views/management/none/index.vue'));
const ReturnManagement = lazyView(() => import('@/views/management/return/index.vue'));
const SystemSetting = lazyView(() => import('@/views/system/setting/index.vue'));
const UserManagement = lazyView(() => import('@/views/system/user/index.vue'));
const ViewManager = lazyView(() => import('@/views/system/view-manager/index.vue'));
const InterfaceManagement = lazyView(() => import('@/views/system/interface/index.vue'));
const ErrorRecord = lazyView(() => import('@/views/system/error/index.vue'));
const SystemLog = lazyView(() => import('@/views/system/log/index.vue'));
const readerReturnManagement = lazyView(() => import('@/views/management/readerOrderReturn/index.vue'));
const DisabledAlert = lazyView(() => import('@/views/_builtin/blank-page/index.vue'));
// 已移除手术模式相关页面
const TakeReturnPageTake = lazyView(() => import('@/views/takeandreturn/readertake/index.vue'));
const TakeReturnPageReturn = lazyView(() => import('@/views/takeandreturn/readerreturn/index.vue'));
const TransferPage = lazyView(() => import('@/views/takeandreturn/transfer/index.vue'));
const readerPutManagement = lazyView(() => import('@/views/management/readerOrder/index.vue'));

export const functions = [
  // 第一行
  {
    name: 'inventory',
    redirect: 'inventory_subcode',
    meta: {
      title: '库存查询',
      icon: PieChartOutlined,
      component: 'InventoryIndex',
      permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
    },
    children: [
      {
        name: 'inventory_subcode',
        meta: {
          title: '按耗材子编码展示',
          component: SubcodeQuery,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'inventory_batch',
        meta: {
          title: '按批号展示',
          component: BatchQuery,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'inventory_unique',
        meta: {
          title: '按唯一码展示',
          component: UniqueQuery,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'inventory_task',
        meta: {
          title: '库存盘点',
          component: InventoryTask,
          permissions: ['admin', '管理员', '运维人员', '库管员']
        }
      }
    ]
  },
  {
    name: 'record',
    redirect: 'record_take',
    meta: {
      title: '记录查询',
      icon: FileSearchOutlined,
      component: 'RecordIndex',
      permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
    },
    children: [
      {
        name: 'record_take',
        meta: {
          title: '取用记录',
          component: TakeRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'record_return',
        meta: {
          title: '归还记录',
          component: ReturnRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'record_put',
        meta: {
          title: '上架入库记录',
          component: PutRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'record_returnStock',
        meta: {
          title: '退库记录',
          component: ReturnStockRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'record_overtakeHandle',
        meta: {
          title: '越权处理记录',
          component: overtakeHandleRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      // 已移除：盘点异常处理记录
      { name: 'record_takeOrReturnConfirm', meta: { title: '取用归还确认记录', component: takeOrReturnConfirm } },
      {
        name: 'record_apply',
        meta: {
          title: '申领记录',
          component: ApplyRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'record_trace',
        meta: {
          title: '唯一码追溯',
          component: TraceRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'record_ledger',
        meta: {
          title: '出入台账',
          component: LedgerRecord,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'record_exclusion',
        meta: {
          title: '移除记录',
          component: ExclusionRecord,
          permissions: ['super', 'admin', '管理员', '运维人员', '库管员']
        }
      }
    ]
  },
  {
    name: 'apply',
    meta: {
      title: '科室申领',
      icon: ShoppingOutlined,
      component: ApplyIndex,
      permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
    }
  },
  // 第二行
  {
    name: 'alert',
    redirect: 'alert_inventory',
    meta: {
      title: '预警',
      icon: AlertFilled,
      component: 'AlertIndex',
      permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
    },
    children: [
      {
        name: 'alert_inventory',
        meta: {
          title: '库存预警',
          component: InventoryAlert,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'alert_expiry',
        meta: {
          title: '效期预警',
          component: ExpiryAlert,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'alert_overtake',
        meta: {
          title: '越权取用预警',
          component: OvertakeAlert,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'alert_take',
        meta: {
          title: '取用未归还预警',
          component: TakeAlert,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      },
      {
        name: 'alert_disabled',
        meta: {
          title: '',
          component: DisabledAlert,
          permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
        }
      }
    ]
  },
  // 第三行
  {
    name: 'management',
    redirect: 'management_none',
    meta: {
      title: '入库退库',
      icon: AppstoreOutlined,
      component: 'ManagementIndex',
      permissions: ['admin', '管理员', '运维人员', '库管员']
    },
    children: [
      {
        name: 'management_none',
        meta: {
          title: '无单入库',
          component: NonePutManagement,
          permissions: ['admin', '管理员', '运维人员', '库管员']
        }
      },
      {
        name: 'management_return',
        meta: { title: '无单退库', component: ReturnManagement, permissions: ['admin', '管理员', '运维人员', '库管员'] }
      },
      {
        name: 'management_readerOrder',
        meta: {
          title: '有单读码入库',
          component: readerPutManagement,
          permissions: ['admin', '管理员', '运维人员', '库管员']
        }
      },
      {
        name: 'management_readerOrderReturn',
        meta: {
          title: '有单读码退库',
          component: readerReturnManagement,
          permissions: ['admin', '管理员', '运维人员', '库管员']
        }
      }
    ]
  },
  {
    name: 'system',
    redirect: 'system_setting',
    meta: {
      title: '系统管理',
      icon: SafetyCertificateFilled,
      component: 'SystemIndex',
      permissions: ['admin', '管理员', '运维人员']
    },
    children: [
      {
        name: 'system_setting',
        meta: {
          title: '系统设置',
          component: SystemSetting,
          permissions: ['admin', '管理员', '运维人员']
        }
      },
      {
        name: 'system_user',
        meta: {
          title: '用户管理',
          component: UserManagement,
          permissions: ['admin', '管理员', '运维人员']
        }
      },
      {
        name: 'system_view',
        meta: {
          title: '视图管理',
          component: ViewManager,
          permissions: ['admin', '管理员', '运维人员']
        }
      },
      {
        name: 'system_interface',
        meta: {
          title: '接口管理',
          component: InterfaceManagement,
          permissions: ['admin', '管理员', '运维人员']
        }
      },
      {
        name: 'system_error',
        meta: {
          title: '异常记录查询',
          component: ErrorRecord,
          permissions: ['admin', '管理员', '运维人员']
        }
      },
      {
        name: 'system_log',
        meta: {
          title: '操作日志',
          component: SystemLog,
          permissions: ['admin', '管理员', '运维人员']
        }
      }
    ]
  },
  {
    name: 'cabinet',
    redirect: 'cabinet_business',
    meta: {
      title: '货柜设置',
      icon: SettingFilled,
      component: 'CabinetIndex',
      permissions: ['admin', '管理员', '运维人员', '库管员']
    },
    children: [
      {
        name: 'cabinet_business',
        meta: {
          title: '业务设置',
          component: BusinessSetting,
          permissions: ['admin', '管理员', '运维人员', '库管员']
        }
      },
      {
        name: 'cabinet_consumable',
        meta: {
          title: '耗材字典',
          component: ConsumableDictionary,
          permissions: ['admin', '管理员', '运维人员', '库管员']
        }
      },
      {
        name: 'cabinet_department',
        meta: {
          title: '科室与货柜组',
          component: DepartmentCabinet,
          permissions: ['admin', '管理员', '运维人员', '库管员']
        }
      }
    ]
  },

  // 已移除：开门模块
  // 手术模式模块已移除
  // 取用/归还：两个独立入口（首页菜单按钮）
  {
    name: 'take_read',
    meta: {
      title: '耗材取用',
      icon: DesktopOutlined,
      component: TakeReturnPageTake,
      permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
    }
  },
  {
    name: 'return_read',
    meta: {
      title: '耗材归还',
      icon: DesktopOutlined,
      component: TakeReturnPageReturn,
      permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
    }
  },
  {
    name: 'transfer_read',
    meta: {
      title: '移库记录',
      icon: DesktopOutlined,
      component: TransferPage,
      permissions: ['admin', '管理员', '运维人员', '库管员']
    }
  }
  // 库存盘点 已移除
];

function warmComponent(component: unknown) {
  const loader = (component as { __asyncLoader?: () => Promise<unknown> })?.__asyncLoader;
  if (typeof loader === 'function') {
    void loader().catch(() => void 0);
  }
}

export function warmHomeFunctionComponents(targetNames: string[] = []) {
  const targets = new Set(targetNames);
  const shouldWarm = (name: string) => targets.size === 0 || targets.has(name);

  for (const item of functions as any[]) {
    if (shouldWarm(item.name)) {
      warmComponent(item?.meta?.component);
    }

    const children = item?.children || [];
    for (const child of children) {
      if (shouldWarm(child.name)) {
        warmComponent(child?.meta?.component);
      }
    }
  }
}
