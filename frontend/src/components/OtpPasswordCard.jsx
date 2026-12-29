import { useState } from 'react';
import { FiLock } from 'react-icons/fi';
import api from '../api/axios';

function OtpPasswordCard({
  title = 'Change Password (Email OTP)',
  email,
  sendEndpoint,
  updateEndpoint,
  cardClass = 'panel-card',
}) {
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    otp: '',
    password: '',
    password_confirmation: '',
  });

  const handleSendOtp = async () => {
    setSendingOtp(true);
    setMsg('');
    setError('');
    try {
      const res = await api.post(sendEndpoint);
      setOtpSent(true);
      setMsg(res.data?.message || 'OTP sent to your email.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not send OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setMsg('');
    setError('');
    try {
      const res = await api.post(updateEndpoint, {
        otp: form.otp.trim(),
        password: form.password,
        password_confirmation: form.password_confirmation,
      });
      setMsg(res.data?.message || 'Password updated successfully!');
      setForm({ otp: '', password: '', password_confirmation: '' });
      setOtpSent(false);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setError(firstError || err.response?.data?.message || err.message || 'Could not update password.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className={cardClass}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '14px',
        }}
      >
        <div>
          <h2
            style={{
              fontSize: '20px',
              fontWeight: '700',
              marginBottom: '4px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <FiLock size={18} aria-hidden="true" /> {title}
          </h2>
          <p style={{ fontSize: '13px', color: '#64748b' }}>
            Verification OTP will be emailed to <strong>{email}</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSendOtp}
          disabled={sendingOtp}
          className="clay-btn clay-btn-secondary"
        >
          {sendingOtp ? 'Sending OTP...' : otpSent ? 'Resend 6-Digit OTP' : 'Send 6-Digit OTP'}
        </button>
      </div>

      {msg && (
        <p
          className="clay-mint"
          style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '14px' }}
        >
          ✓ {msg}
        </p>
      )}
      {error && (
        <p
          className="clay-red"
          style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', marginBottom: '14px' }}
        >
          {error}
        </p>
      )}

      {otpSent ? (
        <form onSubmit={handleUpdatePassword}>
          <div style={{ marginBottom: '12px', maxWidth: '280px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
              6-Digit Email OTP <span className="req-star">*</span>
            </label>
            <input
              type="text"
              maxLength={6}
              className="clay-input"
              placeholder="Enter 6-digit OTP"
              value={form.otp}
              onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/\D/g, '') })}
              required
            />
          </div>

          <div className="form-grid-2" style={{ marginBottom: '10px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                New Password <span className="req-star">*</span>
              </label>
              <div className="password-wrap">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="clay-input"
                  placeholder="e.g., Home@123"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="password-toggle"
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                Confirm New Password <span className="req-star">*</span>
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                className="clay-input"
                placeholder="Re-enter new password"
                value={form.password_confirmation}
                onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="pw-rules" style={{ marginBottom: '16px' }}>
            <span className={`pw-rule ${form.password.length >= 6 ? 'ok' : ''}`}>
              {form.password.length >= 6 ? '✓' : '○'} 6+ characters
            </span>
            <span className={`pw-rule ${/[A-Z]/.test(form.password) ? 'ok' : ''}`}>
              {/[A-Z]/.test(form.password) ? '✓' : '○'} 1 Capital letter
            </span>
            <span className={`pw-rule ${/\d/.test(form.password) ? 'ok' : ''}`}>
              {/\d/.test(form.password) ? '✓' : '○'} 1 Number
            </span>
            <span className={`pw-rule ${/[^A-Za-z0-9]/.test(form.password) ? 'ok' : ''}`}>
              {/[^A-Za-z0-9]/.test(form.password) ? '✓' : '○'} 1 Special char
            </span>
          </div>

          <button type="submit" disabled={updating} className="clay-btn clay-mint">
            {updating ? 'Verifying & Updating...' : 'Verify OTP & Update Password'}
          </button>
        </form>
      ) : (
        <p style={{ fontSize: '13px', color: '#64748b' }}>
          Click <strong>Send 6-Digit OTP</strong> to receive a verification code by email before changing your password.
        </p>
      )}
    </div>
  );
}

export default OtpPasswordCard;
