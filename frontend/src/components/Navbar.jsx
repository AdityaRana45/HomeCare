import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiClipboard, FiHome, FiMenu, FiPhone, FiUser, FiX } from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import useAutoRefresh from '../hooks/useAutoRefresh';
import WavingBuddy from './WavingBuddy';

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [workerPendingJobs, setWorkerPendingJobs] = useState(0);
  const [customerActiveBookings, setCustomerActiveBookings] = useState(0);

  const isWorker = user?.role === 'worker';
  const isCustomer = user?.role === 'customer';
  const onWorkerDashboard = location.pathname === '/worker/dashboard';
  const onCustomerDashboard = location.pathname === '/customer/dashboard';

  const fetchWorkerPendingCount = useCallback(async () => {
    if (!isWorker) return;
    try {
      const res = await api.get('/worker/bookings');
      const list = res.data?.bookings || [];
      setWorkerPendingJobs(list.filter((b) => b.status === 'pending_worker').length);
    } catch {
      // Ignore transient network errors
    }
  }, [isWorker]);

  const fetchCustomerActiveCount = useCallback(async () => {
    if (!isCustomer) return;
    try {
      const res = await api.get('/customer/bookings');
      const list = res.data?.bookings || [];
      setCustomerActiveBookings(
        list.filter((b) => !['completed', 'rejected', 'cancelled', 'refunded'].includes(b.status)).length
      );
    } catch {
      // Ignore transient network errors
    }
  }, [isCustomer]);

  useEffect(() => {
    if (!isWorker) return undefined;
    const initialTimer = !onWorkerDashboard ? setTimeout(fetchWorkerPendingCount, 0) : null;
    const onCountSync = (e) => {
      if (typeof e.detail === 'number') {
        setWorkerPendingJobs(e.detail);
      }
    };
    window.addEventListener('homecare:worker-pending-count', onCountSync);
    return () => {
      if (initialTimer) clearTimeout(initialTimer);
      window.removeEventListener('homecare:worker-pending-count', onCountSync);
    };
  }, [isWorker, onWorkerDashboard, fetchWorkerPendingCount]);

  useEffect(() => {
    if (!isCustomer) return undefined;
    const initialTimer = !onCustomerDashboard ? setTimeout(fetchCustomerActiveCount, 0) : null;
    const onCountSync = (e) => {
      if (typeof e.detail === 'number') {
        setCustomerActiveBookings(e.detail);
      }
    };
    window.addEventListener('homecare:customer-pending-count', onCountSync);
    return () => {
      if (initialTimer) clearTimeout(initialTimer);
      window.removeEventListener('homecare:customer-pending-count', onCountSync);
    };
  }, [isCustomer, onCustomerDashboard, fetchCustomerActiveCount]);

  // Only poll from Navbar when outside the dashboard (dashboards sync live on their own)
  useAutoRefresh(fetchWorkerPendingCount, 6000, isWorker && !onWorkerDashboard);
  useAutoRefresh(fetchCustomerActiveCount, 6000, isCustomer && !onCustomerDashboard);

  const pendingJobsBadgeCount = isWorker ? workerPendingJobs : 0;
  const customerActiveBadgeCount = isCustomer ? customerActiveBookings : 0;

  const closeMenu = () => setMenuOpen(false);

  const dashboardPath = user ? `/${user.role}/dashboard` : '/login';

  const handleLogout = async () => {
    await logout();
    closeMenu();
    navigate('/login');
  };

  return (
    <div className="nav-wrap">
      <header className="clay-card clay-frame-soft nav-header">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={closeMenu}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '20px',
            fontWeight: '800',
            color: '#ffffff',
          }}
        >
          <span
            className="clay-mint"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
            }}
          >
            <FiHome size={18} aria-hidden="true" />
          </span>
          <span>
            Home<span style={{ color: '#34d399' }}>Maintenance</span>
          </span>
        </Link>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
        </button>

        {/* Navigation Links */}
        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <Link to="/" onClick={closeMenu} className="nav-link-soft">
            Home
          </Link>
          <Link to="/services" onClick={closeMenu} className="nav-link-soft nav-services-link">
            <span>Services</span>
            <WavingBuddy />
          </Link>
          <Link to="/contact-us" onClick={closeMenu} className="nav-link-soft" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <FiPhone size={14} aria-hidden="true" /> Contact Us
          </Link>

          {user ? (
            <>
              {(user.role === 'customer' || user.role === 'admin') && (
                <Link
                  to={user.role === 'customer' ? '/customer/dashboard' : '/my-bookings'}
                  onClick={closeMenu}
                  className="nav-link-soft"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <FiClipboard size={14} aria-hidden="true" /> My Bookings
                  {isCustomer && customerActiveBadgeCount > 0 && (
                    <span
                      title={`${customerActiveBadgeCount} active booking${customerActiveBadgeCount > 1 ? 's' : ''} in progress`}
                      style={{
                        background: '#ef4444',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: '800',
                        lineHeight: 1,
                        padding: '3px 7px',
                        borderRadius: '999px',
                        boxShadow: '0 2px 8px rgba(239, 68, 68, 0.45)',
                      }}
                    >
                      {customerActiveBadgeCount}
                    </span>
                  )}
                </Link>
              )}
              <Link
                to={
                  user.role === 'customer'
                    ? '/customer/dashboard?tab=profile'
                    : isWorker && pendingJobsBadgeCount > 0
                    ? '/worker/dashboard?tab=jobs'
                    : dashboardPath
                }
                onClick={closeMenu}
                className="clay-btn clay-btn-frame-ghost"
                style={{ padding: '8px 16px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                {user.role === 'customer' ? (
                  <>
                    <FiUser size={14} aria-hidden="true" /> My Profile
                  </>
                ) : (
                  <>
                    <span>Dashboard ({user.name.split(' ')[0]})</span>
                    {isWorker && pendingJobsBadgeCount > 0 && (
                      <span
                        title={`${pendingJobsBadgeCount} new job request${pendingJobsBadgeCount > 1 ? 's' : ''} waiting acceptance`}
                        style={{
                          background: '#ef4444',
                          color: '#ffffff',
                          fontSize: '11px',
                          fontWeight: '800',
                          lineHeight: 1,
                          padding: '4px 8px',
                          borderRadius: '999px',
                          boxShadow: '0 2px 8px rgba(239, 68, 68, 0.5)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {pendingJobsBadgeCount} New Job{pendingJobsBadgeCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </>
                )}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="clay-btn clay-btn-primary"
                style={{ padding: '8px 18px' }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={closeMenu}
                className="clay-btn clay-btn-frame-ghost"
                style={{ padding: '8px 16px' }}
              >
                Login
              </Link>
              <Link
                to="/signup"
                onClick={closeMenu}
                className="clay-btn clay-btn-primary"
                style={{ padding: '8px 18px' }}
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </header>
    </div>
  );
}

export default Navbar;
