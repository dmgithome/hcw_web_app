import TakeRecord from '@/views/record/take/index.vue';
import ReturnRecord from '@/views/record/return/index.vue';
import PutRecord from '@/views/record/put/index.vue';
import ReturnStockRecord from '@/views/record/returnStock/index.vue';
import ApplyRecord from '@/views/record/apply/index.vue';
import TraceRecord from '@/views/record/trace/index.vue';
import overtakeHandleRecord from '@/views/record/overtakeHandle/index.vue';
import callInventoryErrorHandleRecord from '@/views/record/callInventoryErrorHandle/index.vue';
import takeOrReturnConfirmRecord from '@/views/record/takeOrReturnConfirmRecord/index.vue';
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
import SystemSetting from '@/views/system/setting/index.vue';
import UserManagement from '@/views/system/user/index.vue';
import InterfaceManagement from '@/views/system/interface/index.vue';
import ErrorRecord from '@/views/system/error/index.vue';
import {
    AlertFilled,
    FileSearchOutlined,
    ShoppingOutlined,
    PieChartOutlined,
    AppstoreOutlined,
    SettingFilled,
    SafetyCertificateFilled,
    UnlockFilled
} from '@vicons/antd';

export const functions = [
    // 第一行
    {
        name: 'inventory',
        redirect: 'inventory_department',
        meta: {
            title: '库存查询',
            icon: PieChartOutlined,
            component: 'InventoryIndex'
        },
        children: [
            { name: 'inventory_subcode', meta: { title: '按耗材子编码展示', component: SubcodeQuery } },
            { name: 'inventory_batch', meta: { title: '按批号展示', component: BatchQuery } },
            { name: 'inventory_unique', meta: { title: '按唯一码展示', component: UniqueQuery } }
        ]
    },
    {
        name: 'record',
        redirect: 'record_take',
        meta: {
            title: '记录查询',
            icon: FileSearchOutlined,
            component: 'RecordIndex'
        },
        children: [
            { name: 'record_take', meta: { title: '取用记录', component: TakeRecord } },
            { name: 'record_return', meta: { title: '归还记录', component: ReturnRecord } },
            { name: 'record_put', meta: { title: '上架入库记录', component: PutRecord } },
            { name: 'record_returnStock', meta: { title: '退库记录', component: ReturnStockRecord } },
            { name: 'record_apply', meta: { title: '申领记录', component: ApplyRecord } },
            { name: 'record_trace', meta: { title: '唯一码追溯', component: TraceRecord } },
            { name: 'record_overtakeHandle', meta: { title: '越权处理记录', component: overtakeHandleRecord } },
            { name: 'record_callInventoryErrorHandle', meta: { title: '盘点异常处理记录', component: callInventoryErrorHandleRecord } },
            { name: 'record_takeOrReturnConfirm', meta: { title: '取用归还确认记录', component: takeOrReturnConfirmRecord } },

        ]
    },
    {
        name: 'apply',
        meta: {
            title: '科室申领',
            icon: ShoppingOutlined,
            component: ApplyIndex
        }
    },
    // 第二行
    {
        name: 'alert',
        redirect: 'alert_take',
        meta: {
            title: '预警',
            icon: AlertFilled,
            component: 'AlertIndex'
        },
        children: [
            { name: 'alert_take', meta: { title: '取用未归还预警', component: TakeAlert } },
            { name: 'alert_inventory', meta: { title: '库存预警', component: InventoryAlert } },
            { name: 'alert_expiry', meta: { title: '效期预警', component: ExpiryAlert } },
            { name: 'alert_overtake', meta: { title: '越权取用预警', component: OvertakeAlert } }
        ]
    },
    // 第三行
    {
        name: 'management',
        redirect: 'management_single',
        meta: {
            title: '入库退库',
            icon: AppstoreOutlined,
            component: 'ManagementIndex'
        },
        children: [
            { name: 'management_single', meta: { title: '有单入库', component: SinglePutManagement } },
            { name: 'management_none', meta: { title: '无单入库', component: NonePutManagement } },
            { name: 'management_return', meta: { title: '无单退库', component: ReturnManagement } },
            { name: 'management_hasOrderReturn', meta: { title: '有单退库', component: hasOrderReturnManagement } },
            { name: 'management_inventory', meta: { title: '库存盘点', component: InventoryManagement } }

        ]
    },
    {
        name: 'system',
        redirect: 'system_setting',
        meta: {
            title: '系统管理',
            icon: SafetyCertificateFilled,
            component: 'SystemIndex'
        },
        children: [
            { name: 'system_setting', meta: { title: '系统设置', component: SystemSetting } },
            { name: 'system_user', meta: { title: '用户管理', component: UserManagement } },
            { name: 'system_interface', meta: { title: '接口管理', component: InterfaceManagement } },
            { name: 'system_error', meta: { title: '异常记录查询', component: ErrorRecord } }
        ]
    },
    {
        name: 'cabinet',
        redirect: 'cabinet_business',
        meta: {
            title: '货柜设置',
            icon: SettingFilled,
            component: 'CabinetIndex'
        },
        children: [
            { name: 'cabinet_business', meta: { title: '业务设置', component: BusinessSetting } },
            { name: 'cabinet_consumable', meta: { title: '耗材字典', component: ConsumableDictionary } },
            { name: 'cabinet_department', meta: { title: '科室与货柜组', component: DepartmentCabinet } }
        ]
    },
    // 开门模块放在右下角
    {
        name: 'open',
        meta: {
            title: '开门',
            icon: UnlockFilled,
            component: 'OpenIndex'
        }
    }
];