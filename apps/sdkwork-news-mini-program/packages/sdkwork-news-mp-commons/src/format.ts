const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const;

/** App bar date, e.g. `12月8日周一` (baseline §3.2, `Intl` zh-CN shape). */
export function formatMiniProgramToday(now = new Date()): string {
  return `${now.getMonth() + 1}月${now.getDate()}日${WEEKDAYS[now.getDay()]}`;
}

export function formatReadMinutes(value?: number): string {
  return value && value > 0 ? `${value} 分钟` : "3 分钟";
}

export function truncate(value: string, maxLength: number): string {
  return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
}

/**
 * Feed section heading (baseline §3.7): search results win over the channel
 * name, which wins over the default title.
 */
export function formatSectionTitle(input: {
  channelTitle?: string | undefined;
  query?: string | undefined;
}): string {
  const query = input.query?.trim();
  if (query) {
    return `“${query}”的结果`;
  }
  const channelTitle = input.channelTitle?.trim();
  return channelTitle ? `${channelTitle}频道` : "最新动态";
}

/** `{n} 条` for the section heading, empty when there is nothing to count. */
export function formatSectionCount(count: number): string {
  return count > 0 ? `${count} 条` : "";
}

/** `“{query}”的搜索结果` for the query bar (baseline §3.11). */
export function formatQueryLabel(query: string): string {
  return `“${query.trim()}”的搜索结果`;
}

/** `约 {n} 分钟读完` used by the detail byline (baseline §3.13). */
export function formatReadingTime(readMinutes?: number): string {
  return readMinutes && readMinutes > 0 ? `约 ${readMinutes} 分钟读完` : "优质内容";
}
