import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Register from './pages/Register';
import Login from './pages/Login';
import FarmerDashboard from './pages/FarmerDashboard';
import BookingPage from './pages/BookingPage';
import TokenConfirmation from './pages/TokenConfirmation';
import Kiosk from './pages/Kiosk';
import StaffDashboard from './pages/StaffDashboard';
import AdminDashboard from './pages/AdminDashboard';
import DigitalDisplay from './pages/DigitalDisplay';
import NotFound from './pages/NotFound';

export default function App() {
  const location = useLocation();
  // Kiosk and Digital Display are fullscreen kiosk/TV surfaces - no site chrome.
  const hideChrome = location.pathname.startsWith('/kiosk') || location.pathname.startsWith('/display');

  return (
    <div className="min-h-screen bg-earth-50 font-body">
      {!hideChrome && <Navbar />}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/kiosk" element={<Kiosk />} />
        <Route path="/display/:centreId" element={<DigitalDisplay />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={['FARMER']}>
              <FarmerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/book"
          element={
            <ProtectedRoute roles={['FARMER']}>
              <BookingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/token/:tokenId"
          element={
            <ProtectedRoute roles={['FARMER']}>
              <TokenConfirmation />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff"
          element={
            <ProtectedRoute roles={['STAFF', 'ADMIN']}>
              <StaffDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
