import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Ticket,
  Clock,
  MonitorPlay,
  Smartphone,
  QrCode,
  Users,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { centreApi } from '../api/endpoints';

export default function Landing() {
  const [centres, setCentres] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    centreApi
      .list()
      .then(({ data }) => setCentres(data.centres))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-field-100 bg-field-900">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 1px, transparent 14px)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="flex items-center gap-2 text-wheat-300">
            <Sprout className="h-5 w-5" />
            <span className="label-eyebrow !text-wheat-300">Farmer Procurement Centres</span>
          </div>
          <h1 className="mt-5 max-w-2xl font-display text-4xl font-semibold leading-tight text-white sm:text-6xl">
            Skip the Queue.
            <br />
            <span className="text-wheat-300">Save Your Time.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/70">
            Book your procurement token online or generate one at the centre, and track your
            estimated waiting time in real time.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/register" className="btn-wheat">
              <Ticket className="h-5 w-5" /> Book Online
            </Link>
            <Link
              to="/kiosk"
              className="btn-secondary !border-white !bg-transparent !text-white hover:!bg-white/10"
            >
              <QrCode className="h-5 w-5" /> Kiosk Mode
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1 self-center text-sm font-semibold text-wheat-300 hover:text-wheat-200"
            >
              Login <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Live centre status */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <span className="label-eyebrow">Right Now</span>
            <h2 className="mt-1 text-2xl font-semibold text-earth-900">Live Centre Status</h2>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-40 animate-pulse bg-field-50" />
            ))}
          </div>
        ) : centres.length === 0 ? (
          <p className="rounded-xl border border-dashed border-field-200 p-6 text-center text-earth-900/50">
            No centres available yet. Once an administrator adds a procurement centre, live status
            will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {centres.map((c) => (
              <div key={c._id} className="card">
                <div className="flex items-start justify-between">
                  <h3 className="font-display text-lg font-semibold text-earth-900">{c.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
                      c.occupancyPct > 80
                        ? 'bg-red-100 text-red-700'
                        : c.occupancyPct > 50
                        ? 'bg-wheat-100 text-wheat-800'
                        : 'bg-field-100 text-field-700'
                    }`}
                  >
                    {c.occupancyPct > 80 ? 'Busy' : c.occupancyPct > 50 ? 'Moderate' : 'Available'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-earth-900/50">{c.district}, {c.state}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <MiniStat label="Waiting" value={c.waitingCount} />
                  <MiniStat label="Counters" value={c.activeCounters} />
                  <MiniStat label="Occupancy" value={`${c.occupancyPct}%`} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="border-y border-field-100 bg-field-50/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="label-eyebrow">How It Works</span>
          <h2 className="mt-1 text-2xl font-semibold text-earth-900">
            Two ways in, one unified queue
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="card">
              <Smartphone className="h-8 w-8 text-field-700" />
              <h3 className="mt-3 font-display text-xl font-semibold">Book Online</h3>
              <ol className="mt-3 space-y-2 text-sm text-earth-900/70">
                <li>1. Select a centre, crop and service</li>
                <li>2. Choose the least crowded available slot</li>
                <li>3. Get your token and QR code instantly</li>
                <li>4. Check in when you arrive at the centre</li>
              </ol>
            </div>
            <div className="card">
              <QrCode className="h-8 w-8 text-field-700" />
              <h3 className="mt-3 font-display text-xl font-semibold">Kiosk Walk-in</h3>
              <ol className="mt-3 space-y-2 text-sm text-earth-900/70">
                <li>1. Walk up to the Smart Kiosk at the centre</li>
                <li>2. Enter your Farmer ID or scan your QR</li>
                <li>3. Select your service</li>
                <li>4. Get a printed token instantly</li>
              </ol>
            </div>
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm font-medium text-field-800">
            <CheckCircle2 className="h-4 w-4" /> Both token types are merged into one live,
            capacity-aware queue - fair for everyone, regardless of how they arrived.
          </p>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <span className="label-eyebrow">Benefits</span>
        <h2 className="mt-1 text-2xl font-semibold text-earth-900">Built for busy harvest days</h2>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <Benefit icon={Clock} title="Real ETA" text="Wait times update live as counters open, close and clear." />
          <Benefit icon={Users} title="Fair Ordering" text="Combines your booked slot, arrival time and service needs." />
          <Benefit icon={MonitorPlay} title="Digital Display" text="Track now-serving tokens on the centre's screen or your phone." />
        </div>
      </section>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-lg bg-field-50 py-2">
      <div className="text-lg font-bold text-field-900">{value}</div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-earth-900/40">{label}</div>
    </div>
  );
}

function Benefit({ icon: Icon, title, text }) {
  return (
    <div className="card">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-wheat-100 text-wheat-700">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3 font-semibold text-earth-900">{title}</h3>
      <p className="mt-1 text-sm text-earth-900/60">{text}</p>
    </div>
  );
}
