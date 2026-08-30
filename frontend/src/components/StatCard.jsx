export default function StatCard({ icon: Icon, label, value, accent = 'field', suffix }) {
  const accents = {
    field: 'bg-field-100 text-field-800',
    wheat: 'bg-wheat-100 text-wheat-800',
    red: 'bg-red-100 text-red-700',
  };
  return (
    <div className="card flex items-center gap-4">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accents[accent]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-earth-900/50">{label}</p>
        <p className="truncate text-2xl font-bold text-earth-900">
          {value}
          {suffix && <span className="ml-1 text-sm font-medium text-earth-900/50">{suffix}</span>}
        </p>
      </div>
    </div>
  );
}
