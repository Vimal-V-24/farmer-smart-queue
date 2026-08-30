import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Sprout, Menu, X, Bell, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const dashboardPath =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'STAFF' ? '/staff' : '/dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-field-100 bg-earth-50/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-field-800 text-wheat-300">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-semibold text-field-900">Smart Queue</span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          <Link to="/" className="text-sm font-medium text-earth-900/70 hover:text-field-800">
            Home
          </Link>
          <Link to="/kiosk" className="text-sm font-medium text-earth-900/70 hover:text-field-800">
            Kiosk Mode
          </Link>
          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="flex items-center gap-1.5 text-sm font-medium text-earth-900/70 hover:text-field-800"
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="flex items-center gap-1.5 text-sm font-medium text-earth-900/70 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
              <span className="rounded-full bg-field-100 px-3 py-1.5 text-xs font-semibold text-field-800">
                {user.fullName?.split(' ')[0]}
              </span>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-earth-900/70 hover:text-field-800">
                Login
              </Link>
              <Link to="/register" className="btn-primary !px-4 !py-2 text-sm">
                Register
              </Link>
            </>
          )}
        </div>

        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-field-100 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/" onClick={() => setOpen(false)} className="text-sm font-medium">
              Home
            </Link>
            <Link to="/kiosk" onClick={() => setOpen(false)} className="text-sm font-medium">
              Kiosk Mode
            </Link>
            {user ? (
              <>
                <Link to={dashboardPath} onClick={() => setOpen(false)} className="text-sm font-medium">
                  Dashboard
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setOpen(false);
                    navigate('/');
                  }}
                  className="text-left text-sm font-medium text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="text-sm font-medium">
                  Login
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="text-sm font-medium">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
