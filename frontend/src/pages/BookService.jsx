import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiCheck, FiChevronDown, FiChevronUp, FiClock, FiCreditCard, FiLock, FiMapPin, FiStar, FiX } from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import useAutoRefresh from '../hooks/useAutoRefresh';
import ServiceIcon from '../components/ServiceIcon';
import LocationMapPicker from '../components/LocationMapPicker';

const TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
];

const Req = () => <span className="req-star">*</span>;

function BookService() {
  const { serviceId } = useParams();
  const { user } = useAuth();

  const [service, setService] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [form, setForm] = useState({
    scheduled_date: new Date().toISOString().split('T')[0],
    scheduled_time: TIME_SLOTS[0],
    contact_phone: user?.phone || '',
    address: user?.address || '',
    landmark: '',
    city: user?.city || '',
    state: '',
    pincode: user?.pincode || '',
    latitude: '',
    longitude: '',
    notes: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    let active = true;
    const loadBookingPage = async () => {
      try {
        const [srvRes, workersRes] = await Promise.all([
          api.get('/services'),
          api.get(`/services/${serviceId}/workers`),
        ]);

        if (!active) return;

        const found = (srvRes.data.services || []).find(
          (item) => String(item.id) === String(serviceId)
        );
        if (!found) {
          setError('Service not found or currently unavailable.');
        } else {
          setService(found);
        }

        const workerList = workersRes.data.workers || [];
        setWorkers(workerList);
        if (workerList.length > 0) {
          setSelectedWorkerId(String(workerList[0].id));
        }
      } catch {
        if (active) {
          setError('Could not load booking details right now.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadBookingPage();
    return () => {
      active = false;
    };
  }, [serviceId]);

  // Refresh live service prices and verified workers list every 8s
  useAutoRefresh(async () => {
    const [srvRes, workersRes] = await Promise.all([
      api.get('/services'),
      api.get(`/services/${serviceId}/workers`),
    ]);
    const found = (srvRes.data?.services || []).find(
      (item) => String(item.id) === String(serviceId)
    );
    if (found) setService(found);

    const workerList = workersRes.data?.workers || [];
    setWorkers(workerList);
    setSelectedWorkerId((prev) =>
      prev && workerList.some((w) => String(w.id) === prev)
        ? prev
        : workerList[0]
        ? String(workerList[0].id)
        : ''
    );
  }, 8000, Boolean(serviceId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!selectedWorkerId) {
      setSubmitError('Please select a verified worker.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/customer/bookings/checkout', {
        service_id: service.id,
        worker_id: Number(selectedWorkerId),
        scheduled_date: form.scheduled_date,
        scheduled_time: form.scheduled_time,
        contact_phone: form.contact_phone.trim(),
        address: form.address.trim(),
        landmark: form.landmark.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
        notes: form.notes.trim(),
      });

      if (res.data.checkout_url) {
        window.location.href = res.data.checkout_url;
        return;
      }
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setSubmitError(firstError || err.response?.data?.message || 'Could not start payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <div className="clay-card" style={{ textAlign: 'center', color: '#64748b' }}>
        Loading booking page...
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="clay-card" style={{ textAlign: 'center' }}>
        <p className="clay-red" style={{ padding: '12px', borderRadius: '12px', marginBottom: '16px', fontWeight: '600' }}>
          {error || 'Service not found.'}
        </p>
        <Link to="/services" className="clay-btn clay-btn-secondary">
          ← Back to Services
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '860px', margin: '0 auto' }}>
      {/* Header Service Summary */}
      <div className="clay-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              className={service.color_class || 'clay-blue'}
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '26px',
              }}
            >
              <ServiceIcon category={service.category} size={24} />
            </div>
            <div>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#059669', textTransform: 'uppercase' }}>
                {service.category}
              </span>
              <h1 style={{ fontSize: '24px', fontWeight: '800' }}>{service.title}</h1>
              <p style={{ fontSize: '14px', color: '#475569', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <FiClock size={14} aria-hidden="true" /> About {service.duration}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <FiMapPin size={14} aria-hidden="true" /> {service.location}
                </span>
              </p>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '12px', color: '#64748b' }}>Total Price</p>
            <strong style={{ fontSize: '26px', color: '#0f172a' }}>₹{service.price}</strong>
          </div>
        </div>
      </div>

      {/* Full Booking Form */}
      <div className="clay-card">
        <form onSubmit={handleSubmit}>
          {/* Step 1: Pick Verified Worker */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '700', fontSize: '15px' }}>
              1. Choose a Verified {service.category} Worker <Req />
            </label>

            {workers.length === 0 ? (
              <div className="clay-amber" style={{ padding: '14px', borderRadius: '14px', fontSize: '14px', fontWeight: '600' }}>
                No active verified workers available for {service.category} right now.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {workers.map((w) => {
                  const isPicked = selectedWorkerId === String(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWorkerId(String(w.id))}
                      style={{
                        textAlign: 'left',
                        padding: '12px 14px',
                        borderRadius: '14px',
                        border: isPicked ? '2px solid #059669' : '1px solid #cbd5e1',
                        background: isPicked ? '#ecfdf5' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      {w.profile_photo_url ? (
                        <img
                          src={w.profile_photo_url}
                          alt={w.name}
                          style={{ width: '50px', height: '50px', borderRadius: '12px', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          className="clay-blue"
                          style={{
                            width: '50px',
                            height: '50px',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                          }}
                        >
                          {w.name?.[0]?.toUpperCase() || 'W'}
                        </div>
                      )}

                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontWeight: '700', fontSize: '15px', color: '#0f172a' }}>
                          <span>{w.name}</span>
                          <span style={{ fontSize: '12px', color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            <FiCheck size={12} aria-hidden="true" /> Verified
                          </span>
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: '700',
                              color: '#b45309',
                              background: '#fef3c7',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <FiStar size={11} aria-hidden="true" />
                            {w.avg_rating ? `${w.avg_rating} (${w.reviews_count})` : 'New'}
                          </span>
                        </div>
                        <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span>{w.experience_years} yrs exp</span>
                          <span>•</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            <FiMapPin size={12} aria-hidden="true" /> {w.service_location || w.city}
                          </span>
                        </div>
                        {w.bio && (
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                            {w.bio}
                          </div>
                        )}
                        {w.recent_reviews && w.recent_reviews.length > 0 && (
                          <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            {w.recent_reviews.map((rev) => (
                              <div key={rev.id} style={{ fontSize: '12px', color: '#334155', background: '#f8fafc', padding: '4px 8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#b45309' }}>
                                  <FiStar size={11} aria-hidden="true" /> {rev.rating}/5
                                </strong>
                                <span>{rev.review ? `“${rev.review}”` : 'Rated service'}</span>
                                <span style={{ color: '#64748b' }}>— {rev.customer_name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <strong style={{ color: '#059669', fontSize: '13px' }}>
                        {isPicked ? '✓ Selected' : 'Select'}
                      </strong>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2: Schedule */}
          <p style={{ fontWeight: '700', fontSize: '15px', marginBottom: '10px' }}>
            2. Pick Date &amp; Time Slot <Req />
          </p>
          <div className="form-grid-2" style={{ marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                Date <Req />
              </label>
              <input
                type="date"
                min={today}
                className="clay-input"
                value={form.scheduled_date}
                onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                Time Slot <Req />
              </label>
              <select
                className="clay-input"
                value={form.scheduled_time}
                onChange={(e) => setForm({ ...form, scheduled_time: e.target.value })}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 3: Visit Address & Contact */}
          <p style={{ fontWeight: '700', fontSize: '15px', marginBottom: '10px' }}>
            3. Visit Address &amp; Contact <Req />
          </p>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '12px 14px',
              marginBottom: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FiMapPin size={16} color="#059669" aria-hidden="true" />
                <div>
                  <span style={{ fontWeight: '700', fontSize: '13.5px', color: '#1e293b' }}>
                    Pin Location on Map{' '}
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#64748b',
                      background: '#e2e8f0',
                      padding: '2px 7px',
                      borderRadius: '999px',
                      marginLeft: '4px',
                    }}
                  >
                    Optional
                  </span>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
                    {form.latitude !== '' && form.longitude !== ''
                      ? `Map pin attached (${Number(form.latitude).toFixed(4)}, ${Number(form.longitude).toFixed(4)})`
                      : 'Optional: drop a pin to auto-fill address or help your worker navigate.'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {form.latitude !== '' && form.longitude !== '' && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, latitude: '', longitude: '' }))}
                    className="clay-btn clay-btn-secondary"
                    style={{
                      padding: '6px 10px',
                      fontSize: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <FiX size={13} aria-hidden="true" />
                    Clear Pin
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  className="clay-btn clay-btn-secondary"
                  style={{
                    padding: '6px 12px',
                    fontSize: '12.5px',
                    fontWeight: '700',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  {showMap ? (
                    <>
                      Hide Map <FiChevronUp size={14} aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      {form.latitude !== '' && form.longitude !== '' ? 'Edit Pin' : 'Open Map'}{' '}
                      <FiChevronDown size={14} aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {showMap && (
              <div style={{ marginTop: '12px' }}>
                <LocationMapPicker
                  latitude={form.latitude}
                  longitude={form.longitude}
                  defaultCity={form.city || user?.city || ''}
                  height="240px"
                  onLocationSelect={(loc) => {
                    setForm((prev) => ({
                      ...prev,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                      address: loc.address || prev.address,
                      city: loc.city || prev.city,
                      state: loc.state || prev.state,
                      pincode: loc.pincode || prev.pincode,
                    }));
                  }}
                />
              </div>
            )}
          </div>

          <div className="form-grid-2" style={{ marginBottom: '12px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                Contact Phone <Req />
              </label>
              <input
                type="tel"
                maxLength={15}
                className="clay-input"
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                placeholder="10-digit mobile number"
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                Landmark (Optional)
              </label>
              <input
                type="text"
                className="clay-input"
                value={form.landmark}
                onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                placeholder="e.g., Near Rose Garden"
              />
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
              House / Flat No. &amp; Street Address <Req />
            </label>
            <input
              type="text"
              className="clay-input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="e.g., House 21, Sector 17-C"
              required
            />
          </div>

          <div className="form-grid-2" style={{ marginBottom: '12px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                City <Req />
              </label>
              <input
                type="text"
                className="clay-input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="e.g., Chandigarh"
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                State <Req />
              </label>
              <input
                type="text"
                className="clay-input"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="e.g., Punjab"
                required
              />
            </div>
          </div>

          <div className="form-grid-2" style={{ marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                Pincode <Req />
              </label>
              <input
                type="text"
                maxLength={10}
                className="clay-input"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="e.g., 160017"
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '13px' }}>
                Problem Details (Optional)
              </label>
              <input
                type="text"
                className="clay-input"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any short note for the worker..."
              />
            </div>
          </div>

          <div
            style={{
              background: '#f8fafc',
              borderRadius: '14px',
              padding: '12px 16px',
              fontSize: '13px',
              color: '#475569',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <FiLock size={15} aria-hidden="true" />
            <span>
              <strong>HomeMaintenance Escrow Protection (₹{service.price}):</strong> Your payment is held safely by HomeMaintenance. It is <strong>100% auto-refunded</strong> if the worker declines. If you cancel before acceptance, <strong>90% is refunded</strong> (10% platform charge deducted).
            </span>
          </div>

          {submitError && (
            <p className="clay-red" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', marginBottom: '14px' }}>
              {submitError}
            </p>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Link to="/services" className="clay-btn clay-btn-secondary">
              ← Back to Services
            </Link>
            <button
              type="submit"
              disabled={submitting || workers.length === 0}
              className="clay-btn clay-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <FiCreditCard size={16} aria-hidden="true" />
              {submitting ? 'Redirecting to Stripe...' : `Pay ₹${service.price} & Confirm Booking`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BookService;
