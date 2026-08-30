import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Ticket,
  Smartphone,
  QrCode,
  Clock,
  Gauge,
  Wheat,
  Wallet,
  Plus,
  MonitorPlay,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { adminApi, centreApi } from '../api/endpoints';
import StatCard from '../components/StatCard';
import Loader, { ErrorState } from '../components/Loader';
import { Link } from 'react-router-dom';

const TABS = ['Overview', 'Centres', 'Crops & Services', 'Users'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('Overview');
  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState([]);
  const [centres, setCentres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [d, a, c] = await Promise.all([
        adminApi.dashboard(),
        adminApi.analytics({ days: 7 }),
        centreApi.list(),
      ]);
      setDashboard(d.data.stats);
      setAnalytics(a.data.analytics);
      setCentres(c.data.centres);
    } catch (err) {
      setError('Could not load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader full label="Loading admin dashboard..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <span className="label-eyebrow">Administrator</span>
        <h1 className="mt-1 text-2xl font-semibold text-earth-900">Control Centre</h1>
      </div>

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-field-100">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === t ? 'border-field-800 text-field-800' : 'border-transparent text-earth-900/50 hover:text-earth-900'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {tab === 'Overview' && dashboard && <OverviewTab stats={dashboard} analytics={analytics} />}
      {tab === 'Centres' && <CentresTab centres={centres} reload={load} />}
      {tab === 'Crops & Services' && <CatalogTab />}
      {tab === 'Users' && <UsersTab centres={centres} />}
    </div>
  );
}

function OverviewTab({ stats, analytics }) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard icon={Users} label="Total Farmers" value={stats.totalFarmers} />
        <StatCard icon={Ticket} label="Tokens Today" value={stats.tokensToday} accent="wheat" />
        <StatCard icon={Smartphone} label="Online Tokens" value={stats.onlineTokens} />
        <StatCard icon={QrCode} label="Kiosk Tokens" value={stats.kioskTokens} accent="wheat" />
        <StatCard icon={Users} label="Waiting Now" value={stats.waitingFarmers} />
        <StatCard icon={Ticket} label="Completed" value={stats.completedFarmers} />
        <StatCard icon={Clock} label="Avg Wait" value={stats.avgWaitMinutes} suffix="min" accent="wheat" />
        <StatCard icon={Gauge} label="Occupancy" value={stats.centreOccupancy} suffix="%" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card">
          <h3 className="mb-4 text-base font-semibold text-earth-900">Token Volume (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={analytics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4ebde" />
              <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="online" stroke="#1f4a3d" name="Online" strokeWidth={2} />
              <Line type="monotone" dataKey="kiosk" stroke="#d6922a" name="Kiosk" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 className="mb-4 text-base font-semibold text-earth-900">Completed vs Average Wait</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={analytics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4ebde" />
              <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="completed" fill="#5f8449" name="Completed" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function CentresTab({ centres, reload }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', district: '', state: '', centreCapacity: 100 });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await centreApi.create(form);
      setShowForm(false);
      setForm({ name: '', code: '', district: '', state: '', centreCapacity: 100 });
      reload();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not create centre');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Centre
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input required placeholder="Centre name" className="input-field" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <input required placeholder="Code (e.g. PCD)" className="input-field" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
          <input required placeholder="District" className="input-field" value={form.district} onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))} />
          <input required placeholder="State" className="input-field" value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} />
          <input
            type="number"
            placeholder="Centre capacity"
            className="input-field"
            value={form.centreCapacity}
            onChange={(e) => setForm((f) => ({ ...f, centreCapacity: Number(e.target.value) }))}
          />
          <button disabled={saving} className="btn-primary sm:col-span-2">
            {saving ? 'Saving...' : 'Create Centre'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {centres.map((c) => (
          <div key={c._id} className="card">
            <h3 className="font-display text-lg font-semibold">{c.name}</h3>
            <p className="text-sm text-earth-900/50">
              {c.code} · {c.district}, {c.state}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-field-50 py-2">
                <p className="font-bold text-field-900">{c.activeCounters}</p>
                <p className="text-earth-900/40">Counters</p>
              </div>
              <div className="rounded-lg bg-field-50 py-2">
                <p className="font-bold text-field-900">{c.waitingCount}</p>
                <p className="text-earth-900/40">Waiting</p>
              </div>
              <div className="rounded-lg bg-field-50 py-2">
                <p className="font-bold text-field-900">{c.occupancyPct}%</p>
                <p className="text-earth-900/40">Occupancy</p>
              </div>
            </div>
            <Link
              to={`/display/${c._id}`}
              target="_blank"
              className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-field-700 hover:underline"
            >
              <MonitorPlay className="h-3.5 w-3.5" /> Open Digital Display
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function CatalogTab() {
  const [crops, setCrops] = useState([]);
  const [services, setServices] = useState([]);
  const [cropForm, setCropForm] = useState({ name: '', unit: 'Quintal', baseRatePerUnit: '' });
  const [serviceForm, setServiceForm] = useState({ name: '', avgDurationMinutes: '' });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [c, s] = await Promise.all([adminApi.crops(), adminApi.services()]);
    setCrops(c.data.crops);
    setServices(s.data.services);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addCrop = async (e) => {
    e.preventDefault();
    await adminApi.createCrop({ ...cropForm, baseRatePerUnit: Number(cropForm.baseRatePerUnit) });
    setCropForm({ name: '', unit: 'Quintal', baseRatePerUnit: '' });
    load();
  };

  const addService = async (e) => {
    e.preventDefault();
    await adminApi.createService({ ...serviceForm, avgDurationMinutes: Number(serviceForm.avgDurationMinutes) });
    setServiceForm({ name: '', avgDurationMinutes: '' });
    load();
  };

  if (loading) return <Loader label="Loading catalog..." />;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="card">
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <Wheat className="h-4 w-4 text-field-700" /> Crop Types
        </h3>
        <ul className="mb-4 space-y-2 text-sm">
          {crops.map((c) => (
            <li key={c._id} className="flex justify-between border-b border-field-50 pb-2">
              <span>{c.name} ({c.unit})</span>
              <span className="font-semibold text-field-800">₹{c.baseRatePerUnit}</span>
            </li>
          ))}
        </ul>
        <form onSubmit={addCrop} className="grid grid-cols-3 gap-2">
          <input required placeholder="Name" className="input-field !py-2 text-sm" value={cropForm.name} onChange={(e) => setCropForm((f) => ({ ...f, name: e.target.value }))} />
          <input required placeholder="Unit" className="input-field !py-2 text-sm" value={cropForm.unit} onChange={(e) => setCropForm((f) => ({ ...f, unit: e.target.value }))} />
          <input required type="number" placeholder="Rate" className="input-field !py-2 text-sm" value={cropForm.baseRatePerUnit} onChange={(e) => setCropForm((f) => ({ ...f, baseRatePerUnit: e.target.value }))} />
          <button className="btn-primary col-span-3 !py-2 text-sm">Add Crop</button>
        </form>
      </div>

      <div className="card">
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <Wallet className="h-4 w-4 text-field-700" /> Services & Durations
        </h3>
        <ul className="mb-4 space-y-2 text-sm">
          {services.map((s) => (
            <li key={s._id} className="flex justify-between border-b border-field-50 pb-2">
              <span>{s.name}</span>
              <span className="font-semibold text-field-800">{s.avgDurationMinutes} min</span>
            </li>
          ))}
        </ul>
        <form onSubmit={addService} className="grid grid-cols-3 gap-2">
          <input required placeholder="Name" className="input-field !py-2 text-sm col-span-2" value={serviceForm.name} onChange={(e) => setServiceForm((f) => ({ ...f, name: e.target.value }))} />
          <input required type="number" placeholder="Minutes" className="input-field !py-2 text-sm" value={serviceForm.avgDurationMinutes} onChange={(e) => setServiceForm((f) => ({ ...f, avgDurationMinutes: e.target.value }))} />
          <button className="btn-primary col-span-3 !py-2 text-sm">Add Service</button>
        </form>
      </div>
    </div>
  );
}

function UsersTab({ centres }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ fullName: '', mobile: '', password: '', role: 'STAFF', assignedCentre: '' });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await adminApi.users();
    setUsers(data.users);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createUser(form);
      setForm({ fullName: '', mobile: '', password: '', role: 'STAFF', assignedCentre: '' });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not create user');
    }
  };

  const toggleStatus = async (u) => {
    await adminApi.updateUserStatus(u._id, { isActive: !u.isActive });
    load();
  };

  if (loading) return <Loader label="Loading users..." />;

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 sm:grid-cols-5">
        <input required placeholder="Full name" className="input-field" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
        <input required placeholder="Mobile" className="input-field" value={form.mobile} onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))} />
        <input required type="password" placeholder="Password" className="input-field" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
        <select className="input-field" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
          <option value="STAFF">Staff</option>
          <option value="ADMIN">Admin</option>
        </select>
        <select className="input-field" value={form.assignedCentre} onChange={(e) => setForm((f) => ({ ...f, assignedCentre: e.target.value }))}>
          <option value="">No centre</option>
          {centres.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
        <button className="btn-primary sm:col-span-5">Create Staff / Admin User</button>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-field-50 text-xs font-semibold uppercase text-field-700">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Mobile</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-field-50">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3">{u.fullName}</td>
                <td className="px-4 py-3">{u.mobile}</td>
                <td className="px-4 py-3">{u.role}</td>
                <td className="px-4 py-3">{u.isActive ? 'Active' : 'Inactive'}</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleStatus(u)} className="text-xs font-semibold text-field-700 hover:underline">
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
