import { Sprout, AlertTriangle, Inbox } from 'lucide-react';

export function Loader({ full, label = 'Loading...' }) {
  const content = (
    <div className="flex flex-col items-center gap-3 py-10 text-field-700">
      <Sprout className="h-8 w-8 animate-pulse" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
  if (full) {
    return <div className="flex min-h-[60vh] items-center justify-center">{content}</div>;
  }
  return content;
}

export function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-field-200 bg-field-50/50 px-6 py-14 text-center">
      <Icon className="h-9 w-9 text-field-400" />
      <h3 className="text-lg font-semibold text-earth-900">{title}</h3>
      {message && <p className="max-w-sm text-sm text-earth-900/60">{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-100 bg-red-50 px-6 py-10 text-center">
      <AlertTriangle className="h-8 w-8 text-red-500" />
      <p className="text-sm font-medium text-red-700">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary mt-1">
          Try again
        </button>
      )}
    </div>
  );
}

export default Loader;
