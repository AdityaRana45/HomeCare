import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClipboard,
  FiCreditCard,
  FiDollarSign,
  FiExternalLink,
  FiHome,
  FiMapPin,
  FiRefreshCw,
  FiStar,
  FiUser,
} from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import useAutoRefresh from '../hooks/useAutoRefresh';
import ServiceIcon from '../components/ServiceIcon';
import OtpPasswordCard from '../components/OtpPasswordCard';
import LocationMapPicker from '../components/LocationMapPicker';

const Req = () => <span className="req-star">*</span>;

function WorkerDashboard() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const stripeReturnParam = searchParams.get('stripe_connect');
  const rawTab = stripeReturnParam ? 'earnings' : searchParams.get('tab');
  const activeTab = ['overview', 'profile', 'jobs', 'earnings'].includes(rawTab)
    ? rawTab
    : 'overview';
  const setActiveTab = (tab) => {
    setSearchParams({ tab }, { replace: true });
  };
  const [refreshing, setRefreshing] = useState(false);

  // Only photo, phone, address, and bio fields are editable
  const [formData, setFormData] = useState({
    phone: user?.phone || '',
    city: user?.city || '',
    pincode: user?.pincode || '',
    address: user?.address || '',
    bio: user?.bio || '',
  });
  const [newPhoto, setNewPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveError, setSaveError] = useState('');

  // Worker bookings, wallet balance & withdrawals
  const [bookings, setBookings] = useState([]);
  const [walletBalance, setWalletBalance] = useState(Number(user?.wallet_balance || 0));
  const [ratingSummary, setRatingSummary] = useState({ avg_rating: null, reviews_count: 0 });
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawForm, setWithdrawForm] = useState({
    amount: '',
    method: 'upi',
    upi_id: '',
    account_holder_name: user?.name || '',
    account_number: '',
    ifsc_code: '',
  });
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawMsg, setWithdrawMsg] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [stripeStatus, setStripeStatus] = useState({
    connected: Boolean(user?.stripe_onboarded),
    stripe_account_id: user?.stripe_account_id || null,
  });
  const [connectingStripe, setConnectingStripe] = useState(false);
  const [jobMsg, setJobMsg] = useState('');
  const [jobError, setJobError] = useState('');
  const [jobsLoading, setJobsLoading] = useState(true);
  const [busyJobId, setBusyJobId] = useState(null);
  const [mapPreviewJob, setMapPreviewJob] = useState(null);
  const [jobFilter, setJobFilter] = useState('active');

  const syncFormFromWorker = (w) => {
    if (!w) return;
    setFormData({
      phone: w.phone || '',
      city: w.city || '',
      pincode: w.pincode || '',
      address: w.address || '',
      bio: w.bio || '',
    });
  };

  // Fetch fast local worker data first; only check external Stripe API asynchronously when needed
  useEffect(() => {
    let active = true;

    const syncStripeAsync = async () => {
      try {
        const stripeRes = await api.get('/worker/stripe/status');
        if (!active || !stripeRes.data) return;
        setStripeStatus({
          connected: Boolean(stripeRes.data.connected),
          stripe_account_id: stripeRes.data.stripe_account_id || null,
        });
        if (stripeRes.data.user) {
          updateUser(stripeRes.data.user);
        }
        if (stripeReturnParam === 'return') {
          if (stripeRes.data.connected) {
            setWithdrawMsg('Stripe payout account connected! You can now withdraw via Stripe.');
            setWithdrawForm((prev) => ({ ...prev, method: 'stripe' }));
          } else {
            setWithdrawError('Stripe onboarding is not finished yet. Click Connect Stripe Account to continue.');
          }
          setSearchParams({ tab: 'earnings' }, { replace: true });
        } else if (stripeReturnParam === 'refresh') {
          setWithdrawError('Stripe setup link expired. Please click Connect Stripe Account again.');
          setSearchParams({ tab: 'earnings' }, { replace: true });
        }
      } catch {
        // Ignore transient Stripe status error
      }
    };

    const syncWorkerStatus = async () => {
      try {
        const [userRes, jobsRes, withdrawRes] = await Promise.all([
          api.get('/user'),
          api.get('/worker/bookings'),
          api.get('/worker/withdrawals'),
        ]);
        if (active && userRes.data) {
          updateUser(userRes.data);
          syncFormFromWorker(userRes.data);
          setStripeStatus({
            connected: Boolean(userRes.data.stripe_onboarded),
            stripe_account_id: userRes.data.stripe_account_id || null,
          });
        }
        if (active && jobsRes.data) {
          setBookings(jobsRes.data.bookings || []);
          setWalletBalance(Number(jobsRes.data.wallet_balance || 0));
          if (jobsRes.data.rating_summary) setRatingSummary(jobsRes.data.rating_summary);
        }
        if (active && withdrawRes.data) {
          setWithdrawals(withdrawRes.data.withdrawals || []);
        }

        const latestUser = userRes.data;
        if (
          active &&
          (stripeReturnParam || (latestUser?.stripe_account_id && !latestUser?.stripe_onboarded))
        ) {
          syncStripeAsync();
        }
      } catch {
        // Keep cached user if offline
      } finally {
        if (active) setJobsLoading(false);
      }
    };

    syncWorkerStatus();
    return () => {
      active = false;
    };
  }, [updateUser, stripeReturnParam, setSearchParams]);

  // Keep Navbar pending new-jobs badge in sync immediately on booking updates
  useEffect(() => {
    if (user?.role === 'worker') {
      const pendingCount = bookings.filter((b) => b.status === 'pending_worker').length;
      window.dispatchEvent(new CustomEvent('homecare:worker-pending-count', { detail: pendingCount }));
    }
  }, [bookings, user?.role]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const [userRes, jobsRes, withdrawRes] = await Promise.all([
        api.get('/user'),
        api.get('/worker/bookings'),
        api.get('/worker/withdrawals'),
      ]);
      if (userRes.data) {
        updateUser(userRes.data);
        syncFormFromWorker(userRes.data);
        setStripeStatus({
          connected: Boolean(userRes.data.stripe_onboarded),
          stripe_account_id: userRes.data.stripe_account_id || null,
        });
      }
      if (jobsRes.data) {
        setBookings(jobsRes.data.bookings || []);
        setWalletBalance(Number(jobsRes.data.wallet_balance || 0));
        if (jobsRes.data.rating_summary) setRatingSummary(jobsRes.data.rating_summary);
      }
      if (withdrawRes.data) {
        setWithdrawals(withdrawRes.data.withdrawals || []);
      }
      if (userRes.data?.stripe_account_id && !userRes.data?.stripe_onboarded) {
        const stripeRes = await api.get('/worker/stripe/status');
        if (stripeRes.data) {
          setStripeStatus({
            connected: Boolean(stripeRes.data.connected),
            stripe_account_id: stripeRes.data.stripe_account_id || null,
          });
          if (stripeRes.data.user) {
            updateUser(stripeRes.data.user);
          }
        }
      }
    } finally {
      setRefreshing(false);
    }
  };

  // Silently poll local worker jobs, wallet, withdrawals & approval status every 4s (never hits external Stripe API)
  useAutoRefresh(async () => {
    const [userRes, jobsRes, withdrawRes] = await Promise.all([
      api.get('/user'),
      api.get('/worker/bookings'),
      api.get('/worker/withdrawals'),
    ]);
    if (userRes.data) {
      updateUser(userRes.data);
      setStripeStatus({
        connected: Boolean(userRes.data.stripe_onboarded),
        stripe_account_id: userRes.data.stripe_account_id || null,
      });
    }
    if (jobsRes.data) {
      setBookings(jobsRes.data.bookings || []);
      setWalletBalance(Number(jobsRes.data.wallet_balance || 0));
      if (jobsRes.data.rating_summary) setRatingSummary(jobsRes.data.rating_summary);
    }
    if (withdrawRes.data) {
      setWithdrawals(withdrawRes.data.withdrawals || []);
    }
  }, 4000);

  const handleConnectStripe = async () => {
    setConnectingStripe(true);
    setWithdrawMsg('');
    setWithdrawError('');
    try {
      const res = await api.post('/worker/stripe/connect');
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        setWithdrawError('Could not generate Stripe onboarding link.');
        setConnectingStripe(false);
      }
    } catch (err) {
      setWithdrawError(err.response?.data?.message || 'Could not start Stripe Connect onboarding.');
      setConnectingStripe(false);
    }
  };

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    setWithdrawMsg('');
    setWithdrawError('');
    setWithdrawing(true);
    try {
      const res = await api.post('/worker/withdrawals', {
        amount: Number(withdrawForm.amount),
        method: withdrawForm.method,
        upi_id: withdrawForm.upi_id.trim(),
        account_holder_name: withdrawForm.account_holder_name.trim(),
        account_number: withdrawForm.account_number.trim(),
        ifsc_code: withdrawForm.ifsc_code.trim().toUpperCase(),
      });
      setWithdrawals((prev) => [res.data.withdrawal, ...prev]);
      setWalletBalance(Number(res.data.wallet_balance));
      setWithdrawForm((prev) => ({ ...prev, amount: '' }));
      setWithdrawMsg(res.data.message);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setWithdrawError(firstError || err.response?.data?.message || 'Withdrawal request failed.');
    } finally {
      setWithdrawing(false);
    }
  };

  const handleRespondJob = async (bookingId, action) => {
    const prevBookings = bookings;
    const optimisticStatus = action === 'accept' ? 'in_progress' : 'rejected';

    setBusyJobId(bookingId);
    setJobMsg('');
    setJobError('');
    // Optimistic UI: update status immediately and rollback on error
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: optimisticStatus } : b))
    );

    try {
      const res = await api.post(`/worker/bookings/${bookingId}/respond`, { action });
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.data.booking : b)));
      setJobMsg(res.data.message);
    } catch (err) {
      setBookings(prevBookings);
      setJobError(err.response?.data?.message || err.message || 'Could not update job.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleMarkDone = async (bookingId) => {
    const prevBookings = bookings;

    setBusyJobId(bookingId);
    setJobMsg('');
    setJobError('');
    // Optimistic UI: show worker_completed immediately and rollback on error
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'worker_completed' } : b))
    );

    try {
      const res = await api.post(`/worker/bookings/${bookingId}/mark-done`);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.data.booking : b)));
      setJobMsg(res.data.message);
    } catch (err) {
      setBookings(prevBookings);
      setJobError(err.response?.data?.message || err.message || 'Could not mark job done.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0] || null;
    setNewPhoto(file);
    if (file && file.type.startsWith('image/')) {
      setPhotoPreview(URL.createObjectURL(file));
    } else {
      setPhotoPreview('');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaveMsg('');
    setSaveError('');

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append('phone', formData.phone.trim());
      payload.append('city', formData.city.trim());
      payload.append('pincode', formData.pincode.trim());
      payload.append('address', formData.address.trim());
      payload.append('bio', formData.bio.trim());

      if (newPhoto) {
        payload.append('profile_photo', newPhoto);
      }

      const res = await api.post('/worker/profile', payload);
      updateUser(res.data.user);
      syncFormFromWorker(res.data.user);

      setNewPhoto(null);
      setPhotoPreview('');
      setSaveMsg(res.data.message);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setSaveError(firstError || err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const status = user?.status || 'pending';
  const profile = user?.worker_profile || user;

  // Exclude completed, rejected, cancelled, and refunded jobs from active job badge count
  const CLOSED_JOB_STATUSES = ['completed', 'rejected', 'cancelled', 'refunded'];
  const activeJobs = bookings.filter((b) => !CLOSED_JOB_STATUSES.includes(b.status));
  const pendingJobs = bookings.filter((b) => b.status === 'pending_worker');
  const closedJobs = bookings.filter((b) => CLOSED_JOB_STATUSES.includes(b.status));
  const visibleJobs =
    jobFilter === 'active' ? activeJobs : jobFilter === 'closed' ? closedJobs : bookings;

  const badgeClass =
    status === 'active'
      ? 'clay-mint'
      : status === 'rejected'
      ? 'clay-red'
      : 'clay-amber';

  const badgeText =
    status === 'active'
      ? '✓ Verified & Accepted by Admin'
      : status === 'rejected'
      ? '✕ Rejected by Admin'
      : '⏳ Pending Admin Approval';

  const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontWeight: '600',
    fontSize: '14px',
  };

  return (
    <div className="admin-layout">
      {/* Left Sidebar */}
      <aside className="clay-card admin-sidebar">
        <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
          Worker Menu
        </p>

        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`sidebar-btn ${activeTab === 'overview' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiHome size={16} aria-hidden="true" /> Overview
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('profile');
            setSaveMsg('');
            setSaveError('');
          }}
          className={`sidebar-btn ${activeTab === 'profile' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiUser size={16} aria-hidden="true" /> Edit Profile
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('jobs')}
          className={`sidebar-btn ${activeTab === 'jobs' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiClipboard size={16} aria-hidden="true" /> My Jobs
          </span>
          <span
            className="sidebar-count"
            style={
              activeJobs.length > 0
                ? { background: '#ef4444', color: '#ffffff', fontWeight: '800' }
                : undefined
            }
          >
            {activeJobs.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('earnings')}
          className={`sidebar-btn ${activeTab === 'earnings' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiDollarSign size={16} aria-hidden="true" /> Earnings
          </span>
        </button>
      </aside>

      {/* Main Content */}
      <div className="admin-main">
        {/* Header Card */}
        <div className="clay-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              {profile?.profile_photo_url ? (
                <img
                  src={profile.profile_photo_url}
                  alt={user?.name}
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '18px',
                    objectFit: 'cover',
                    border: '2px solid #ffffff',
                    boxShadow: '0 6px 14px rgba(15, 23, 42, 0.14)',
                  }}
                />
              ) : (
                <div
                  className="clay-blue"
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '26px',
                    fontWeight: '800',
                  }}
                >
                  {user?.name?.[0]?.toUpperCase() || 'W'}
                </div>
              )}

              <div>
                <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>
                  {user?.name}
                </h1>
                <p style={{ color: '#475569', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span>{user?.email} • {user?.phone} {user?.city ? `• ${user.city}` : ''}</span>
                  {ratingSummary.avg_rating && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#b45309', fontWeight: '700' }}>
                      • <FiStar size={13} aria-hidden="true" /> {ratingSummary.avg_rating} ({ratingSummary.reviews_count} reviews)
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span
                className={badgeClass}
                style={{ padding: '8px 16px', borderRadius: '999px', fontSize: '13px', fontWeight: '700' }}
              >
                {badgeText}
              </span>

              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="clay-btn clay-btn-secondary"
                style={{ padding: '8px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FiRefreshCw size={13} aria-hidden="true" />
                {refreshing ? 'Checking...' : 'Refresh Status'}
              </button>
            </div>
          </div>
        </div>

        {/* Status Banner */}
        {status === 'active' && (
          <div className="clay-card clay-mint" style={{ fontSize: '15px', fontWeight: '600' }}>
            ✓ Congratulations! Your profile is accepted and verified by Admin. You are now active and ready to receive service requests.
          </div>
        )}

        {status === 'pending' && (
          <div className="clay-card clay-amber" style={{ fontSize: '15px', fontWeight: '600' }}>
            ⏳ Your worker profile and verification documents are under Admin review. Once approved, you can receive and accept service bookings.
          </div>
        )}

        {status === 'rejected' && (
          <div
            className="clay-card clay-red"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              fontSize: '15px',
              fontWeight: '600',
            }}
          >
            <span>
              ✕ Your profile was rejected by Admin. Please contact HomeMaintenance Support for assistance.
            </span>
            <Link
              to="/contact-us"
              className="clay-btn clay-btn-secondary"
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              Contact Support
            </Link>
          </div>
        )}

        {/* Persistent Red Popup Banner when new paid booking requests await acceptance */}
        {pendingJobs.length > 0 && (
          <div
            role="alert"
            style={{
              background: '#fef2f2',
              border: '2px solid #ef4444',
              borderRadius: '18px',
              padding: '14px 18px',
              boxShadow: '0 10px 24px rgba(239, 68, 68, 0.16)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  background: '#ef4444',
                  color: '#ffffff',
                  borderRadius: '12px',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <FiAlertCircle size={20} aria-hidden="true" />
              </div>
              <div>
                <div style={{ fontSize: '15px', fontWeight: '800', color: '#991b1b' }}>
                  {pendingJobs.length} New Paid Job Request{pendingJobs.length > 1 ? 's' : ''} Waiting!
                </div>
                <div style={{ fontSize: '13px', color: '#b91c1c', marginTop: '2px' }}>
                  Accept or reject incoming requests in My Jobs to respond to the customer.
                </div>
              </div>
            </div>

            {activeTab !== 'jobs' && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('jobs');
                  setJobFilter('active');
                }}
                className="clay-btn"
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  padding: '9px 16px',
                  fontSize: '13px',
                  fontWeight: '700',
                }}
              >
                View New Job{pendingJobs.length > 1 ? 's' : ''} →
              </button>
            )}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="cards-grid">
            <div className="panel-card">
              <h3 style={{ marginBottom: '10px' }}>My Skills &amp; Documents</h3>
              <div style={{ fontSize: '14px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span><strong>Categories:</strong> {(profile?.categories || []).join(', ') || '—'}</span>
                <span><strong>Experience:</strong> {profile?.experience_years || 0} years</span>
                <span><strong>Areas:</strong> {profile?.service_location || '—'}</span>
                <span><strong>ID Type:</strong> {profile?.id_type || 'Submitted'}</span>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                  {profile?.id_proof_url && (
                    <a href={profile.id_proof_url} target="_blank" rel="noreferrer" style={{ color: '#059669', fontWeight: '600' }}>
                      ID Front ↗
                    </a>
                  )}
                  {profile?.id_proof_back_url && (
                    <a href={profile.id_proof_back_url} target="_blank" rel="noreferrer" style={{ color: '#059669', fontWeight: '600' }}>
                      ID Back ↗
                    </a>
                  )}
                  {profile?.certificate_url && (
                    <a href={profile.certificate_url} target="_blank" rel="noreferrer" style={{ color: '#059669', fontWeight: '600' }}>
                      Certificate ↗
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="clay-btn clay-btn-primary"
                  style={{ marginTop: '12px', padding: '8px 14px', fontSize: '13px', width: 'fit-content' }}
                >
                  Update Photo &amp; Contact
                </button>
              </div>
            </div>

            <div className="panel-card">
              <h3 style={{ marginBottom: '8px' }}>My Jobs</h3>
              <p style={{ fontSize: '14px', color: '#475569', marginBottom: '10px' }}>
                Pending requests: <strong>{bookings.filter((b) => b.status === 'pending_worker').length}</strong> • Running: <strong>{bookings.filter((b) => b.status === 'in_progress').length}</strong>
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('jobs')}
                className="clay-btn clay-btn-secondary"
                style={{ padding: '8px 14px', fontSize: '13px' }}
              >
                Open My Jobs
              </button>
            </div>

            <div className="panel-card">
              <h3 style={{ marginBottom: '8px' }}>Wallet Balance (80% Share)</h3>
              <p style={{ fontSize: '24px', fontWeight: '800', color: '#059669', marginBottom: '6px' }}>
                ₹{walletBalance.toFixed(2)}
              </p>
              <p style={{ fontSize: '13px', color: '#64748b' }}>
                My Work Completed: {bookings.filter((b) => b.status === 'completed').length}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: EDIT PROFILE & PHOTO */}
        {activeTab === 'profile' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="clay-card">
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '4px' }}>
              Edit Your Profile
            </h2>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '18px' }}>
              You can update your profile photo, phone number, address, and bio. Name, ID card, and certificate cannot be changed.
            </p>

            {saveMsg && (
              <p
                className="clay-mint"
                style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}
              >
                ✓ {saveMsg}
              </p>
            )}

            {saveError && (
              <p
                className="clay-red"
                style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', marginBottom: '16px' }}
              >
                {saveError}
              </p>
            )}

            <form onSubmit={handleProfileSave}>
              {/* Profile Picture Upload */}
              <div className="upload-box" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <img
                  src={photoPreview || profile?.profile_photo_url || ''}
                  alt={user?.name}
                  style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '18px',
                    objectFit: 'cover',
                    background: '#e2e8f0',
                    border: '2px solid #ffffff',
                    boxShadow: '0 6px 14px rgba(15, 23, 42, 0.12)',
                  }}
                />
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={labelStyle}>Change Profile Photo (JPG / PNG)</label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handlePhotoSelect}
                  />
                  {newPhoto && (
                    <p style={{ fontSize: '12px', color: '#047857', fontWeight: '600', marginTop: '6px' }}>
                      ✓ New photo ready: {newPhoto.name}
                    </p>
                  )}
                </div>
              </div>

              {/* Read-only Name & Email */}
              <div className="form-grid-2" style={{ marginBottom: '14px' }}>
                <div>
                  <label style={labelStyle}>Full Name (Locked)</label>
                  <input
                    type="text"
                    className="clay-input"
                    value={user?.name || ''}
                    disabled
                  />
                </div>
                <div>
                  <label style={labelStyle}>Email (Locked)</label>
                  <input
                    type="email"
                    className="clay-input"
                    value={user?.email || ''}
                    disabled
                  />
                </div>
              </div>

              {/* Editable Phone & Address */}
              <div className="form-grid-2" style={{ marginBottom: '14px' }}>
                <div>
                  <label style={labelStyle}>Phone Number <Req /></label>
                  <input
                    type="tel"
                    name="phone"
                    maxLength={15}
                    className="clay-input"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label style={labelStyle}>City / Area <Req /></label>
                  <input
                    type="text"
                    name="city"
                    className="clay-input"
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '14px' }}>
                <div>
                  <label style={labelStyle}>Pincode <Req /></label>
                  <input
                    type="text"
                    name="pincode"
                    maxLength={10}
                    className="clay-input"
                    value={formData.pincode}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label style={labelStyle}>Full Address <Req /></label>
                  <input
                    type="text"
                    name="address"
                    className="clay-input"
                    value={formData.address}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={labelStyle}>About Your Work (Bio)</label>
                <textarea
                  name="bio"
                  rows="3"
                  className="clay-input"
                  placeholder="Write a few lines about your work and skills..."
                  value={formData.bio}
                  onChange={handleChange}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="clay-btn clay-btn-primary"
                style={{ width: '100%' }}
              >
                {saving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
            </form>
          </div>

            <OtpPasswordCard
              title="Change Password (Email OTP)"
              email={user?.email}
              sendEndpoint="/worker/profile/send-password-otp"
              updateEndpoint="/worker/profile/update-password"
              cardClass="clay-card"
            />
          </div>
        )}

        {/* TAB 3: MY JOBS */}
        {activeTab === 'jobs' && (
          <div className="panel-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '14px',
              }}
            >
              <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0 }}>
                My Jobs ({visibleJobs.length})
              </h2>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setJobFilter('active')}
                  className={`clay-btn ${jobFilter === 'active' ? 'clay-btn-primary' : 'clay-btn-secondary'}`}
                  style={{ padding: '6px 12px', fontSize: '12.5px', fontWeight: '700' }}
                >
                  Active ({activeJobs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setJobFilter('closed')}
                  className={`clay-btn ${jobFilter === 'closed' ? 'clay-btn-primary' : 'clay-btn-secondary'}`}
                  style={{ padding: '6px 12px', fontSize: '12.5px', fontWeight: '700' }}
                >
                  Done / Refunded ({closedJobs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setJobFilter('all')}
                  className={`clay-btn ${jobFilter === 'all' ? 'clay-btn-primary' : 'clay-btn-secondary'}`}
                  style={{ padding: '6px 12px', fontSize: '12.5px', fontWeight: '700' }}
                >
                  All ({bookings.length})
                </button>
              </div>
            </div>

            {jobMsg && (
              <p className="clay-mint" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '14px' }}>
                ✓ {jobMsg}
              </p>
            )}
            {jobError && (
              <p className="clay-red" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', marginBottom: '14px' }}>
                {jobError}
              </p>
            )}

            {jobsLoading && bookings.length === 0 ? (
              <p style={{ fontSize: '14px', color: '#64748b' }}>Loading jobs...</p>
            ) : visibleJobs.length === 0 ? (
              <p style={{ fontSize: '14px', color: '#475569' }}>
                {bookings.length === 0
                  ? status === 'active'
                    ? 'No booking requests yet. When a customer selects you for a service, it will appear here.'
                    : 'You can receive job requests once Admin approves your account.'
                  : jobFilter === 'active'
                  ? 'No active jobs right now. Check Done / Refunded or All to view past bookings.'
                  : 'No jobs in this filter yet.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {visibleJobs.map((b) => (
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
                      gap: '12px',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <strong style={{ fontSize: '17px', display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                          <ServiceIcon category={b.service?.category} size={17} /> {b.service?.title}
                        </strong>
                        {b.status === 'pending_worker' && <span className="badge-pill clay-amber">New Paid Request (Escrow)</span>}
                        {b.status === 'in_progress' && <span className="badge-pill clay-teal">Currently Running (Paid)</span>}
                        {b.status === 'worker_completed' && <span className="badge-pill clay-amber">Waiting Customer Confirmation</span>}
                        {b.status === 'completed' && <span className="badge-pill clay-mint">Completed &amp; Credited</span>}
                        {b.status === 'rejected' && <span className="badge-pill clay-red">Declined (Refunded)</span>}
                        {b.status === 'cancelled' && <span className="badge-pill clay-red">Cancelled &amp; Refunded</span>}
                        {b.status === 'refunded' && <span className="badge-pill clay-red">Refunded by Admin</span>}
                      </div>

                      <div style={{ fontSize: '14px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <span>
                          <strong>Customer:</strong> {b.customer?.name}{' '}
                          {['in_progress', 'worker_completed', 'completed'].includes(b.status) && (b.contact_phone || b.customer?.phone)
                            ? `(${b.contact_phone || b.customer.phone})`
                            : ''}
                        </span>
                        <span><strong>Schedule:</strong> {b.scheduled_date} • {b.scheduled_time}</span>
                        <span>
                          <strong>Address:</strong>{' '}
                          {[b.address, b.landmark, b.city, b.state].filter(Boolean).join(', ')}
                          {b.pincode ? ` - ${b.pincode}` : ''}
                        </span>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px', marginBottom: '2px' }}>
                          {b.latitude != null && b.longitude != null && (
                            <button
                              type="button"
                              onClick={() => setMapPreviewJob(b)}
                              className="clay-btn clay-teal"
                              style={{ padding: '4px 10px', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                            >
                              <FiMapPin size={12} aria-hidden="true" /> View Pinned Location
                            </button>
                          )}
                          <a
                            href={
                              b.latitude != null && b.longitude != null
                                ? `https://www.google.com/maps/search/?api=1&query=${b.latitude},${b.longitude}`
                                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                    [b.address, b.city, b.state, b.pincode].filter(Boolean).join(', ')
                                  )}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="clay-btn clay-btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                          >
                            <FiExternalLink size={12} aria-hidden="true" /> Directions in Google Maps
                          </a>
                        </div>
                        {b.notes && <span><strong>Note:</strong> {b.notes}</span>}
                        <span>
                          <strong>Total Price:</strong> ₹{b.total_amount} • <strong style={{ color: '#059669' }}>Your 80% Share: ₹{b.worker_earning}</strong>
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      {b.status === 'pending_worker' && (
                        <>
                          <button
                            type="button"
                            disabled={busyJobId === b.id}
                            onClick={() => handleRespondJob(b.id, 'accept')}
                            className="clay-btn clay-mint"
                            style={{ padding: '8px 16px', fontSize: '13px' }}
                          >
                            ✓ Accept Job
                          </button>
                          <button
                            type="button"
                            disabled={busyJobId === b.id}
                            onClick={() => handleRespondJob(b.id, 'reject')}
                            className="clay-btn clay-red"
                            style={{ padding: '8px 14px', fontSize: '13px' }}
                          >
                            ✕ Reject
                          </button>
                        </>
                      )}

                      {b.status === 'in_progress' && (
                        <button
                          type="button"
                          disabled={busyJobId === b.id}
                          onClick={() => handleMarkDone(b.id)}
                          className="clay-btn clay-btn-primary"
                          style={{ padding: '8px 16px', fontSize: '13px' }}
                        >
                          ✓ Mark Work as Done
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: EARNINGS & WITHDRAWALS */}
        {activeTab === 'earnings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="cards-grid">
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Available Wallet Balance</p>
                <h2 style={{ fontSize: '28px', color: '#059669', marginTop: '4px' }}>
                  ₹{walletBalance.toFixed(2)}
                </h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Pending Withdrawal</p>
                <h2 style={{ fontSize: '28px', color: '#b45309', marginTop: '4px' }}>
                  ₹
                  {withdrawals
                    .filter((w) => w.status === 'pending')
                    .reduce((sum, w) => sum + Number(w.amount || 0), 0)
                    .toFixed(2)}
                </h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Total Withdrawn (Paid)</p>
                <h2 style={{ fontSize: '28px', color: '#059669', marginTop: '4px' }}>
                  ₹
                  {withdrawals
                    .filter((w) => w.status === 'paid')
                    .reduce((sum, w) => sum + Number(w.amount || 0), 0)
                    .toFixed(2)}
                </h2>
              </div>
            </div>

            {/* Stripe Connect Payout Account */}
            <div className="clay-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <FiCreditCard size={18} aria-hidden="true" />
                    Stripe Payout Account
                  </h2>
                  <span className={`badge-pill ${stripeStatus.connected ? 'clay-mint' : 'clay-amber'}`}>
                    {stripeStatus.connected ? (
                      <>
                        <FiCheckCircle size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} aria-hidden="true" />
                        Connected ({stripeStatus.stripe_account_id})
                      </>
                    ) : stripeStatus.stripe_account_id ? (
                      'Setup Incomplete'
                    ) : (
                      'Not Connected'
                    )}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#64748b' }}>
                  Link a Stripe Express test payout account so Admin can send your earnings directly from Stripe.
                </p>
              </div>

              <button
                type="button"
                onClick={handleConnectStripe}
                disabled={connectingStripe}
                className={`clay-btn ${stripeStatus.connected ? 'clay-btn-secondary' : 'clay-btn-primary'}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FiExternalLink size={14} aria-hidden="true" />
                {connectingStripe
                  ? 'Opening Stripe...'
                  : stripeStatus.connected
                  ? 'Manage Stripe Account'
                  : stripeStatus.stripe_account_id
                  ? 'Continue Stripe Setup'
                  : 'Connect Stripe Account'}
              </button>
            </div>

            {/* Withdraw Money Form */}
            <div className="clay-card">
              <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '4px' }}>
                Withdraw Money (Stripe / UPI / Bank)
              </h2>
              <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '16px' }}>
                Request a payout from your available 80% wallet balance. Admin reviews and sends payment to your Stripe, UPI, or Bank Account.
              </p>

              {withdrawMsg && (
                <p className="clay-mint" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '14px' }}>
                  ✓ {withdrawMsg}
                </p>
              )}
              {withdrawError && (
                <p className="clay-red" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', marginBottom: '14px' }}>
                  {withdrawError}
                </p>
              )}

              {walletBalance < 1 ? (
                <p style={{ fontSize: '14px', color: '#64748b' }}>
                  You have ₹0.00 available right now. Complete jobs to earn your 80% share.
                </p>
              ) : (
                <form onSubmit={handleWithdrawSubmit}>
                  <div className="form-grid-2" style={{ marginBottom: '12px' }}>
                    <div>
                      <label style={labelStyle}>Amount to Withdraw (₹) <Req /></label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          max={walletBalance}
                          className="clay-input"
                          value={withdrawForm.amount}
                          onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                          placeholder={`Max ₹${walletBalance.toFixed(2)}`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setWithdrawForm({ ...withdrawForm, amount: walletBalance.toFixed(2) })}
                          className="clay-btn clay-btn-secondary"
                          style={{ padding: '8px 14px', fontSize: '13px', whiteSpace: 'nowrap' }}
                        >
                          Max
                        </button>
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Payout Method <Req /></label>
                      <select
                        className="clay-input"
                        value={withdrawForm.method}
                        onChange={(e) => setWithdrawForm({ ...withdrawForm, method: e.target.value })}
                      >
                        <option value="stripe">Stripe Connected Account (Direct Transfer)</option>
                        <option value="upi">UPI ID (PhonePe / GPay / Paytm)</option>
                        <option value="bank">Bank Account Transfer</option>
                      </select>
                    </div>
                  </div>

                  {withdrawForm.method === 'stripe' ? (
                    <div
                      className={stripeStatus.connected ? 'clay-mint' : 'clay-amber'}
                      style={{ padding: '12px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: '600', marginBottom: '14px' }}
                    >
                      {stripeStatus.connected
                        ? `✓ Payout will be transferred to your connected Stripe account (${stripeStatus.stripe_account_id}).`
                        : 'Please click "Connect Stripe Account" above and complete Stripe onboarding before requesting a Stripe withdrawal.'}
                    </div>
                  ) : withdrawForm.method === 'upi' ? (
                    <div style={{ marginBottom: '14px' }}>
                      <label style={labelStyle}>Your UPI ID <Req /></label>
                      <input
                        type="text"
                        className="clay-input"
                        value={withdrawForm.upi_id}
                        onChange={(e) => setWithdrawForm({ ...withdrawForm, upi_id: e.target.value })}
                        placeholder="e.g., rajesh@okicici"
                        required
                      />
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '14px' }}>
                      <div className="form-grid-2">
                        <div>
                          <label style={labelStyle}>Account Holder Name <Req /></label>
                          <input
                            type="text"
                            className="clay-input"
                            value={withdrawForm.account_holder_name}
                            onChange={(e) => setWithdrawForm({ ...withdrawForm, account_holder_name: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>IFSC Code <Req /></label>
                          <input
                            type="text"
                            className="clay-input"
                            value={withdrawForm.ifsc_code}
                            onChange={(e) => setWithdrawForm({ ...withdrawForm, ifsc_code: e.target.value })}
                            placeholder="e.g., SBIN0001234"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Bank Account Number <Req /></label>
                        <input
                          type="text"
                          className="clay-input"
                          value={withdrawForm.account_number}
                          onChange={(e) => setWithdrawForm({ ...withdrawForm, account_number: e.target.value })}
                          placeholder="Enter bank account number"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={withdrawing || (withdrawForm.method === 'stripe' && !stripeStatus.connected)}
                    className="clay-btn clay-btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <FiDollarSign size={15} aria-hidden="true" />
                    {withdrawing ? 'Submitting Request...' : 'Request Withdrawal'}
                  </button>
                </form>
              )}
            </div>

            {/* Withdrawal Requests History */}
            <div className="panel-card">
              <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>
                Withdrawal Requests ({withdrawals.length})
              </h2>

              {withdrawals.length === 0 ? (
                <p style={{ fontSize: '14px', color: '#475569' }}>
                  No withdrawal requests yet.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Amount</th>
                        <th>Method &amp; Details</th>
                        <th>Status</th>
                        <th>UTR / Note</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {withdrawals.map((w) => (
                        <tr key={w.id}>
                          <td>#{w.id}</td>
                          <td style={{ fontWeight: '700' }}>₹{w.amount}</td>
                          <td>
                            {w.method === 'stripe'
                              ? `Stripe Express (${stripeStatus.stripe_account_id || 'Connected Account'})`
                              : w.method === 'upi'
                              ? `UPI: ${w.upi_id}`
                              : `Bank: ${w.account_holder_name} (${w.account_number}, ${w.ifsc_code})`}
                          </td>
                          <td>
                            <span
                              className={`badge-pill ${
                                w.status === 'paid'
                                  ? 'clay-mint'
                                  : w.status === 'rejected'
                                  ? 'clay-red'
                                  : 'clay-amber'
                              }`}
                            >
                              {w.status === 'paid'
                                ? 'Paid'
                                : w.status === 'rejected'
                                ? 'Rejected (Refunded to Wallet)'
                                : 'Pending Admin Payout'}
                            </span>
                          </td>
                          <td style={{ fontSize: '13px', color: '#475569' }}>
                            {w.transaction_ref
                              ? `${w.transaction_ref.startsWith('tr_') ? 'Stripe' : 'UTR'}: ${w.transaction_ref}`
                              : w.admin_note || '—'}
                          </td>
                          <td style={{ whiteSpace: 'nowrap', color: '#64748b' }}>
                            {w.created_at ? new Date(w.created_at).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="panel-card">
              <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>
                Job Earnings History (80% Worker / 20% HomeMaintenance)
              </h2>

              {bookings.filter((b) => b.payment_status === 'paid').length === 0 ? (
                <p style={{ fontSize: '14px', color: '#475569' }}>
                  No paid jobs yet. Once a customer pays and confirms work done, 80% is credited to your wallet automatically.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Job #</th>
                        <th>Service</th>
                        <th>Total Paid</th>
                        <th>HomeMaintenance Fee (20%)</th>
                        <th>Your Share (80%)</th>
                        <th>Payout Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings
                        .filter((b) => b.payment_status === 'paid')
                        .map((b) => (
                          <tr key={b.id}>
                            <td>#{b.id}</td>
                            <td style={{ fontWeight: '600' }}>{b.service?.title}</td>
                            <td>₹{b.total_amount}</td>
                            <td style={{ color: '#64748b' }}>₹{b.platform_fee}</td>
                            <td style={{ fontWeight: '700', color: '#059669' }}>₹{b.worker_earning}</td>
                            <td>
                              <span className={`badge-pill ${b.payout_status === 'credited' ? 'clay-mint' : 'clay-amber'}`}>
                                {b.payout_status === 'credited' ? 'Credited to Wallet' : 'In Escrow'}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Customer Map Pin Preview Modal */}
      {mapPreviewJob && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '560px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '10px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '800' }}>
                Customer Visit Location (#{mapPreviewJob.id})
              </h2>
              <button
                type="button"
                onClick={() => setMapPreviewJob(null)}
                className="clay-btn clay-btn-secondary"
                style={{ padding: '6px 12px', fontSize: '13px' }}
              >
                Close
              </button>
            </div>
            <p style={{ fontSize: '13px', color: '#475569', marginBottom: '12px' }}>
              <strong>{mapPreviewJob.customer?.name}</strong> •{' '}
              {[mapPreviewJob.address, mapPreviewJob.landmark, mapPreviewJob.city, mapPreviewJob.state]
                .filter(Boolean)
                .join(', ')}
              {mapPreviewJob.pincode ? ` - ${mapPreviewJob.pincode}` : ''}
            </p>
            <LocationMapPicker
              latitude={mapPreviewJob.latitude}
              longitude={mapPreviewJob.longitude}
              readOnly
              height="280px"
              popupText={mapPreviewJob.address || 'Customer Location'}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkerDashboard;
