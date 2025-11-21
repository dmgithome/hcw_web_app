import { isRef, unref, toRaw, isReactive } from 'vue';
import { stringify } from 'qs';
import FormData from 'form-data';
import { isArray, isFile, isObject, isDate } from '../common';

/**
 * 深度去 Ref/去 Proxy，生成可 JSON 序列化的 Plain 对象
 * - 保留 File/Blob/Date/原始类型
 * - 处理 Array/Object（含 reactive 对象）
 */
export function deepUnref<T = any>(input: T, seen: WeakSet<object> = new WeakSet()): T {
  // 原始类型 & null & undefined
  if (input === null || typeof input !== 'object') {
    // 如果是 Ref，解包 value
    // 但 typeof ref === 'object'，已在下方处理，这里仅兜底
    return input;
  }

  // Vue Ref
  if (isRef(input)) {
    // @ts-ignore
    return deepUnref(unref(input), seen) as unknown as T;
  }

  // File / Blob / Date 等直接返回
  // @ts-ignore
  if (isFile(input) || input instanceof Blob || isDate(input)) return input;

  // 防循环引用
  if (seen.has(input as object)) return input;
  seen.add(input as object);

  // Array
  if (Array.isArray(input)) {
    // @ts-ignore
    return (input as unknown as any[]).map(i => deepUnref(i, seen)) as unknown as T;
  }

  // 可能是 reactive/Proxy，对象化处理
  const src = isReactive(input) ? toRaw(input as object) : (input as object);
  if (isObject(src)) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(src)) {
      out[k] = deepUnref(v as any, seen);
    }
    // @ts-ignore
    return out as T;
  }

  // 其它对象（如 Map/Set）保持原样
  return input;
}

/**
 * 请求数据的转换
 * @param requestData - 请求数据
 * @param contentType - 请求头的Content-Type
 */
export async function transformRequestData(requestData: any, contentType?: UnionKey.ContentType) {
  // 统一先做 deep-unref，防止 Ref/Reactive 进入网络层
  let data = deepUnref(requestData);
  // form类型转换
  if (contentType === 'application/x-www-form-urlencoded') {
    data = stringify(requestData);
  }
  // form-data类型转换
  if (contentType === 'multipart/form-data') {
    data = await handleFormData(requestData);
  }

  return data;
}
/**
 * 请求数据的转换
 * @param requestData - 请求数据
 * @param contentType - 请求头的Content-Type
 */
export async function transformAmisRequestData(requestData: any, contentType?: UnionKey.ContentType) {
  // 统一先做 deep-unref，防止 Ref/Reactive 进入网络层
  let data = deepUnref(requestData);
  // form类型转换
  if (contentType === 'application/x-www-form-urlencoded') {
    data = stringify(requestData);
  }
  // form-data类型转换
  if (contentType === 'multipart/form-data') {
    data = await handleFormData(requestData);
  }

  return data;
}
async function handleFormData(data: Record<string, any>) {
  const formData = new FormData();
  const entries = Object.entries(data);

  entries.forEach(async ([key, value]) => {
    const isFileType = isFile(value) || (isArray(value) && value.length && isFile(value[0]));

    if (isFileType) {
      await transformFile(formData, key, value);
    } else {
      formData.append(key, value);
    }
  });

  return formData;
}

/**
 * 接口为上传文件的类型时数据转换
 * @param key - 文件的属性名
 * @param file - 单文件或多文件
 */
async function transformFile(formData: FormData, key: string, file: File[] | File) {
  if (isArray(file)) {
    // 多文件
    await Promise.all(
      (file as File[]).map(item => {
        formData.append(key, item);
        return true;
      })
    );
  } else {
    // 单文件
    formData.append(key, file);
  }
}
