import { Navigate, useLocation } from 'react-router-dom';
import { BrandMark } from '../components/shared/BrandMark';
import { useAuth } from '../hooks/useAuth';

function BootScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-navy">
      <BrandMark light />
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <BootScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

export function GuestRoute({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <BootScreen />;
  if (user) return <Navigate to="/" replace />;
  return children;
}
