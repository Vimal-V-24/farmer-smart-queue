import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sprout, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(identifier, password);
      if (user.role === 'ADMIN') navigate('/admin');
      else if (user.role === 'STAFF') navigate('/staff');
      else navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-6 flex items-center gap-2 text-field-700">
        <Sprout className="h-6 w-6" />
        <span className="label-eyebrow">Welcome Back</span>
      </div>
      <h1 className="text-3xl font-semibold text-earth-900">Login</h1>
      <p className="mt-1 text-sm text-earth-900/60">Farmers, staff and administrators can sign in here.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-earth-900/80">Farmer ID / Mobile Number</span>
          <input
            className="input-field"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="e.g. F100001 or 9876543210"
            required
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-earth-900/80">Password</span>
          <input
            className="input-field"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Link to="#" className="mt-1.5 inline-block text-xs font-medium text-field-700 hover:underline">
            Forgot password?
          </Link>
        </label>

        {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          <LogIn className="h-5 w-5" /> {loading ? 'Signing in...' : 'Login'}
        </button>

        <p className="text-center text-sm text-earth-900/60">
          New farmer?{' '}
          <Link to="/register" className="font-semibold text-field-700 hover:underline">
            Register here
          </Link>
        </p>
      </form>

      <div className="mt-8 rounded-xl border border-dashed border-field-200 bg-field-50/60 p-4 text-xs text-earth-900/60">
        <p className="mb-1 font-semibold text-field-800">Demo credentials (after seeding)</p>
        <p>Farmer: F100001 / Farmer@123</p>
        <p>Staff: 9000000010 / Staff@123</p>
        <p>Admin: 9000000001 / Admin@123</p>
      </div>
    </div>
  );
}
