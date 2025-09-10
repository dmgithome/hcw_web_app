import TakeRecord from '@/views/record/take/index.vue';
import ReturnRecord from '@/views/record/return/index.vue';
import PutRecord from '@/views/record/put/index.vue';
import ReturnStockRecord from '@/views/record/returnStock/index.vue';
import ApplyRecord from '@/views/record/apply/index.vue';
import TraceRecord from '@/views/record/trace/index.vue';
import overtakeHandleRecord from '@/views/record/overtakeHandle/index.vue';
import callInventoryErrorHandleRecord from '@/views/record/callInventoryErrorHandle/index.vue';
import takeOrReturnConfirm from '@/views/record/takeOrReturnConfirm/index.vue';
import SubcodeQuery from '@/views/inventory/subcode/index.vue';
import BatchQuery from '@/views/inventory/batch/index.vue';
import UniqueQuery from '@/views/inventory/unique/index.vue';
import TakeAlert from '@/views/alert/take/index.vue';
import InventoryAlert from '@/views/alert/inventory/index.vue';
import OvertakeAlert from '@/views/alert/overtake/index.vue';
import ExpiryAlert from '@/views/alert/expiry/index.vue';
import ApplyIndex from '@/views/apply/index.vue';
import DepartmentCabinet from '@/views/cabinet/department/index.vue';
import BusinessSetting from '@/views/cabinet/setting/index.vue';
import ConsumableDictionary from '@/views/cabinet/dictionary/index.vue';
import SinglePutManagement from '@/views/management/single/index.vue';
import NonePutManagement from '@/views/management/none/index.vue';
import ReturnManagement from '@/views/management/return/index.vue';
import hasOrderReturnManagement from '@/views/management/hasOrderReturn/index.vue';
import InventoryManagement from '@/views/management/inventory/index.vue';
import ScannerInventoryManagement from '@/views/management/Scannerinventory/index.vue';
import SystemSetting from '@/views/system/setting/index.vue';
import UserManagement from '@/views/system/user/index.vue';
import InterfaceManagement from '@/views/system/interface/index.vue';
import ErrorRecord from '@/views/system/error/index.vue';
import SystemLog from '@/views/system/log/index.vue';
import OperationMode from '~/src/views/surgery/operation/OperationMaterial.vue';
import OperationTake from '~/src/views/surgery/surgerytake/index.vue';
import OperationReturn from '~/src/views/surgery/surgeryreturn/index.vue';
import TakeReturnPageTake from '~/src/views/takeandreturn/readertake/index.vue';
import TakeReturnPageReturn from '~/src/views/takeandreturn/readerreturn/index.vue';
import readerPutManagement from '~/src/views/management/readerOrder/index.vue';
import readerReturnManagement from '@/views/management/readerOrderReturn/index.vue';
import ReaderInventoryCount from '~/src/views/Inventorycount/reader/index.vue';

import DisabledAlert from "@/views/_builtin/blank-page/index.vue"
import {
    AlertFilled,
    FileSearchOutlined,
    ShoppingOutlined,
    PieChartOutlined,
    AppstoreOutlined,
    SettingFilled,
    SafetyCertificateFilled,
    DesktopOutlined,
    UnlockFilled
} from '@vicons/antd';

