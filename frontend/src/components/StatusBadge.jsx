const palette = {
  IDLE: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100',
  RUNNING: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-200',
  SUCCESS: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200',
  FAILED: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-200',
  RETRYING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-200',
  PAUSED: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-200',
  WAITING: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-200'
};

export default function StatusBadge({ status }) {
  const color = palette[status] || palette.IDLE;
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>
      {status || 'IDLE'}
    </span>
  );
}
