import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Phone,
  Play,
  CheckCircle2,
  SkipForward,
  UserX,
  RotateCcw,
  Wheat,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { centreApi, queueApi, counterApi, procurementApi } from '../api/endpoints';
import Loader, { EmptyState, ErrorState } from '../components/Loader';

export default function StaffDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [centres, setCentres] = useState([]);
  const [centreId, setCentreId] = useState(user.assignedCentre || '');
  const [counters, setCounters] = useState([]);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyCounter, setBusyCounter] = useState('');

  useEffect(() => {
    centreApi.list().then(({ data }) => {
      setCentres(data.centres);
      if (!centreId && data.centres[0]) setCentreId(data.centres[0]._id);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    if (!centreId) return;
    setError('');
    try {
      const [centreRes, queueRes] = await Promise.all([centreApi.get(centreId), queueApi.centreQueue(centreId)]);
      setCounters(centreRes.data.counters);
      setQueue(queueRes.data.queue);
    } catch (err) {
      setError('Could not load the live queue.');
    } finally {
      setLoading(false);
    }
  }, [centreId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useEffect(() => {
    if (!socket || !centreId) return;
    socket.emit('joinCentre', centreId);
    const refresh = () => load();
    socket.on('queueUpdated', refresh);
    socket.on('counterUpdated', refresh);
    return () => {
      socket.off('queueUpdated', refresh);
      socket.off('counterUpdated', refresh);
    };
  }, [socket, centreId, load]);

  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const act = async (fn, counterId, ...args) => {
    setBusyCounter(counterId);
    try {
      const { data } = await fn(counterId, ...args);
      if (data?.token && data?.counter && fn === counterApi.callNext) {
        speak(`Token ${data.token.tokenNumber} please proceed to ${data.counter.label}.`);
      }
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setBusyCounter('');
    }
  };

  const waitingCount = queue.filter((t) => ['WAITING', 'CHECKED_IN'].includes(t.status)).length;

  if (loading) return <Loader full label="Loading counter queue..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="label-eyebrow">Staff Dashboard</span>
          <h1 className="mt-1 text-2xl font-semibold text-earth-900">Counter Operations</h1>
        </div>
        <select value={centreId} onChange={(e) => setCentreId(e.target.value)} className="input-field max-w-xs">
          {centres.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      <div className="mb-6 flex items-center gap-2 rounded-xl bg-field-50 px-4 py-3 text-sm font-semibold text-field-800">
        <Users className="h-4 w-4" /> {waitingCount} farmer(s) currently waiting in the unified queue
      </div>

      {/* Counters */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {counters.map((counter) => (
          <CounterCard
            key={counter._id}
            counter={counter}
            busy={busyCounter === counter._id}
            onCallNext={() => act(counterApi.callNext, counter._id)}
            onStart={() => act(counterApi.start, counter._id)}
            onComplete={() => act(counterApi.complete, counter._id)}
            onSkip={() => act(counterApi.skip, counter._id)}
            onAbsent={() => act(counterApi.absent, counter._id)}
            onProcurementUpdate={load}
          />
        ))}
      </div>

      {/* Full queue list */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold text-earth-900">Today's Full Queue</h2>
        {queue.length === 0 ? (
          <EmptyState icon={Users} title="Queue is empty" message="Waiting farmers will appear here as they check in or generate kiosk tokens." />
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="bg-field-50 text-xs font-semibold uppercase tracking-wide text-field-700">
                <tr>
                  <th className="px-4 py-3">Token</th>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">ETA</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-field-50">
                {queue.map((t) => (
                  <tr key={t._id}>
                    <td className="px-4 py-3 font-token font-bold">{t.tokenNumber}</td>
                    <td className="px-4 py-3">{t.farmer?.fullName}</td>
                    <td className="px-4 py-3">{t.sourceType}</td>
                    <td className="px-4 py-3">{t.service?.name}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-field-100 px-2 py-0.5 text-xs font-semibold text-field-700">
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">{t.estimatedWaitMinutes} min</td>
                    <td className="px-4 py-3">
                      {['ABSENT', 'SKIPPED'].includes(t.status) && (
                        <button
                          onClick={() => act(counterApi.recall, t._id)}
                          className="flex items-center gap-1 text-xs font-semibold text-field-700 hover:underline"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Recall
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function CounterCard({ counter, busy, onCallNext, onStart, onComplete, onSkip, onAbsent, onProcurementUpdate }) {
  const token = counter.currentToken;

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-earth-900">{counter.label}</h3>
        <span className="rounded-full bg-field-100 px-2.5 py-1 text-[11px] font-bold uppercase text-field-700">
          {counter.status}
        </span>
      </div>

      {token ? (
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="font-token text-2xl font-bold text-field-900">{token.tokenNumber}</p>
            <span className="rounded-full bg-wheat-100 px-2 py-0.5 text-xs font-semibold text-wheat-800">
              {token.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-earth-900/60">
            {token.farmer?.fullName} · {token.crop?.name} · {token.service?.name}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {token.status === 'CALLED' && (
              <ActionBtn onClick={onStart} icon={Play} label="Start Service" disabled={busy} />
            )}
            {token.status === 'SERVING' && (
              <ActionBtn onClick={onComplete} icon={CheckCircle2} label="Complete" disabled={busy} tone="primary" />
            )}
            <ActionBtn onClick={onSkip} icon={SkipForward} label="Skip" disabled={busy} tone="muted" />
            <ActionBtn onClick={onAbsent} icon={UserX} label="Mark Absent" disabled={busy} tone="danger" />
          </div>

          <ProcurementQuickEdit tokenId={token._id} onUpdate={onProcurementUpdate} />
        </div>
      ) : (
        <div className="mt-6 text-center">
          <p className="text-sm text-earth-900/50">No farmer currently at this counter</p>
          <button onClick={onCallNext} disabled={busy} className="btn-primary mt-3">
            <Phone className="h-4 w-4" /> Call Next
          </button>
        </div>
      )}
    </div>
  );
}

function ActionBtn({ onClick, icon: Icon, label, disabled, tone = 'default' }) {
  const tones = {
    default: 'bg-field-100 text-field-800 hover:bg-field-200',
    primary: 'bg-field-800 text-white hover:bg-field-700',
    muted: 'bg-earth-100 text-earth-900/70 hover:bg-earth-100/70',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${tones[tone]}`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

// Optional inline quick-update for crop verification (kept minimal on purpose;
// full procurement management could be its own dedicated page).
function ProcurementQuickEdit({ tokenId, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [weight, setWeight] = useState('');
  const [grade, setGrade] = useState('A');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await procurementApi.byToken(tokenId);
      await procurementApi.updateStatus(data.procurement._id, {
        stage: 'PROCUREMENT_COMPLETED',
        weight: Number(weight),
        qualityGrade: grade,
      });
      onUpdate();
      setOpen(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-field-700 hover:underline">
        <Wheat className="h-3.5 w-3.5" /> Record crop weight & approve
      </button>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-field-50 p-3">
      <input
        type="number"
        placeholder="Weight"
        value={weight}
        onChange={(e) => setWeight(e.target.value)}
        className="input-field !w-24 !py-2 text-sm"
      />
      <select value={grade} onChange={(e) => setGrade(e.target.value)} className="input-field !w-20 !py-2 text-sm">
        <option value="A">A</option>
        <option value="B">B</option>
        <option value="C">C</option>
      </select>
      <button onClick={save} disabled={saving} className="btn-primary !px-3 !py-2 text-xs">
        Save
      </button>
    </div>
  );
}
