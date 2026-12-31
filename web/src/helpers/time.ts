import formatDistance from 'date-fns/formatDistance';
import formatDistanceStrict from 'date-fns/formatDistanceStrict';

export function prettyFormatDuration(seconds: number) {
  if (seconds === 0) {
    return '...';
  }
  return formatDistance(0, seconds * 1000, { includeSeconds: true });
}

export function formatDurationInHours(seconds: number) {
  return formatDistanceStrict(0, seconds * 1000, { unit: 'hour' });
}
