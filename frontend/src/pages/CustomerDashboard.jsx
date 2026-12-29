import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiCheck, FiClipboard, FiFileText, FiPhone, FiRefreshCw, FiStar, FiUser } from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import useAutoRefresh from '../hooks/useAutoRefresh';
import { downloadBookingPdf } from '../utils/bookingPdf';
import ServiceIcon from '../components/ServiceIcon';
import OtpPasswordCard from '../components/OtpPasswordCard';

const STATUS_BADGE = {
  pending_worker: { text: 'Paid in Escrow — Waiting for Worker', cls: 'clay-amber' },
  in_progress: { text: 'Currently Running (Paid in Escrow)', cls: 'clay-teal' },
  worker_completed: { text: 'Worker Marked Done — Confirm Now', cls: 'clay-amber' },
  completed: { text: 'Completed & Paid', cls: 'clay-mint' },
  rejected: { text: 'Declined by Worker — Refunded', cls: 'clay-red' },
  cancelled: { text: 'Cancelled — Refunded', cls: 'clay-red' },
  refunded: { text: 'Refunded by Admin', cls: 'clay-red' },
};

function CustomerDashboard() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = user?.role === 'customer' && searchParams.get('tab') === 'profile' ? 'profile' : 'bookings';

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Customer Profile & Password form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    pincode: user?.pincode || '',
    address: user?.address || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  // Work completion + optional rating modal & 2-step cancel confirmation modal
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelStep, setCancelStep] = useState(1);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/customer/bookings');
      setBookings(res.data.bookings || []);
    } catch {
      setError('Could not load your bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadBookings = async () => {
      try {
        const res = await api.get('/customer/bookings');
        if (active) {
          setBookings(res.data.bookings || []);
        }
      } catch {
        if (active) {
          setError('Could not load your bookings.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadBookings();
    return () => {
      active = false;
    };
  }, []);

  // Automatically sync live booking updates every 4s & on tab focus (e.g., when Worker clicks Mark Done)
  useAutoRefresh(async () => {
    const res = await api.get('/customer/bookings');
    if (res.data?.bookings) {
      setBookings(res.data.bookings);
    }
  }, 4000);

  // Sync active booking count badge in Navbar until both Worker & Customer complete (or refund/cancel)
  useEffect(() => {
    if (user?.role === 'customer') {
      const activeCount = bookings.filter(
        (b) => !['completed', 'rejected', 'cancelled', 'refunded'].includes(b.status)
      ).length;
      window.dispatchEvent(new CustomEvent('homecare:customer-pending-count', { detail: activeCount }));
    }
  }, [bookings, user?.role]);

  const replaceBooking = (updated) => {
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const handleConfirmComplete = async (e) => {
    e.preventDefault();
    if (!confirmTarget) return;
    const targetId = confirmTarget.id;
    const prevBookings = bookings;

    setBusyId(targetId);
    setError('');
    setMsg('');
    // Optimistic UI: mark job completed right away and restore if API fails
    setBookings((prev) =>
      prev.map((b) => (b.id === targetId ? { ...b, status: 'completed', rating } : b))
    );
    setConfirmTarget(null);

    try {
      const res = await api.post(`/customer/bookings/${targetId}/confirm-complete`, {
        rating,
        review: review.trim() || null,
      });
      replaceBooking(res.data.booking);
      setMsg(res.data.message);
      setRating(5);
      setReview('');
    } catch (err) {
      setBookings(prevBookings);
      setError(err.response?.data?.message || err.message || 'Could not confirm completion.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    const targetId = cancelTarget.id;
    const prevBookings = bookings;

    setBusyId(targetId);
    setError('');
    setMsg('');
    // Optimistic UI: reflect cancellation immediately and restore if API fails
    setBookings((prev) =>
      prev.map((b) => (b.id === targetId ? { ...b, status: 'cancelled' } : b))
    );
    setCancelTarget(null);
    setCancelStep(1);

    try {
      const res = await api.post(`/customer/bookings/${targetId}/cancel`);
      replaceBooking(res.data.booking);
      setMsg(res.data.message);
    } catch (err) {
      setBookings(prevBookings);
      setError(err.response?.data?.message || err.message || 'Could not cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    setProfileError('');
    try {
      const res = await api.put('/customer/profile', {
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        city: profileForm.city.trim(),
        pincode: profileForm.pincode.trim(),
        address: profileForm.address.trim(),
      });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
      setProfileMsg(res.data?.message || 'Your profile has been updated!');
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setProfileError(firstError || err.response?.data?.message || err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const actionNeededCount = bookings.filter((b) => b.status === 'worker_completed').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Welcome Card */}
      <div className="clay-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '26px', marginBottom: '6px' }}>
              Welcome, {user?.name}
            </h1>
            <p style={{ color: '#475569', fontSize: '14px' }}>
              {activeTab === 'profile' ? 'My Profile' : 'My Bookings'} • Email: {user?.email} • Phone: {user?.phone}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            {user?.role === 'customer' && (
              <>
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className={`clay-btn ${activeTab === 'bookings' ? 'clay-btn-primary' : 'clay-btn-secondary'}`}
                  style={{ padding: '9px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <FiClipboard size={14} aria-hidden="true" /> My Bookings
                </button>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'profile' })}
                  className={`clay-btn ${activeTab === 'profile' ? 'clay-btn-primary' : 'clay-btn-secondary'}`}
                  style={{ padding: '9px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <FiUser size={14} aria-hidden="true" /> My Profile
                </button>
              </>
            )}

            <Link to="/services" className="clay-btn clay-btn-primary">
              + Book a Service
            </Link>
          </div>
        </div>
      </div>

      {activeTab === 'profile' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Edit Customer Profile */}
          <div className="panel-card">
            <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '4px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <FiUser size={18} aria-hidden="true" /> My Profile Details
            </h2>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              Update your name, contact phone, and saved home address for faster service bookings.
            </p>

            {profileMsg && (
              <p className="clay-mint" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '14px' }}>
                ✓ {profileMsg}
              </p>
            )}
            {profileError && (
              <p className="clay-red" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', marginBottom: '14px' }}>
                {profileError}
              </p>
            )}

            <form onSubmit={handleSaveProfile}>
              <div className="form-grid-2" style={{ marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Full Name <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="clay-input"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Email Address (Read-only)
                  </label>
                  <input
                    type="email"
                    className="clay-input"
                    value={user?.email || ''}
                    disabled
                    style={{ background: '#f1f5f9', color: '#64748b' }}
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Mobile Number <span className="req-star">*</span>
                  </label>
                  <input
                    type="tel"
                    className="clay-input"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    City / Area <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="clay-input"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Home Address <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="clay-input"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Pincode <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="clay-input"
                    value={profileForm.pincode}
                    onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={savingProfile} className="clay-btn clay-btn-primary">
                {savingProfile ? 'Saving...' : 'Save My Profile'}
              </button>
            </form>
          </div>

          <OtpPasswordCard
            title="Change Password (Email OTP)"
            email={user?.email}
            sendEndpoint="/customer/profile/send-password-otp"
            updateEndpoint="/customer/profile/update-password"
            cardClass="panel-card"
          />
        </div>
      ) : (
        <>

      {/* Summary Stats */}
      <div className="cards-grid">
        <div className="panel-card">
          <p style={{ fontSize: '13px', color: '#64748b' }}>Total Bookings</p>
          <h2 style={{ fontSize: '26px', marginTop: '4px' }}>{bookings.length}</h2>
        </div>

        <div className="panel-card">
          <p style={{ fontSize: '13px', color: '#64748b' }}>Waiting Your Confirmation</p>
          <h2 style={{ fontSize: '26px', marginTop: '4px', color: '#059669' }}>{actionNeededCount}</h2>
        </div>

        <div className="panel-card">
          <p style={{ fontSize: '13px', color: '#64748b' }}>Completed Services</p>
          <h2 style={{ fontSize: '26px', marginTop: '4px', color: '#059669' }}>{completedCount}</h2>
        </div>
      </div>

      {msg && (
        <div className="clay-card clay-mint" style={{ fontWeight: '600', fontSize: '14px' }}>
          ✓ {msg}
        </div>
      )}

      {error && (
        <div className="clay-card clay-red" style={{ fontWeight: '600', fontSize: '14px' }}>
          {error}
        </div>
      )}

      {actionNeededCount > 0 && (
        <div
          role="alert"
          style={{
            background: '#fffbeb',
            border: '2px solid #f59e0b',
            borderRadius: '16px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: '700',
            color: '#92400e',
          }}
        >
          ⚡ Worker marked {actionNeededCount} job{actionNeededCount > 1 ? 's' : ''} as Done! Scroll below and click{' '}
          <strong>Confirm Work Done &amp; Pay Worker</strong> to release payment.
        </div>
      )}

      {/* My Bookings List */}
      <div className="panel-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700' }}>My Bookings</h2>
          <button
            type="button"
            onClick={fetchBookings}
            className="clay-btn clay-btn-secondary"
            style={{ padding: '6px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <FiRefreshCw size={14} aria-hidden="true" /> Refresh
          </button>
        </div>

        {loading ? (
          <p style={{ color: '#64748b' }}>Loading your bookings...</p>
        ) : bookings.length === 0 ? (
          <div style={{ padding: '16px 0', color: '#64748b' }}>
            No bookings yet.{' '}
            <Link to="/services" style={{ color: '#059669', fontWeight: '700' }}>
              Browse services
            </Link>{' '}
            to book a verified worker!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {bookings.map((b) => {
              const badge = STATUS_BADGE[b.status] || { text: b.status, cls: 'clay-blue' };

              return (
                <div
                  key={b.id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <strong style={{ fontSize: '17px', display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                        <ServiceIcon category={b.service?.category} size={17} /> {b.service?.title}
                      </strong>
                      <span className={`badge-pill ${badge.cls}`}>{badge.text}</span>
                    </div>

                    <div style={{ fontSize: '14px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <span>
                        <strong>Worker:</strong> {b.worker?.name}{' '}
                        {['in_progress', 'worker_completed', 'completed'].includes(b.status) && b.worker?.phone
                          ? `(${b.worker.phone})`
                          : ''}
                      </span>
                      <span>
                        <strong>Schedule:</strong> {b.scheduled_date} • {b.scheduled_time}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <strong>Address:</strong>{' '}
                        {[b.address, b.landmark, b.city, b.state].filter(Boolean).join(', ')}
                        {b.pincode ? ` - ${b.pincode}` : ''}
                        {b.contact_phone && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            • <FiPhone size={12} aria-hidden="true" /> {b.contact_phone}
                          </span>
                        )}
                      </span>
                      <span>
                        <strong>Payment:</strong> ₹{b.total_amount} (
                        {b.payment_status === 'refunded'
                          ? b.cancellation_fee > 0
                            ? `Refunded ₹${b.refund_amount} • 10% Platform Fee ₹${b.cancellation_fee}`
                            : `100% Refunded (₹${b.refund_amount || b.total_amount})`
                          : b.status === 'completed'
                          ? 'Released (80% Worker / 20% HomeMaintenance)'
                          : 'Held Safely in HomeMaintenance Escrow'}
                        )
                      </span>
                      {b.rating && (
                        <span style={{ color: '#b45309', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <FiStar size={13} aria-hidden="true" /> Your Rating: {b.rating}/5 {b.review ? `— "${b.review}"` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <Link
                      to={`/booking/${b.id}`}
                      className="clay-btn clay-btn-secondary"
                      style={{ padding: '8px 14px', fontSize: '13px' }}
                    >
                      View Receipt
                    </Link>

                    <button
                      type="button"
                      onClick={() => downloadBookingPdf(b, user)}
                      className="clay-btn clay-btn-secondary"
                      style={{ padding: '8px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      <FiFileText size={14} aria-hidden="true" /> PDF
                    </button>

                    {b.status === 'worker_completed' && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => {
                          setConfirmTarget(b);
                          setRating(5);
                          setReview('');
                        }}
                        className="clay-btn clay-mint"
                        style={{ padding: '8px 16px', fontSize: '14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <FiCheck size={15} aria-hidden="true" /> Mark Work Completed
                      </button>
                    )}

                    {b.status === 'pending_worker' && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => {
                          setCancelTarget(b);
                          setCancelStep(1);
                        }}
                        className="clay-btn clay-red"
                        style={{ padding: '8px 14px', fontSize: '13px' }}
                      >
                        Cancel &amp; Refund (90%)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
        </>
      )}

      {/* Confirm Work Done & Rating Modal */}
      {confirmTarget && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '460px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>
              Confirm Work Completed
            </h2>
            <p style={{ fontSize: '14px', color: '#475569', marginBottom: '14px' }}>
              Confirming completion for <strong>{confirmTarget.service?.title}</strong> will release ₹{confirmTarget.worker_earning} (80%) to <strong>{confirmTarget.worker?.name}</strong>.
            </p>

            <form onSubmit={handleConfirmComplete}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  Rate Worker (Optional)
                </label>
                <select
                  className="clay-input"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  <option value={5}>⭐⭐⭐⭐⭐ (5 - Excellent)</option>
                  <option value={4}>⭐⭐⭐⭐ (4 - Good)</option>
                  <option value={3}>⭐⭐⭐ (3 - Okay)</option>
                  <option value={2}>⭐⭐ (2 - Poor)</option>
                  <option value={1}>⭐ (1 - Very Bad)</option>
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  Review Comment (Optional)
                </label>
                <textarea
                  rows="2"
                  className="clay-input"
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Share how the service went..."
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setConfirmTarget(null)}
                  className="clay-btn clay-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === confirmTarget.id}
                  className="clay-btn clay-mint"
                >
                  {busyId === confirmTarget.id ? 'Confirming...' : '✓ Confirm & Release Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel & 10% Platform Fee 2-Step Refund Confirmation Modal */}
      {cancelTarget && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '450px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px', color: '#b91c1c' }}>
              {cancelStep === 1 ? 'Cancel Booking & Refund' : 'Are You Sure? (10% Deduction)'}
            </h2>

            {cancelStep === 1 ? (
              <>
                <p style={{ fontSize: '14px', color: '#475569', marginBottom: '14px' }}>
                  Cancelling <strong>{cancelTarget.service?.title}</strong> deducts a <strong>10% platform charge</strong> and refunds <strong>90%</strong>.
                </p>
                <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '12px', fontSize: '14px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Total Paid</span>
                    <strong>₹{Number(cancelTarget.total_amount).toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626' }}>
                    <span>Platform Cancellation Fee (10%)</span>
                    <strong>-₹{(Number(cancelTarget.total_amount) * 0.10).toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #e2e8f0', paddingTop: '6px', color: '#059669' }}>
                    <strong>Refund Amount (90%)</strong>
                    <strong>₹{(Number(cancelTarget.total_amount) - Number(cancelTarget.total_amount) * 0.10).toFixed(2)}</strong>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCancelTarget(null);
                      setCancelStep(1);
                    }}
                    className="clay-btn clay-btn-secondary"
                  >
                    Keep Booking
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelStep(2)}
                    className="clay-btn clay-red"
                  >
                    Continue to Refund →
                  </button>
                </div>
              </>
            ) : (
              <>
                <div
                  className="clay-red"
                  style={{ padding: '12px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '16px', border: '1px solid #ef4444' }}
                >
                  Are you sure you want to cancel? This will permanently cost a{' '}
                  <strong>10% deduction (-₹{(Number(cancelTarget.total_amount) * 0.10).toFixed(2)})</strong> and refund{' '}
                  <strong>₹{(Number(cancelTarget.total_amount) * 0.90).toFixed(2)}</strong>. This cannot be undone.
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setCancelStep(1)}
                    className="clay-btn clay-btn-secondary"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={busyId === cancelTarget.id}
                    onClick={handleCancel}
                    className="clay-btn clay-red"
                  >
                    {busyId === cancelTarget.id ? 'Refunding...' : 'Yes, Confirm 10% Deduction'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerDashboard;
