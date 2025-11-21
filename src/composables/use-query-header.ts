import dayjs from 'dayjs';

export type DateRange = [number, number] | null;

export function useQueryHeader() {
  const disableFutureDate = (timestamp: number) => {
    const today = new Date().setHours(0, 0, 0, 0);
    return timestamp > today;
  };

  const todayRange = (): [number, number] => {
    const start = dayjs().startOf('day').valueOf();
    const end = dayjs().endOf('day').valueOf();
    return [start, end];
  };

  const yesterdayRange = (): [number, number] => {
    const start = dayjs().subtract(1, 'day').startOf('day').valueOf();
    const end = dayjs().subtract(1, 'day').endOf('day').valueOf();
    return [start, end];
  };

  const last7DaysRange = (): [number, number] => {
    const start = dayjs().subtract(6, 'day').startOf('day').valueOf();
    const end = dayjs().endOf('day').valueOf();
    return [start, end];
  };

  const normalizeRange = (range: DateRange, withTime = false): [string, string] | null => {
    if (!range) return null;
    const fmt = withTime ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD';
    return [dayjs(range[0]).format(fmt), dayjs(range[1]).format(fmt)];
  };

  const resetByFields = (model: Record<string, any>, fields: Array<{ prop: string }>) => {
    fields.forEach(f => {
      model[f.prop] = null;
    });
  };

  return {
    disableFutureDate,
    todayRange,
    yesterdayRange,
    last7DaysRange,
    normalizeRange,
    resetByFields
  };
}
