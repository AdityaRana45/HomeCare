import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import StatIcon from '../components/StatIcon';

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Invalid or missing reset token. Please request a new reset link.');
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/reset-password', {
        email: email.trim(),
        token,
        password,
        password_confirmation: passwordConfirmation,
      });
      setMessage(res.data.message);
      setPassword('');
      setPasswordConfirmation('');
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setError(firstError || err.response?.data?.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="clay-card" style={{ maxWidth: '450px', margin: '30px auto' }}>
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
        <h2 style={{ fontSize: '24px', fontWeight: '800' }}>Reset Password</h2>
        <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
          Choose a strong new password for your HomeMaintenance account.
        </p>
      </div>

      {message && (
        <div className="clay-mint" style={{ padding: '14px', borderRadius: '12px', marginBottom: '16px' }}>
          <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '10px' }}>✓ {message}</p>
          <Link to="/login" className="clay-btn clay-btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>
            Go to Login →
          </Link>
        </div>
      )}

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

      {!message && (
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
              Email Address
            </label>
            <input
              type="email"
              className="clay-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
              New Password
            </label>
            <div className="password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                className="clay-input"
                placeholder="Min 6 chars, 1 Capital, 1 Number, 1 Symbol"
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

          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
              Confirm New Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              className="clay-input"
              placeholder="Re-enter new password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="clay-btn clay-btn-primary"
            style={{ width: '100%' }}
          >
            {loading ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      )}
    </div>
  );
}

export default ResetPassword;
