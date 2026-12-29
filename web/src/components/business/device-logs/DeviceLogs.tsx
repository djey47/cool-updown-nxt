import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IoArrowBack, IoRefresh } from 'react-icons/io5';
import { getServerLogs } from '../../../api/logs';
import Button from '../../atoms/button/Button';
import type { ServerLogEntry, ServerLogLevel } from '../../../model/logs';

const levelStyles: Record<ServerLogLevel, string> = {
  trace: 'bg-slate-700 text-slate-200',
  debug: 'bg-sky-900 text-sky-200',
  info: 'bg-emerald-900 text-emerald-200',
  warn: 'bg-amber-900 text-amber-200',
  error: 'bg-rose-900 text-rose-200',
  fatal: 'bg-red-950 text-red-200',
  silent: 'bg-slate-700 text-slate-300',
};

const availableLevels: ServerLogLevel[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];
const deviceActionEndpoints = new Set(['power-on', 'power-off']);

const DeviceLogs = ({ deviceId, deviceName, onBackToDevices }: DeviceLogsProps) => {
  const [maxNbEvents, setMaxNbEvents] = useState(100);
  const [selectedLevel, setSelectedLevel] = useState<ServerLogLevel | 'all'>('all');
  const [textFilter, setTextFilter] = useState('');
  const { data, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['server-logs', deviceId, maxNbEvents],
    queryFn: () => getServerLogs(maxNbEvents, deviceId),
    refetchInterval: 5000,
  });

  const deviceScopedLogs = deviceId
    ? filterLogsForDevice(data?.logs ?? [], deviceId)
    : data?.logs ?? [];
  const filteredLogs = deviceScopedLogs.filter((entry) =>
    (selectedLevel === 'all' || entry.level === selectedLevel) &&
    matchesTextFilter(entry, textFilter),
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 rounded bg-slate-950/90 p-4 text-slate-100 shadow-xl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBackToDevices && (
            <Button className="border border-slate-700" onClick={onBackToDevices}>
              <span className="flex items-center gap-2"><IoArrowBack /> Back to devices</span>
            </Button>
          )}
          <div>
            <h1 className="text-xl font-semibold">{deviceId ? `${deviceName ?? 'Device'} logs` : 'Server logs'}</h1>
            {deviceId && <p className="text-xs text-slate-400">Device ID: {deviceId}</p>}
            <p className="text-sm text-slate-400">
              Auto-refreshes every 5 seconds
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            Contains
            <input
              type="search"
              className="w-48 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100 placeholder:text-slate-500"
              value={textFilter}
              onChange={(event) => setTextFilter(event.target.value)}
              placeholder="Text, path, or client IP"
            />
          </label>
          <label className="flex items-center gap-2">
            Level
            <select
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
              value={selectedLevel}
              onChange={(event) => setSelectedLevel(event.target.value as ServerLogLevel | 'all')}
            >
              <option value="all">All</option>
              {availableLevels.map((level) => <option key={level} value={level}>{level.toUpperCase()}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Limit
            <select
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
              value={maxNbEvents}
              onChange={(event) => setMaxNbEvents(Number(event.target.value))}
            >
              {[100, 250, 500, 1000].map((limit) => <option key={limit} value={limit}>{limit}</option>)}
            </select>
          </label>
          <Button
            className="border border-slate-700"
            aria-label="Refresh logs"
            title="Refresh logs"
            onClick={() => void refetch()}
          >
            <IoRefresh className={isFetching ? 'animate-spin' : ''} />
          </Button>
        </div>
      </header>

      {data && (
        <p className="text-xs text-slate-400">
          {data.entryCount} shown of {data.totalEntryCount} · file {formatBytes(data.fileSizeBytes)}
        </p>
      )}

      {isLoading && <p role="status">Loading {deviceId ? 'device' : 'server'} logs…</p>}
      {error && (
        <p role="alert" className="rounded border border-rose-800 bg-rose-950/70 p-3 text-rose-200">
          Unable to load logs: {error.message}
        </p>
      )}
      {!isLoading && !error && filteredLogs.length === 0 && (
        <p className="rounded border border-slate-800 p-4 text-slate-400">
          {data?.logs.length
            ? 'No logs match the selected filters.'
            : deviceId ? 'No action logs available for this device.' : 'No logs available.'}
        </p>
      )}

      <div className="min-h-0 flex-1 overflow-auto rounded border border-slate-800 bg-black/40">
        {filteredLogs.map((entry, index) => (
          <LogRow key={`${entry.time}-${entry.requestId ?? index}-${index}`} entry={entry} />
        ))}
      </div>
    </section>
  );
};

interface LogRowProps {
  entry: ServerLogEntry;
}

interface DeviceLogsProps {
  deviceId?: string;
  deviceName?: string;
  onBackToDevices?: () => void;
}

const LogRow = ({ entry }: LogRowProps) => {
  const level = entry.level ?? 'silent';

  return (
    <article className="border-b border-slate-800/80 px-3 py-2 font-mono text-sm last:border-b-0">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <time className="shrink-0 text-slate-400" dateTime={new Date(entry.time).toISOString()}>
          {new Date(entry.time).toLocaleString()}
        </time>
        <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${levelStyles[level]}`}>
          {level.toUpperCase()}
        </span>
        {entry.action && <span className="text-indigo-300">{entry.action.toUpperCase()}</span>}
        {entry.result && <span className="text-slate-400">{entry.result}</span>}
        {entry.requestId && <span className="text-slate-500">({entry.requestId})</span>}
        <span className="min-w-0 flex-1 break-words text-slate-100">{entry.message}</span>
      </div>
      {(entry.request || entry.response) && (
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 pl-1 text-xs text-slate-400">
          {entry.request && <span>{entry.request.method} {entry.request.url}</span>}
          {entry.request && <span>Client IP: {entry.request.remoteAddress}</span>}
          {entry.response && <span>HTTP {entry.response.statusCode}</span>}
        </div>
      )}
    </article>
  );
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function matchesTextFilter(entry: ServerLogEntry, filter: string) {
  const normalizedFilter = filter.trim().toLocaleLowerCase();
  if (!normalizedFilter) return true;

  return [entry.message, entry.request?.url, entry.request?.remoteAddress]
    .some((value) => value?.toLocaleLowerCase().includes(normalizedFilter));
}

function filterLogsForDevice(logs: ServerLogEntry[], deviceId: string) {
  const requestIds = new Set(
    logs
      .filter((entry) => isActionRequestForDevice(entry, deviceId))
      .map((entry) => entry.requestId)
      .filter((requestId): requestId is string => Boolean(requestId)),
  );

  return logs.filter((entry) => {
    if (entry.message.trim().toLowerCase() === 'request completed') return false;

    return String(entry.deviceId ?? '') === deviceId ||
      isActionRequestForDevice(entry, deviceId) ||
      Boolean(entry.requestId && requestIds.has(entry.requestId));
  });
}

function isActionRequestForDevice(entry: ServerLogEntry, deviceId: string) {
  if (!entry.request?.url) return false;

  let pathname: string;
  try {
    pathname = new URL(entry.request.url, 'http://localhost').pathname;
  } catch {
    pathname = entry.request.url.split('?')[0];
  }

  const pathSegments = pathname.split('/').filter(Boolean);
  return pathSegments[pathSegments.length - 1] === deviceId &&
    deviceActionEndpoints.has(pathSegments[pathSegments.length - 2] ?? '');
}

export default DeviceLogs;
