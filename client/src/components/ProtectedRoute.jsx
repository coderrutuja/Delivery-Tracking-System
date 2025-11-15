import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authStore';
import AdminLayout from './AdminLayout.jsx';

export default function ProtectedRoute() {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}
