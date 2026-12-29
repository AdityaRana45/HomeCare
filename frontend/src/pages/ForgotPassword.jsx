import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatIcon from '../components/StatIcon';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/forgot-password', {
        email: email.trim(),
      });
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="clay-card" style={{ maxWidth: '440px', margin: '30px auto' }}>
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
        <h2 style={{ fontSize: '24px', fontWeight: '800' }}>Forgot Password</h2>
        <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
          Enter your registered email and we will send you a password reset link.
        </p>
      </div>

      {message && (
        <p
          className="clay-mint"
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: '600',
            marginBottom: '16px',
          }}
        >
          ✓ {message}
        </p>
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

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '18px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
            Email Address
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

        <button
          type="submit"
          disabled={loading}
          className="clay-btn clay-btn-primary"
          style={{ width: '100%' }}
        >
          {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
        </button>
      </form>

      <p style={{ marginTop: '18px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
        Remembered your password?{' '}
        <Link to="/login" style={{ color: '#059669', fontWeight: '700' }}>
          Back to Login
        </Link>
      </p>
    </div>
  );
}

export default ForgotPassword;
