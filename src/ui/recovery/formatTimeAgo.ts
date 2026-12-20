// Says how long ago something happened in plain words, such as "2 minutes ago".

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MILLISECONDS_PER_SECOND = 1000;

const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

export function formatTimeAgo(then: Date, now: Date = new Date()): string {
  const seconds = Math.round((then.getTime() - now.getTime()) / MILLISECONDS_PER_SECOND);
  const minutes = Math.round(seconds / SECONDS_PER_MINUTE);
  if (Math.abs(minutes) < 1) return relativeTime.format(seconds, 'second');
  const hours = Math.round(minutes / MINUTES_PER_HOUR);
  if (Math.abs(hours) < 1) return relativeTime.format(minutes, 'minute');
  const days = Math.round(hours / HOURS_PER_DAY);
  if (Math.abs(days) < 1) return relativeTime.format(hours, 'hour');
  return relativeTime.format(days, 'day');
}
