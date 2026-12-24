import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCheck, FiFileText, FiPhone, FiRefreshCw, FiStar } from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { downloadBookingPdf } from '../utils/bookingPdf';
import ServiceIcon from '../components/ServiceIcon';

const STATUS_BADGE = {
  pending_worker: { text: 'Paid in Escrow — Waiting for Worker', cls: 'clay-amber' },
  in_progress: { text: 'Currently Running (Paid in Escrow)', cls: 'clay-purple' },
  worker_completed: { text: 'Worker Marked Done — Confirm Now', cls: 'clay-amber' },
  completed: { text: 'Completed & Paid', cls: 'clay-mint' },
  rejected: { text: 'Declined by Worker — Refunded', cls: 'clay-red' },
  cancelled: { text: 'Cancelled — Refunded', cls: 'clay-red' },
  refunded: { text: 'Refunded by Admin', cls: 'clay-red' },
};

function CustomerDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Work completion + optional rating modal & cancel confirmation modal
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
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

  const replaceBooking = (updated) => {
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const handleConfirmComplete = async (e) => {
    e.preventDefault();
    if (!confirmTarget) return;
    setBusyId(confirmTarget.id);
    setError('');
    setMsg('');
    try {
      const res = await api.post(`/customer/bookings/${confirmTarget.id}/confirm-complete`, {
        rating,
        review: review.trim() || null,
      });
      replaceBooking(res.data.booking);
      setMsg(res.data.message);
      setConfirmTarget(null);
      setRating(5);
      setReview('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not confirm completion.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.id);
    setError('');
    setMsg('');
    try {
      const res = await api.post(`/customer/bookings/${cancelTarget.id}/cancel`);
      replaceBooking(res.data.booking);
      setMsg(res.data.message);
      setCancelTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel booking.');
    } finally {
      setBusyId(null);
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
              Customer Dashboard • Email: {user?.email} • Phone: {user?.phone}
            </p>
          </div>

          <Link to="/services" className="clay-btn clay-btn-primary">
            + Book a Service
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="cards-grid">
        <div className="panel-card">
          <p style={{ fontSize: '13px', color: '#64748b' }}>Total Bookings</p>
          <h2 style={{ fontSize: '26px', marginTop: '4px' }}>{bookings.length}</h2>
        </div>

        <div className="panel-card">
          <p style={{ fontSize: '13px', color: '#64748b' }}>Waiting Your Confirmation</p>
          <h2 style={{ fontSize: '26px', marginTop: '4px', color: '#4f46e5' }}>{actionNeededCount}</h2>
        </div>

        <div className="panel-card">
          <p style={{ fontSize: '13px', color: '#64748b' }}>Completed Jobs</p>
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
            <Link to="/services" style={{ color: '#4f46e5', fontWeight: '700' }}>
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
                          ? 'Released (80% Worker / 20% HomeCare)'
                          : 'Held Safely in HomeCare Escrow'}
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
                        onClick={() => setCancelTarget(b)}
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

      {/* Cancel & 10% Platform Fee Refund Confirmation Modal */}
      {cancelTarget && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '440px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px', color: '#b91c1c' }}>
              Cancel Booking &amp; Refund
            </h2>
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
                onClick={() => setCancelTarget(null)}
                className="clay-btn clay-btn-secondary"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={busyId === cancelTarget.id}
                onClick={handleCancel}
                className="clay-btn clay-red"
              >
                {busyId === cancelTarget.id ? 'Refunding...' : 'Yes, Cancel & Refund 90%'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerDashboard;
