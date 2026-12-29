import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatIcon from '../components/StatIcon';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { saveAuth } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/login', {
        email,
        password,
      });
      const { user, token } = response.data;
      saveAuth(user, token);
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="clay-card" style={{ maxWidth: '430px', margin: '30px auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '22px' }}>
        <span
          className="clay-mint"
          style={{
            display: 'inline-flex',
            width: '52px',
            height: '52px',
            borderRadius: '16px',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '12px',
          }}
        >
          <StatIcon type="lock" />
        </span>
        <h2 style={{ fontSize: '24px', fontWeight: '800' }}>Welcome Back</h2>
        <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
          Login to your HomeMaintenance account
        </p>
      </div>

      {error && (
        <p
          className="clay-red"
          style={{
            padding: '10px 14px',
            borderRadius: '12px',
            fontSize: '14px',
            marginBottom: '16px',
          }}
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
            Email
          </label>
          <input
            type="email"
            className="clay-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label style={{ fontWeight: '600', fontSize: '14px' }}>
              Password
            </label>
            <Link to="/forgot-password" style={{ fontSize: '13px', fontWeight: '600', color: '#059669' }}>
              Forgot password?
            </Link>
          </div>
          <div className="password-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              className="clay-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="password-toggle"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="clay-btn clay-btn-primary"
          style={{ width: '100%' }}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p style={{ marginTop: '18px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
        Don&apos;t have an account?{' '}
        <Link to="/signup" style={{ color: '#059669', fontWeight: '700' }}>
          Create Account
        </Link>
      </p>
    </div>
  );
}

export default Login;