export const functions = [
    // 第一行
    {
        name: 'inventory',
        redirect: 'inventory_subcode',
        meta: {
            title: '库存查询',
            icon: PieChartOutlined,
            component: 'InventoryIndex',
            permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
        },
        children: [
            {
                name: 'inventory_subcode', meta: {
                    title: '按耗材子编码展示', component: SubcodeQuery,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'inventory_batch', meta: {
                    title: '按批号展示', component: BatchQuery,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'inventory_unique', meta: {
                    title: '按唯一码展示', component: UniqueQuery,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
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
                name: 'record_take', meta: {
                    title: '取用记录', component: TakeRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'record_return', meta: {
                    title: '归还记录', component: ReturnRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'record_put', meta: {
                    title: '上架入库记录', component: PutRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'record_returnStock', meta: {
                    title: '退库记录', component: ReturnStockRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'record_overtakeHandle', meta: {
                    title: '越权处理记录', component: overtakeHandleRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'record_callInventoryErrorHandle', meta: {
                    title: '盘点异常处理记录', component: callInventoryErrorHandleRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            { name: 'record_takeOrReturnConfirm', meta: { title: '取用归还确认记录', component: takeOrReturnConfirm } },
            {
                name: 'record_apply', meta: {
                    title: '申领记录', component: ApplyRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'record_trace', meta: {
                    title: '唯一码追溯', component: TraceRecord,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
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
                name: 'alert_inventory', meta: {
                    title: '库存预警', component: InventoryAlert,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'alert_expiry', meta: {
                    title: '效期预警', component: ExpiryAlert,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'alert_overtake', meta: {
                    title: '越权取用预警', component: OvertakeAlert,
                    permissions: ['admin', '管理员', '运维人员', '库管员', '医生/护士']
                }
            },
            {
                name: 'alert_take', meta: {
                    title: '取用未归还预警', component: TakeAlert,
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
        redirect: 'management_single',
        meta: {
            title: '入库退库',
            icon: AppstoreOutlined,
            component: 'ManagementIndex',
            permissions: ['admin', '管理员', '运维人员', '库管员',]
        },
        children: [
            { name: 'management_single', meta: { title: '有单入库', component: SinglePutManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } },
            { name: 'management_none', meta: { title: '无单入库', component: NonePutManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } },
            { name: 'management_return', meta: { title: '无单退库', component: ReturnManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } },
            { name: 'management_hasOrderReturn', meta: { title: '有单退库', component: hasOrderReturnManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } },
            { name: 'management_readerOrder', meta: { title: '有单读码入库', component: readerPutManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } },
            { name: 'management_readerOrderReturn', meta: { title: '有单读码退库', component: readerReturnManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } },
            { name: 'management_inventory', meta: { title: 'RFID库存盘点', component: InventoryManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } },
            { name: 'management_scanner_inventory', meta: { title: '扫码库存盘点', component: ScannerInventoryManagement, permissions: ['admin', '管理员', '运维人员', '库管员',] } }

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
                name: 'system_setting', meta: {
                    title: '系统设置', component: SystemSetting,
                    permissions: ['admin', '管理员', '运维人员']
                }
            },
            {
                name: 'system_user', meta: {
                    title: '用户管理', component: UserManagement,
                    permissions: ['admin', '管理员', '运维人员']
                }
            },
            {
                name: 'system_interface', meta: {
                    title: '接口管理', component: InterfaceManagement,
                    permissions: ['admin', '管理员', '运维人员']
                }
            },
            {
                name: 'system_error', meta: {
                    title: '异常记录查询', component: ErrorRecord,
                    permissions: ['admin', '管理员', '运维人员']
                }
            },
            {
                name: 'system_log', meta: {
                    title: '操作日志', component: SystemLog,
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
            permissions: ['admin', '管理员', '运维人员', "库管员"]
        },
        children: [
            {
                name: 'cabinet_business', meta: {
                    title: '业务设置', component: BusinessSetting,
                    permissions: ['admin', '管理员', '运维人员', "库管员"]
                }
            },
            {
                name: 'cabinet_consumable', meta: {
                    title: '耗材字典', component: ConsumableDictionary,
                    permissions: ['admin', '管理员', '运维人员', "库管员"]
                }
            },
            {
                name: 'cabinet_department', meta: {
                    title: '科室与货柜组', component: DepartmentCabinet,
                    permissions: ['admin', '管理员', '运维人员', "库管员"]
                }
            }
        ]
    },
    
    // 开门模块放在右下角
    {
        name: 'open',
        meta: {
            title: '开门',
            icon: UnlockFilled,
            component: 'OpenIndex',
            permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
        }
    },
    // 手术模式模块
    {
        name: 'operation_mode',
        meta: {
            title: '手术模式',
            icon: DesktopOutlined,
            component: 'OperationModeIndex',
            permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
        },
        children: [
            {
                name: 'operation_take', meta: {
                    title: '耗材取用', component: OperationTake,
                    permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
                }
            },
            {
                name: 'operation_mode', meta: {
                    title: '手术模式', component: OperationMode,
                    permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
                }
            },
            {
                name: 'operation_return', meta: {
                    title: '耗材归还', component: OperationReturn,
                    permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
                }
            },
        ]
    },
    // 取还页模块
    {
        name: 'take_return_page',
        meta: {
            title: '取用归还',
            icon: DesktopOutlined,
            component: 'TakeReturnPageIndex',
            permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
        },
        children: [
            {
                name: 'take_return_page_take', meta: {
                    title: '读码取用', component: TakeReturnPageTake,
                    permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
                }
            },
            {
                name: 'take_return_page_return', meta: {
                    title: '读码归还', component: TakeReturnPageReturn,
                    permissions: ['admin', '管理员', '运维人员', "库管员", "医生/护士"]
                }
            },
        ]
    },
    //库存盘点
    {
        name: 'inventory_count', 
        meta: {
            title: '库存盘点',
            icon: DesktopOutlined,
            component: 'TakeReturnPageIndex',
            permissions: ['admin', '管理员', '运维人员', "库管员"]
        },
        children: [
            {
                name: 'inventory_count_reader', meta: {
                    title: '读码盘点', component: ReaderInventoryCount,
                    permissions: ['admin', '管理员', '运维人员', "库管员"]
                }
            },
        ]
    },
];