import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiClipboard, FiHome, FiMenu, FiPhone, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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
            className="clay-purple"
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
            Home<span style={{ color: '#a5b4fc' }}>Care</span>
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
          <Link to="/services" onClick={closeMenu} className="nav-link-soft">
            Services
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
                </Link>
              )}
              <Link
                to={dashboardPath}
                onClick={closeMenu}
                className="clay-btn clay-btn-frame-ghost"
                style={{ padding: '8px 16px' }}
              >
                Dashboard ({user.name.split(' ')[0]})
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
