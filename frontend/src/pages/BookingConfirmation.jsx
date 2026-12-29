import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { FiCheckCircle, FiClipboard, FiFileText } from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import useAutoRefresh from '../hooks/useAutoRefresh';
import { downloadBookingPdf } from '../utils/bookingPdf';
import ServiceIcon from '../components/ServiceIcon';
import LocationMapPicker from '../components/LocationMapPicker';

function BookingConfirmation() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    let active = true;

    const loadBookingConfirmation = async () => {
      try {
        if (sessionId) {
          const res = await api.post('/customer/bookings/confirm-stripe', {
            session_id: sessionId,
          });
          if (active) setBooking(res.data.booking);
        } else if (id) {
          const res = await api.get(`/customer/bookings/${id}`);
          if (active) setBooking(res.data.booking);
        } else if (active) {
          setError('No booking reference found.');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Could not load booking confirmation.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBookingConfirmation();
    return () => {
      active = false;
    };
  }, [id, sessionId]);

  // Keep receipt status live while job is active
  useAutoRefresh(
    async () => {
      if (!booking?.id) return;
      const res = await api.get(`/customer/bookings/${booking.id}`);
      if (res.data?.booking) setBooking(res.data.booking);
    },
    4000,
    Boolean(booking?.id && !['completed', 'rejected', 'cancelled', 'refunded'].includes(booking?.status))
  );

  if (loading) {
    return (
      <div className="clay-card" style={{ maxWidth: '680px', margin: '0 auto', textAlign: 'center', color: '#64748b' }}>
        Confirming your booking &amp; Stripe payment...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="clay-card" style={{ maxWidth: '680px', margin: '0 auto', textAlign: 'center' }}>
        <p className="clay-red" style={{ padding: '12px', borderRadius: '12px', marginBottom: '16px', fontWeight: '600' }}>
          {error || 'Booking not found.'}
        </p>
        <Link to="/services" className="clay-btn clay-btn-secondary">
          ← Back to Services
        </Link>
      </div>
    );
  }

  const fullAddress = [booking.address, booking.landmark, booking.city, booking.state]
    .filter(Boolean)
    .join(', ');

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Confirmation Banner */}
      <div className="clay-card clay-mint" style={{ textAlign: 'center', padding: '26px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <FiCheckCircle size={38} aria-hidden="true" />
        </div>
        <h1 style={{ fontSize: '26px', fontWeight: '800', marginBottom: '6px' }}>
          Booking Confirmed! (#{booking.id})
        </h1>
        <p style={{ fontSize: '15px', fontWeight: '600' }}>
          Payment of ₹{booking.total_amount} is safely held in HomeMaintenance Escrow.
        </p>
      </div>

      {/* Receipt Details Card */}
      <div className="clay-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '800' }}>Booking Receipt</h2>
          <span className="badge-pill clay-blue">
            {String(booking.status || '').replace(/_/g, ' ').toUpperCase()}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', fontSize: '14px', color: '#334155', marginBottom: '20px' }}>
          <div>
            <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Service</p>
            <strong style={{ fontSize: '16px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ServiceIcon category={booking.service?.category} size={16} /> {booking.service?.title}
            </strong>
            <div>{booking.service?.category} • {booking.service?.duration}</div>
          </div>

          <div>
            <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Assigned Worker</p>
            <strong style={{ fontSize: '16px' }}>{booking.worker?.name}</strong>
            <div>{booking.worker?.city}</div>
          </div>

          <div>
            <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Schedule</p>
            <strong>{booking.scheduled_date}</strong>
            <div>{booking.scheduled_time}</div>
          </div>

          <div>
            <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Amount Paid</p>
            <strong style={{ fontSize: '18px', color: '#059669' }}>₹{booking.total_amount}</strong>
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              Status: {String(booking.payment_status || '').toUpperCase()}
              {booking.payment_status === 'refunded' && (
                <span>
                  {' '}• Refunded ₹{booking.refund_amount || booking.total_amount}
                  {booking.cancellation_fee > 0 ? ` (10% Fee: ₹${booking.cancellation_fee})` : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '14px', fontSize: '14px', color: '#334155', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span><strong>Customer:</strong> {booking.customer?.name || user?.name}</span>
          <span><strong>Contact Phone:</strong> {booking.contact_phone || booking.customer?.phone || user?.phone}</span>
          <span>
            <strong>Visit Address:</strong> {fullAddress}
            {booking.pincode ? ` - ${booking.pincode}` : ''}
          </span>
          {booking.notes && <span><strong>Notes:</strong> {booking.notes}</span>}
          {booking.stripe_payment_intent_id && (
            <span style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
              Stripe Payment Ref: <code>{booking.stripe_payment_intent_id}</code>
            </span>
          )}
        </div>

        {booking.latitude != null && booking.longitude != null && (
          <div style={{ marginBottom: '20px' }}>
            <LocationMapPicker
              latitude={booking.latitude}
              longitude={booking.longitude}
              readOnly
              height="210px"
              popupText={booking.address || 'Service Location'}
            />
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <button
            type="button"
            onClick={() => downloadBookingPdf(booking, user)}
            className="clay-btn clay-btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <FiFileText size={16} aria-hidden="true" /> Download Booking PDF
          </button>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() =>
                user?.role === 'admin'
                  ? navigate('/admin/dashboard', { state: { tab: 'bookings' } })
                  : navigate('/customer/dashboard')
              }
              className="clay-btn clay-btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <FiClipboard size={15} aria-hidden="true" /> View My Bookings
            </button>
            <Link to="/services" className="clay-btn clay-btn-secondary">
              Browse More Services
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BookingConfirmation;
