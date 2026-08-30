import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Sprout, Users, Clock, Gauge } from 'lucide-react';
import { queueApi } from '../api/endpoints';
import { useSocket } from '../context/SocketContext';

export default function DigitalDisplay() {
  const { centreId } = useParams();
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [now, setNow] = useState(new Date());
  const [announcement, setAnnouncement] = useState('');

  const load = useCallback(() => {
    queueApi
      .centreQueue(centreId)
      .then(({ data }) => setData(data))
      .catch(() => {});
  }, [centreId]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.emit('joinDisplay', centreId);
    const onUpdate = () => load();
    const onCalled = (payload) => {
      setAnnouncement(payload.announcement);
      if ('speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(payload.announcement);
        utter.lang = 'en-IN';
        window.speechSynthesis.speak(utter);
      }
      setTimeout(() => setAnnouncement(''), 8000);
      load();
    };
    socket.on('queueUpdated', onUpdate);
    socket.on('counterUpdated', onUpdate);
    socket.on('tokenCalled', onCalled);
    return () => {
      socket.off('queueUpdated', onUpdate);
      socket.off('counterUpdated', onUpdate);
      socket.off('tokenCalled', onCalled);
    };
  }, [socket, centreId, load]);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-field-950 text-white">
        <p>Loading display...</p>
      </div>
    );
  }

  const { centre, nowServing, queue, avgWaitMinutes, activeCounters, occupancy, centreCapacity } = data;
  const nextTokens = queue.filter((t) => ['WAITING', 'CHECKED_IN'].includes(t.status)).slice(0, 6);

  return (
    <div className="min-h-screen bg-field-950 px-8 py-6 text-white">
      <header className="flex items-center justify-between border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <Sprout className="h-8 w-8 text-wheat-300" />
          <div>
            <p className="font-display text-2xl font-semibold uppercase tracking-wide">{centre?.name}</p>
            <p className="text-sm text-white/50">Digital Queue Display</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-token text-3xl font-bold">{now.toLocaleTimeString()}</p>
          <p className="text-sm text-white/50">{now.toLocaleDateString()}</p>
        </div>
      </header>

      {announcement && (
        <div className="mt-4 animate-pulse rounded-xl bg-wheat-400 px-6 py-4 text-center font-display text-2xl font-bold text-earth-900">
          {announcement}
        </div>
      )}

      <div className="mt-6 grid grid-cols-4 gap-4">
        <MetricTile icon={Clock} label="Avg Waiting Time" value={`${avgWaitMinutes} min`} />
        <MetricTile icon={Gauge} label="Centre Occupancy" value={`${occupancy}/${centreCapacity}`} />
        <MetricTile icon={Users} label="Active Counters" value={activeCounters} />
        <MetricTile icon={Users} label="Queue Load" value={queue.length} />
      </div>

      <section className="mt-8">
        <p className="label-eyebrow !text-wheat-300">Now Serving</p>
        <div className="mt-3 grid grid-cols-3 gap-4">
          {nowServing.length === 0 ? (
            <p className="col-span-3 rounded-xl bg-white/5 px-6 py-10 text-center text-white/40">
              No counters currently serving
            </p>
          ) : (
            nowServing.map((t) => (
              <div key={t._id} className="rounded-2xl bg-white/10 px-6 py-6 text-center">
                <p className="text-sm text-white/50">{t.counter?.label}</p>
                <p className="mt-2 font-token text-5xl font-bold text-wheat-300">{t.tokenNumber}</p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="mt-8">
        <p className="label-eyebrow !text-wheat-300">Next Tokens</p>
        <div className="mt-3 grid grid-cols-6 gap-3">
          {nextTokens.length === 0 ? (
            <p className="col-span-6 rounded-xl bg-white/5 px-6 py-8 text-center text-white/40">Queue is empty</p>
          ) : (
            nextTokens.map((t) => (
              <div key={t._id} className="rounded-xl bg-white/5 px-4 py-5 text-center">
                <p className="font-token text-2xl font-bold">{t.tokenNumber}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function MetricTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-white/5 px-5 py-4">
      <div className="flex items-center gap-2 text-white/50">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}
