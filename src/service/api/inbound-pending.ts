// One outstanding batch per server, operator and inbound mode. The IndexedDB
// read/write transaction serializes reservations across tabs and page reloads.
export interface InboundBatch {
  userID: number;
  type: string;
  bindingId?: number | null;
  target_location_id: string;
  timestamp: string;
  items: { rfid: string }[];
}
export type SavedBatch = InboundBatch & { request_id: string };

export function scopeOf(server: string, actor: number, mode: string) {
  if (!Number.isSafeInteger(actor) || actor < 1 || !['hasOrder', 'noOrder'].includes(mode))
    throw new Error('请核对登录用户和入库方式');
  return JSON.stringify([server, actor, mode]);
}

export function reserveBatch(prior: SavedBatch | undefined, batch: InboundBatch): SavedBatch {
  // Persist exactly the JSON sent over the wire. Generated timestamps change
  // when the operator taps submit again, while the original payload must not.
  const clean: InboundBatch = JSON.parse(JSON.stringify(batch));
  const tags = clean.items.map(item => item.rfid);
  if (!tags.length || tags.some(tag => !tag) || new Set(tags).size !== tags.length)
    throw new Error('提交标签为空或重复');
  if (prior) {
    const content = (b: InboundBatch) => JSON.stringify({ ...b, timestamp: '', request_id: '' });
    if (content(prior) !== content(clean)) throw new Error('还有未确认的入库单，请先核对原单');
    return prior;
  }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
  return { ...clean, request_id: id };
}

export function pendingBatch(key: string, action?: { save: InboundBatch } | { remove: string }): Promise<SavedBatch | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('hcw-inbound-v2', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('batches');
    open.onerror = () => reject(new Error('无法访问入库回执队列'));
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('batches', action ? 'readwrite' : 'readonly');
      const store = tx.objectStore('batches');
      const read = store.get(key);
      let result: SavedBatch | undefined;
      read.onsuccess = () => {
        try {
          result = read.result;
          if (action && 'save' in action) {
            result = reserveBatch(result, action.save);
            if (!read.result) store.add(result, key);
          } else if (action && result?.request_id === action.remove) {
            store.delete(key);
            result = undefined;
          }
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.onabort = () => {
        db.close();
        reject(new Error('入库回执队列保存失败，请核对库存后重试'));
      };
      tx.oncomplete = () => {
        db.close();
        resolve(result);
      };
    };
  });
}

export function terminalRejection(raw: unknown, id: string): boolean {
  const reply = raw as { request_id?: string; status?: number; message?: string; data?: unknown };
  return reply?.request_id === id && (reply.status === 400 || reply.status === 409) &&
    typeof reply.message === 'string' && !!reply.message && !reply.message.includes('提交编号已用于其他内容') &&
    (reply.data == null || (reply.data as { committed?: number }).committed === 0);
}
