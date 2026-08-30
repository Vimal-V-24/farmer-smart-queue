import { Ticket, Clock, Users, MapPin, Wheat } from 'lucide-react';

const STATUS_STYLES = {
  BOOKED: 'bg-field-100 text-field-700',
  CHECKED_IN: 'bg-wheat-100 text-wheat-800',
  WAITING: 'bg-wheat-100 text-wheat-800',
  CALLED: 'bg-orange-100 text-orange-700 animate-pulse',
  SERVING: 'bg-field-700 text-white',
  COMPLETED: 'bg-field-100 text-field-800',
  SKIPPED: 'bg-red-100 text-red-700',
  ABSENT: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-earth-100 text-earth-900/50',
};

/**
 * The signature visual element of the app: a printed-ticket-style token card
 * with a dashed perforation, used consistently across the farmer dashboard,
 * kiosk confirmation screen, and digital display board.
 */
export default function TokenTicket({ token, farmersAhead, centreName, compact = false }) {
  if (!token) return null;

  const statusClass = STATUS_STYLES[token.status] || 'bg-field-100 text-field-700';

  return (
    <div className="ticket overflow-hidden">
      <div className="flex items-center justify-between bg-field-800 px-5 py-3 text-white">
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 text-wheat-300" />
          <span className="label-eyebrow !text-wheat-300">Queue Token</span>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${statusClass}`}>
          {token.status?.replace('_', ' ')}
        </span>
      </div>

      <div className="px-5 py-5">
        <div className="font-token text-4xl font-bold tracking-wider text-field-900">
          {token.tokenNumber}
        </div>
        {centreName && (
          <p className="mt-1 flex items-center gap-1 text-sm text-earth-900/60">
            <MapPin className="h-3.5 w-3.5" /> {centreName}
          </p>
        )}

        {!compact && (
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <Stat icon={Users} label="Farmers Ahead" value={farmersAhead ?? token.queuePosition ?? 0} />
            <Stat icon={Clock} label="Est. Wait" value={`${token.estimatedWaitMinutes ?? 0} min`} />
            <Stat
              icon={Wheat}
              label="Crop"
              value={token.crop?.name || '—'}
            />
            <Stat
              icon={Ticket}
              label="Counter"
              value={token.counter?.label || 'Not Assigned'}
            />
          </div>
        )}
      </div>

      <div className="ticket-perforation mx-5" />

      <div className="flex items-center justify-between px-5 py-3 text-xs text-earth-900/50">
        <span>{token.sourceType === 'ONLINE' ? 'Booked Online' : 'Kiosk Walk-in'}</span>
        <span>{token.service?.name}</span>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg bg-field-50 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-field-600">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-0.5 truncate text-sm font-bold text-earth-900">{value}</div>
    </div>
  );
}
