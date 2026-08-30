import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sprout, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LANGUAGES = ['English', 'Tamil', 'Hindi', 'Telugu', 'Kannada'];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    village: '',
    district: '',
    state: '',
    preferredLanguage: 'English',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Full name is required';
    if (!/^\d{10}$/.test(form.mobile)) errs.mobile = 'Enter a valid 10-digit mobile number';
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (!form.village.trim()) errs.village = 'Village is required';
    if (!form.district.trim()) errs.district = 'District is required';
    if (!form.state.trim()) errs.state = 'State is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-lg flex-col justify-center px-4 py-12">
      <div className="mb-6 flex items-center gap-2 text-field-700">
        <Sprout className="h-6 w-6" />
        <span className="label-eyebrow">Farmer Registration</span>
      </div>
      <h1 className="text-3xl font-semibold text-earth-900">Create your account</h1>
      <p className="mt-1 text-sm text-earth-900/60">
        Register once to book tokens online and track your queue status from anywhere.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
        <Field label="Full Name" error={errors.fullName}>
          <input className="input-field" value={form.fullName} onChange={update('fullName')} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Mobile Number" error={errors.mobile}>
            <input
              className="input-field"
              value={form.mobile}
              onChange={update('mobile')}
              placeholder="10-digit number"
              maxLength={10}
            />
          </Field>
          <Field label="Email (optional)">
            <input className="input-field" type="email" value={form.email} onChange={update('email')} />
          </Field>
        </div>

        <Field label="Password" error={errors.password}>
          <input
            className="input-field"
            type="password"
            value={form.password}
            onChange={update('password')}
            placeholder="At least 6 characters"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Village" error={errors.village}>
            <input className="input-field" value={form.village} onChange={update('village')} />
          </Field>
          <Field label="District" error={errors.district}>
            <input className="input-field" value={form.district} onChange={update('district')} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="State" error={errors.state}>
            <input className="input-field" value={form.state} onChange={update('state')} />
          </Field>
          <Field label="Preferred Language">
            <select className="input-field" value={form.preferredLanguage} onChange={update('preferredLanguage')}>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {submitError && (
          <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{submitError}</p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          <UserPlus className="h-5 w-5" /> {loading ? 'Creating account...' : 'Register'}
        </button>

        <p className="text-center text-sm text-earth-900/60">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-field-700 hover:underline">
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-earth-900/80">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}
