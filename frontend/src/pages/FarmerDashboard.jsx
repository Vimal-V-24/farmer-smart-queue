import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Calendar,
  Wallet,
  Bell,
  Plus,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { queueApi, bookingApi, procurementApi, notificationApi } from '../api/endpoints';
import TokenTicket from '../components/TokenTicket';
import StatCard from '../components/StatCard';
import ProcurementTimeline from '../components/ProcurementTimeline';
import Loader, { EmptyState, ErrorState } from '../components/Loader';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [activeTokens, setActiveTokens] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [procurements, setProcurements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [tokensRes, bookingsRes, procRes, notifRes] = await Promise.all([
        queueApi.myActive(),
        bookingApi.my(),
        procurementApi.my(),
        notificationApi.my(),
      ]);
      setActiveTokens(tokensRes.data.tokens);
      setBookings(bookingsRes.data.bookings);
      setProcurements(procRes.data.procurements);
      setNotifications(notifRes.data.notifications.slice(0, 6));
    } catch (err) {
      setError('Could not load your dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Real-time refresh whenever this farmer's queue centre updates.
  useEffect(() => {
    if (!socket || !user) return;
    socket.emit('joinFarmer', user._id);
    activeTokens.forEach((t) => socket.emit('joinCentre', t.procurementCentre?._id));

    const onQueueUpdated = () => loadAll();
    const onNotification = (n) => setNotifications((prev) => [n, ...prev].slice(0, 6));

    socket.on('queueUpdated', onQueueUpdated);
    socket.on('notificationReceived', onNotification);
    socket.on('procurementUpdated', onQueueUpdated);
    socket.on('paymentUpdated', onQueueUpdated);

    return () => {
      socket.off('queueUpdated', onQueueUpdated);
      socket.off('notificationReceived', onNotification);
      socket.off('procurementUpdated', onQueueUpdated);
      socket.off('paymentUpdated', onQueueUpdated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, user, activeTokens.length]);

  const upcomingBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  const latestProcurement = procurements[0];

  if (loading) return <Loader full label="Loading your dashboard..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="label-eyebrow">Farmer Dashboard</span>
          <h1 className="mt-1 text-2xl font-semibold text-earth-900">
            Welcome, {user.fullName.split(' ')[0]}
          </h1>
        </div>
        <Link to="/book" className="btn-primary">
          <Plus className="h-5 w-5" /> Book New Token
        </Link>
      </div>

      {error && <ErrorState message={error} onRetry={loadAll} />}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard icon={Ticket} label="Active Tokens" value={activeTokens.length} />
        <StatCard icon={Calendar} label="Upcoming Bookings" value={upcomingBookings.length} accent="wheat" />
        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={procurements.filter((p) => p.stage === 'PROCUREMENT_COMPLETED' || p.stage === 'PAYMENT_COMPLETED').length}
        />
        <StatCard icon={Bell} label="Notifications" value={notifications.filter((n) => !n.isRead).length} accent="red" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Active tokens */}
        <div className="lg:col-span-2 space-y-6">
          <section>
            <h2 className="mb-3 text-lg font-semibold text-earth-900">Your Live Queue Status</h2>
            {activeTokens.length === 0 ? (
              <EmptyState
                icon={Ticket}
                title="No active token"
                message="Book a slot online or generate a token at the centre kiosk to get started."
                action={
                  <Link to="/book" className="btn-primary mt-2">
                    <Plus className="h-4 w-4" /> Book a Token
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {activeTokens.map((t) => (
                  <Link key={t._id} to={`/token/${t._id}`}>
                    <TokenTicket token={t} centreName={t.procurementCentre?.name} />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold text-earth-900">Upcoming Bookings</h2>
            {upcomingBookings.length === 0 ? (
              <EmptyState icon={Calendar} title="No upcoming bookings" message="Confirmed bookings will appear here until you check in." />
            ) : (
              <div className="card divide-y divide-field-100 p-0">
                {upcomingBookings.map((b) => (
                  <div key={b._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-semibold text-earth-900">{b.procurementCentre?.name}</p>
                      <p className="text-sm text-earth-900/60">
                        {b.crop?.name} · {b.slot?.startTime}–{b.slot?.endTime} · {b.bookingId}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleCheckIn(b, loadAll)} className="btn-primary !px-4 !py-2 text-sm">
                        Check In
                      </button>
                      <button
                        onClick={() => handleCancel(b, loadAll)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        aria-label="Cancel booking"
                      >
                        <XCircle className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {latestProcurement && (
            <section>
              <h2 className="mb-3 text-lg font-semibold text-earth-900">Latest Procurement</h2>
              <ProcurementTimeline currentStage={latestProcurement.stage} />
            </section>
          )}
        </div>

        {/* Notifications sidebar */}
        <div className="space-y-6">
          <section className="card">
            <div className="mb-3 flex items-center gap-2">
              <Bell className="h-4 w-4 text-field-700" />
              <h2 className="text-base font-semibold text-earth-900">Notifications</h2>
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-earth-900/50">You're all caught up.</p>
            ) : (
              <ul className="space-y-3">
                {notifications.map((n) => (
                  <li key={n._id} className="border-b border-field-50 pb-3 last:border-0 last:pb-0">
                    <p className="text-sm font-semibold text-earth-900">{n.title}</p>
                    <p className="text-xs text-earth-900/60">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="mb-3 flex items-center gap-2">
              <Wallet className="h-4 w-4 text-field-700" />
              <h2 className="text-base font-semibold text-earth-900">Payment Status</h2>
            </div>
            {procurements.length === 0 ? (
              <p className="text-sm text-earth-900/50">No procurement records yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {procurements.slice(0, 4).map((p) => (
                  <li key={p._id} className="flex items-center justify-between">
                    <span className="text-earth-900/70">{p.crop?.name}</span>
                    <span className="font-semibold text-field-800">{p.stage.replaceAll('_', ' ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

async function handleCheckIn(booking, reload) {
  try {
    await bookingApi.checkIn(booking._id);
    reload();
  } catch (err) {
    alert(err.response?.data?.message || 'Check-in failed');
  }
}

async function handleCancel(booking, reload) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await bookingApi.cancel(booking._id);
    reload();
  } catch (err) {
    alert(err.response?.data?.message || 'Cancellation failed');
  }
}
