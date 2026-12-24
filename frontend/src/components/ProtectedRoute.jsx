import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ allowedRole, allowedRoles, children }) {
  const { user } = useAuth();

  // Not logged in? Send to Login page
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const allowed = allowedRoles || (allowedRole ? [allowedRole] : null);

  // Wrong role? Send to their own dashboard
  if (allowed && !allowed.includes(user.role)) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  return children;
}

export default ProtectedRoute;
