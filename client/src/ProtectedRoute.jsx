import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <p>Loading...</p>; // still asking /auth/me
  if (!user) return <Navigate to="/login" replace />;

  return children;
}

export default ProtectedRoute;