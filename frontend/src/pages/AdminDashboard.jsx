import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FiCalendar,
  FiClock,
  FiCreditCard,
  FiDollarSign,
  FiGrid,
  FiHome,
  FiMail,
  FiStar,
  FiTool,
  FiUsers,
} from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/Pagination';
import StatIcon from '../components/StatIcon';
import ServiceIcon from '../components/ServiceIcon';

const SERVICE_CATEGORIES = [
  'Plumbing',
  'Electrical Work',
  'Painting',
  'Home Cleaning',
  'Carpentry',
  'AC & Appliance Repair',
  'Home Cooking',
  'Pest Control',
];

const EMPTY_SERVICE_FORM = {
  title: '',
  category: 'Plumbing',
  location: 'All City Zones',
  price: '',
  duration: '1 hr',
  icon: '🔧',
  color_class: 'clay-blue',
  description: '',
  is_active: true,
};

function AdminDashboard() {
  const { user } = useAuth();
  const location = useLocation();

  // Active left sidebar tab: 'home', 'users', 'workers', 'services', 'bookings', or 'contacts'
  const [activeTab, setActiveTab] = useState(location.state?.tab || 'home');

  // Users, Services, Bookings & Contact messages state
  const [users, setUsers] = useState([]);
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingSummary, setBookingSummary] = useState({
    total_bookings: 0,
    escrow_held: 0,
    refunded_total: 0,
    cancellation_fees: 0,
    platform_commission_20: 0,
    worker_payouts_80: 0,
  });
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalSummary, setWithdrawalSummary] = useState({
    total_requests: 0,
    pending_count: 0,
    pending_amount: 0,
    paid_total: 0,
  });
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Filters & search
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [workerStatusFilter, setWorkerStatusFilter] = useState('all');
  const [workerSearch, setWorkerSearch] = useState('');
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState('All');
  const [serviceSearch, setServiceSearch] = useState('');
  const [txFilter, setTxFilter] = useState('all');
  const [txSearch, setTxSearch] = useState('');
  const [reviewSearch, setReviewSearch] = useState('');
  const [contactSearch, setContactSearch] = useState('');

  // Pagination state (default 15 rows per page)
  const [userPage, setUserPage] = useState(1);
  const [userPerPage, setUserPerPage] = useState(15);
  const [workerPage, setWorkerPage] = useState(1);
  const [workerPerPage, setWorkerPerPage] = useState(15);
  const [servicePage, setServicePage] = useState(1);
  const [servicePerPage, setServicePerPage] = useState(15);
  const [contactPage, setContactPage] = useState(1);
  const [contactPerPage, setContactPerPage] = useState(15);

  // Add / Edit Service modal state
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE_FORM);
  const [savingService, setSavingService] = useState(false);
  const [serviceError, setServiceError] = useState('');
  const [serviceMsg, setServiceMsg] = useState('');
  const [bookingMsg, setBookingMsg] = useState('');
  const [forcingBookingId, setForcingBookingId] = useState(null);
  const [withdrawalMsg, setWithdrawalMsg] = useState('');
  const [processModal, setProcessModal] = useState(null);
  const [processForm, setProcessForm] = useState({ transaction_ref: '', admin_note: '' });
  const [processingWithdrawal, setProcessingWithdrawal] = useState(false);

  // Edit modal state
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'customer',
    status: 'active',
  });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingWorkerId, setUpdatingWorkerId] = useState(null);
  const [contactMsg, setContactMsg] = useState('');

  // Load users, services, bookings, and contact messages when Admin Dashboard opens
  useEffect(() => {
    const fetchAdminData = async () => {
      setLoading(true);
      setError('');
      try {
        const [usersRes, servicesRes, bookingsRes, withdrawalsRes, contactsRes] = await Promise.all([
          api.get('/admin/users'),
          api.get('/admin/services'),
          api.get('/admin/bookings'),
          api.get('/admin/withdrawals'),
          api.get('/admin/contact-us'),
        ]);
        setUsers(usersRes.data.users);
        setServices(servicesRes.data.services || []);
        setBookings(bookingsRes.data.bookings || []);
        if (bookingsRes.data.summary) setBookingSummary(bookingsRes.data.summary);
        setWithdrawals(withdrawalsRes.data.withdrawals || []);
        if (withdrawalsRes.data.summary) setWithdrawalSummary(withdrawalsRes.data.summary);
        setContacts(contactsRes.data.messages);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  const handleEditClick = (selectedUser) => {
    setEditingUser(selectedUser);
    setEditForm({
      name: selectedUser.name || '',
      email: selectedUser.email || '',
      phone: selectedUser.phone || '',
      role: selectedUser.role || 'customer',
      status: selectedUser.status || 'active',
    });
    setEditError('');
    setMessage('');
  };

  const handleEditChange = (e) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setEditError('');

    try {
      const endpoint =
        editingUser.role === 'worker'
          ? `/admin/workers/${editingUser.id}`
          : `/admin/users/${editingUser.id}`;

      const response = await api.put(endpoint, editForm);
      const updatedUser = response.data.user;

      setUsers(
        users.map((u) =>
          u.id === updatedUser.id && u.role === updatedUser.role ? updatedUser : u
        )
      );
      setMessage(response.data.message);
      setEditingUser(null);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setEditError(firstError || err.response?.data?.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  // Delete selected user, worker, or contact message after confirmation
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setMessage('');
    setContactMsg('');

    try {
      if (deleteTarget.type === 'worker') {
        const res = await api.delete(`/admin/workers/${deleteTarget.id}`);
        setUsers(users.filter((u) => !(u.id === deleteTarget.id && u.role === 'worker')));
        setMessage(res.data.message);
      } else if (deleteTarget.type === 'user') {
        const res = await api.delete(`/admin/users/${deleteTarget.id}`);
        setUsers(users.filter((u) => !(u.id === deleteTarget.id && u.role !== 'worker')));
        setMessage(res.data.message);
      } else if (deleteTarget.type === 'service') {
        const res = await api.delete(`/admin/services/${deleteTarget.id}`);
        setServices(services.filter((s) => s.id !== deleteTarget.id));
        setServiceMsg(res.data.message);
      } else {
        const res = await api.delete(`/admin/contact-us/${deleteTarget.id}`);
        setContacts(contacts.filter((c) => c.id !== deleteTarget.id));
        setContactMsg(res.data.message);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // One-click Accept / Reject directly from the Workers table
  const handleQuickWorkerStatus = async (workerItem, newStatus) => {
    setUpdatingWorkerId(workerItem.id);
    setError('');
    setMessage('');

    try {
      const response = await api.put(`/admin/workers/${workerItem.id}`, {
        name: workerItem.name,
        email: workerItem.email,
        phone: workerItem.phone || '',
        status: newStatus,
      });

      const updatedWorker = response.data.user;
      setUsers(
        users.map((u) =>
          u.id === updatedWorker.id && u.role === 'worker' ? updatedWorker : u
        )
      );
      setMessage(
        newStatus === 'active'
          ? `${updatedWorker.name} has been Accepted and Verified!`
          : `${updatedWorker.name} has been Rejected.`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update worker status.');
    } finally {
      setUpdatingWorkerId(null);
    }
  };

  // Service Add / Edit / Toggle handlers
  const handleAddServiceClick = () => {
    setEditingService(null);
    setServiceForm(EMPTY_SERVICE_FORM);
    setServiceError('');
    setServiceMsg('');
    setServiceModalOpen(true);
  };

  const handleEditServiceClick = (srv) => {
    setEditingService(srv);
    setServiceForm({
      title: srv.title || '',
      category: srv.category || 'Plumbing',
      location: srv.location || 'All City Zones',
      price: srv.price ?? '',
      duration: srv.duration || '1 hr',
      icon: srv.icon || '🔧',
      color_class: srv.color_class || 'clay-blue',
      description: srv.description || '',
      is_active: srv.is_active ?? true,
    });
    setServiceError('');
    setServiceMsg('');
    setServiceModalOpen(true);
  };

  const handleServiceSave = async (e) => {
    e.preventDefault();
    setSavingService(true);
    setServiceError('');

    const payload = {
      ...serviceForm,
      price: Number(serviceForm.price),
    };

    try {
      if (editingService) {
        const res = await api.put(`/admin/services/${editingService.id}`, payload);
        setServices(services.map((s) => (s.id === res.data.service.id ? res.data.service : s)));
        setServiceMsg(res.data.message);
      } else {
        const res = await api.post('/admin/services', payload);
        setServices([...services, res.data.service]);
        setServiceMsg(res.data.message);
      }
      setServiceModalOpen(false);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setServiceError(firstError || err.response?.data?.message || 'Could not save service.');
    } finally {
      setSavingService(false);
    }
  };

  const handleToggleServiceActive = async (srv) => {
    setServiceError('');
    setServiceMsg('');
    try {
      const res = await api.put(`/admin/services/${srv.id}`, {
        ...srv,
        is_active: !srv.is_active,
      });
      setServices(services.map((s) => (s.id === res.data.service.id ? res.data.service : s)));
      setServiceMsg(
        res.data.service.is_active
          ? `"${srv.title}" is now visible on Services page.`
          : `"${srv.title}" is now hidden from Services page.`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update service status.');
    }
  };

  const handleForceCompleteBooking = async (bookingId) => {
    setForcingBookingId(bookingId);
    setBookingMsg('');
    setError('');
    try {
      const res = await api.post(`/admin/bookings/${bookingId}/force-complete`);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.data.booking : b)));
      const refreshed = await api.get('/admin/bookings');
      if (refreshed.data.summary) setBookingSummary(refreshed.data.summary);
      setBookingMsg(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete booking.');
    } finally {
      setForcingBookingId(null);
    }
  };

  const handleRefundBooking = async (bookingId) => {
    setForcingBookingId(bookingId);
    setBookingMsg('');
    setError('');
    try {
      const res = await api.post(`/admin/bookings/${bookingId}/refund`);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.data.booking : b)));
      const refreshed = await api.get('/admin/bookings');
      if (refreshed.data.summary) setBookingSummary(refreshed.data.summary);
      setBookingMsg(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not refund booking.');
    } finally {
      setForcingBookingId(null);
    }
  };

  const handleOpenProcessModal = (withdrawal, action) => {
    setProcessModal({ withdrawal, action });
    setProcessForm({ transaction_ref: '', admin_note: '' });
    setWithdrawalMsg('');
    setError('');
  };

  const handleProcessWithdrawalSubmit = async (e) => {
    e.preventDefault();
    if (!processModal) return;
    setProcessingWithdrawal(true);
    setError('');
    try {
      const res = await api.post(`/admin/withdrawals/${processModal.withdrawal.id}/process`, {
        action: processModal.action,
        transaction_ref: processForm.transaction_ref.trim(),
        admin_note: processForm.admin_note.trim(),
      });
      setWithdrawals((prev) =>
        prev.map((w) => (w.id === res.data.withdrawal.id ? res.data.withdrawal : w))
      );
      const refreshed = await api.get('/admin/withdrawals');
      if (refreshed.data.summary) setWithdrawalSummary(refreshed.data.summary);
      setWithdrawalMsg(res.data.message);
      setProcessModal(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not process withdrawal.');
    } finally {
      setProcessingWithdrawal(false);
    }
  };

  // Summary counts for top cards & diagrams
  const totalUsers = users.length;
  const customerCount = users.filter((u) => u.role === 'customer').length;
  const workerCount = users.filter((u) => u.role === 'worker').length;
  const memberTotal = customerCount + workerCount;

  const activeCount = users.filter((u) => u.status === 'active').length;
  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const rejectedCount = users.filter((u) => u.status === 'rejected').length;

  const percent = (count, base = totalUsers) => (base ? Math.round((count / base) * 100) : 0);

  // Donut chart segments (Customers & Workers only, excluding Admins)
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const roleSlices = [
    { label: 'Customers', count: customerCount, color: '#4f46e5' },
    { label: 'Workers', count: workerCount, color: '#0ea5e9' },
  ];

  let offsetAcc = 0;
  const donutSegments = roleSlices.map((slice) => {
    const dash = memberTotal ? (slice.count / memberTotal) * circumference : 0;
    const seg = { ...slice, dash, offset: -offsetAcc };
    offsetAcc += dash;
    return seg;
  });

  const statusBars = [
    { label: 'Active Accounts', count: activeCount, color: '#10b981', badge: 'clay-mint' },
    { label: 'Pending Worker Approval', count: pendingCount, color: '#f59e0b', badge: 'clay-amber' },
    { label: 'Rejected Accounts', count: rejectedCount, color: '#ef4444', badge: 'clay-red' },
  ];

  // Separate Users (Customers + Admins) and Workers lists
  const accountUsers = users.filter((u) => u.role !== 'worker');
  const workerList = users.filter((u) => u.role === 'worker');

  // Filter Users table (Customers & Admins)
  const filteredUsers = accountUsers.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  // Filter Workers table (with status filter & search)
  const filteredWorkers = workerList.filter((w) => {
    const matchesStatus = workerStatusFilter === 'all' || w.status === workerStatusFilter;
    const q = workerSearch.trim().toLowerCase();
    const matchesSearch =
      w.name.toLowerCase().includes(q) ||
      w.email.toLowerCase().includes(q) ||
      (w.phone || '').toLowerCase().includes(q) ||
      (w.categories || []).join(', ').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  // Filter services table
  const filteredServices = services.filter((s) => {
    const matchesCat = serviceCategoryFilter === 'All' || s.category === serviceCategoryFilter;
    const q = serviceSearch.trim().toLowerCase();
    const matchesSearch =
      s.title.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      (s.location || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  // Filter contact messages table
  const filteredContacts = contacts.filter((c) => {
    const q = contactSearch.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      c.message.toLowerCase().includes(q)
    );
  });

  // Paginate Users, Workers & Contact Us rows
  const safeUserPage = Math.min(userPage, Math.max(1, Math.ceil(filteredUsers.length / userPerPage)));
  const paginatedUsers = filteredUsers.slice(
    (safeUserPage - 1) * userPerPage,
    safeUserPage * userPerPage
  );

  const safeWorkerPage = Math.min(
    workerPage,
    Math.max(1, Math.ceil(filteredWorkers.length / workerPerPage))
  );
  const paginatedWorkers = filteredWorkers.slice(
    (safeWorkerPage - 1) * workerPerPage,
    safeWorkerPage * workerPerPage
  );

  const safeServicePage = Math.min(
    servicePage,
    Math.max(1, Math.ceil(filteredServices.length / servicePerPage))
  );
  const paginatedServices = filteredServices.slice(
    (safeServicePage - 1) * servicePerPage,
    safeServicePage * servicePerPage
  );

  const safeContactPage = Math.min(
    contactPage,
    Math.max(1, Math.ceil(filteredContacts.length / contactPerPage))
  );
  const paginatedContacts = filteredContacts.slice(
    (safeContactPage - 1) * contactPerPage,
    safeContactPage * contactPerPage
  );

  const getStatusClass = (status) => {
    if (status === 'active') return 'clay-mint';
    if (status === 'pending') return 'clay-amber';
    return 'clay-red';
  };

  const getWorkerStatusLabel = (status) => {
    if (status === 'active') return 'Accepted';
    if (status === 'pending') return 'Pending Review';
    return 'Rejected';
  };

  // Financial & Reviews calculations
  const totalProfit =
    Number(bookingSummary.platform_commission_20 || 0) +
    Number(bookingSummary.cancellation_fees || 0);
  const grossCollected = bookings
    .filter((b) => b.payment_status === 'paid' || b.payment_status === 'refunded')
    .reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

  const ratedBookings = bookings.filter((b) => b.rating !== null && b.rating !== undefined);
  const avgRating =
    ratedBookings.length > 0
      ? (ratedBookings.reduce((sum, b) => sum + Number(b.rating || 0), 0) / ratedBookings.length).toFixed(1)
      : null;

  const filteredReviews = ratedBookings.filter((b) => {
    const q = reviewSearch.trim().toLowerCase();
    return (
      (b.service?.title || '').toLowerCase().includes(q) ||
      (b.worker?.name || '').toLowerCase().includes(q) ||
      (b.customer?.name || '').toLowerCase().includes(q) ||
      (b.review || '').toLowerCase().includes(q)
    );
  });

  // Unified Transactions Ledger (Booking Payments + Refunds + Worker Payouts)
  const transactions = [
    ...bookings
      .filter((b) => b.payment_status === 'paid' || b.payment_status === 'refunded')
      .map((b) => ({
        uid: `pay-${b.id}`,
        kind: 'payment',
        label: 'Booking Payment',
        badge: 'clay-mint',
        sign: '+',
        amount: Number(b.total_amount || 0),
        party: `${b.customer?.name || 'Customer'} → ${b.service?.title || ''}`,
        ref: b.stripe_payment_intent_id || `Booking #${b.id}`,
        date: b.paid_at || b.created_at,
      })),
    ...bookings
      .filter((b) => b.payment_status === 'refunded')
      .map((b) => ({
        uid: `ref-${b.id}`,
        kind: 'refund',
        label: b.cancellation_fee > 0 ? `Refund (10% Fee ₹${b.cancellation_fee})` : 'Full Refund',
        badge: 'clay-red',
        sign: '-',
        amount: Number(b.refund_amount || b.total_amount || 0),
        party: `${b.customer?.name || 'Customer'} • ${b.service?.title || ''}`,
        ref: b.stripe_refund_id || `Booking #${b.id}`,
        date: b.refunded_at || b.updated_at,
      })),
    ...withdrawals
      .filter((w) => w.status === 'paid')
      .map((w) => ({
        uid: `wd-${w.id}`,
        kind: 'payout',
        label: `Worker Payout (${String(w.method || '').toUpperCase()})`,
        badge: 'clay-purple',
        sign: '-',
        amount: Number(w.amount || 0),
        party: w.worker?.name || 'Worker',
        ref: w.transaction_ref || `Withdrawal #${w.id}`,
        date: w.paid_at || w.updated_at,
      })),
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  const filteredTransactions = transactions.filter((tx) => {
    const matchesKind = txFilter === 'all' || tx.kind === txFilter;
    const q = txSearch.trim().toLowerCase();
    const matchesSearch =
      tx.label.toLowerCase().includes(q) ||
      tx.party.toLowerCase().includes(q) ||
      tx.ref.toLowerCase().includes(q);
    return matchesKind && matchesSearch;
  });

  return (
    <div className="admin-layout">
      {/* Left Sidebar Navigation */}
      <aside className="clay-card admin-sidebar">
        <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
          Admin Menu
        </p>

        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`sidebar-btn ${activeTab === 'home' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiHome size={16} aria-hidden="true" /> Home
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`sidebar-btn ${activeTab === 'users' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiUsers size={16} aria-hidden="true" /> Users
          </span>
          <span className="sidebar-count">{accountUsers.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('workers')}
          className={`sidebar-btn ${activeTab === 'workers' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiTool size={16} aria-hidden="true" /> Workers
          </span>
          <span className="sidebar-count">{workerList.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('services')}
          className={`sidebar-btn ${activeTab === 'services' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiGrid size={16} aria-hidden="true" /> Services
          </span>
          <span className="sidebar-count">{services.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`sidebar-btn ${activeTab === 'bookings' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiCalendar size={16} aria-hidden="true" /> Bookings
          </span>
          <span className="sidebar-count">{bookings.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('withdrawals')}
          className={`sidebar-btn ${activeTab === 'withdrawals' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiDollarSign size={16} aria-hidden="true" /> Withdrawals
          </span>
          <span className="sidebar-count">{withdrawalSummary.pending_count || withdrawals.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('transactions')}
          className={`sidebar-btn ${activeTab === 'transactions' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiCreditCard size={16} aria-hidden="true" /> Transactions
          </span>
          <span className="sidebar-count">{transactions.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reviews')}
          className={`sidebar-btn ${activeTab === 'reviews' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiStar size={16} aria-hidden="true" /> Reviews
          </span>
          <span className="sidebar-count">{ratedBookings.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('contacts')}
          className={`sidebar-btn ${activeTab === 'contacts' ? 'active' : ''}`}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <FiMail size={16} aria-hidden="true" /> Contact Us
          </span>
          <span className="sidebar-count">{contacts.length}</span>
        </button>
      </aside>

      {/* Main Right Content */}
      <div className="admin-main">
        {/* Welcome Banner */}
        <div className="clay-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <span
                className="clay-purple"
                style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: '700',
                  marginBottom: '8px',
                }}
              >
                Admin Control Panel
              </span>
              <h1 style={{ fontSize: '26px', marginBottom: '4px' }}>
                Welcome back, {user?.name}
              </h1>
              <p style={{ color: '#475569', fontSize: '15px' }}>
                {activeTab === 'home' &&
                  'Platform overview of customers, workers, and verification status.'}
                {activeTab === 'users' &&
                  'Manage customer and admin accounts from the users table.'}
                {activeTab === 'workers' &&
                  'Review worker profiles, verify photo/ID/certificate, and approve or reject.'}
                {activeTab === 'services' &&
                  'Add services, update prices and durations, or hide/show services for customers.'}
                {activeTab === 'bookings' &&
                  'Track all customer bookings, escrow payments, and 80% / 20% commission splits.'}
                {activeTab === 'withdrawals' &&
                  'Review worker payout requests, mark UPI/bank transfers as paid, or reject invalid details.'}
                {activeTab === 'transactions' &&
                  'Complete financial ledger of booking payments, refunds, and worker payouts.'}
                {activeTab === 'reviews' &&
                  'All customer star ratings and service feedback across HomeCare.'}
                {activeTab === 'contacts' &&
                  'Messages submitted by visitors through the Contact Us page.'}
              </p>
            </div>

            {pendingCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('workers');
                  setWorkerStatusFilter('pending');
                  setWorkerPage(1);
                }}
                className="clay-btn clay-amber"
                style={{ padding: '10px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FiClock size={14} aria-hidden="true" /> {pendingCount} Worker{pendingCount > 1 ? 's' : ''} Pending Approval
              </button>
            )}
          </div>
        </div>

        {error && (
          <p
            className="clay-red"
            style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600' }}
          >
            {error}
          </p>
        )}

        {/* TAB 1: HOME (Stat Cards + Visual Diagrams Only) */}
        {activeTab === 'home' && (
          <>
            {/* Top Stat Cards */}
            <div className="cards-grid-4">
              <div className="panel-card stat-card">
                <div className="stat-icon clay-purple">
                  <StatIcon type="total" />
                </div>
                <div>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>Total Users</p>
                  <h2 style={{ fontSize: '24px' }}>{totalUsers}</h2>
                </div>
              </div>

              <div className="panel-card stat-card">
                <div className="stat-icon clay-blue">
                  <StatIcon type="customers" />
                </div>
                <div>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>Customers</p>
                  <h2 style={{ fontSize: '24px' }}>{customerCount}</h2>
                </div>
              </div>

              <div className="panel-card stat-card">
                <div className="stat-icon clay-mint">
                  <StatIcon type="workers" />
                </div>
                <div>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>Workers</p>
                  <h2 style={{ fontSize: '24px' }}>{workerCount}</h2>
                </div>
              </div>

              <div className="panel-card stat-card">
                <div className="stat-icon clay-amber">
                  <StatIcon type="pending" />
                </div>
                <div>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>Pending Approval</p>
                  <h2 style={{ fontSize: '24px', color: '#b45309' }}>{pendingCount}</h2>
                </div>
              </div>
            </div>

            {/* Revenue, Total Profit & Reviews Snapshot */}
            <div className="cards-grid-4">
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Total Transactions Volume</p>
                <h2 style={{ fontSize: '24px', color: '#0f172a', marginTop: '4px' }}>
                  ₹{grossCollected.toFixed(2)}
                </h2>
              </div>

              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>HomeCare Total Profit</p>
                <h2 style={{ fontSize: '24px', color: '#059669', marginTop: '4px' }}>
                  ₹{totalProfit.toFixed(2)}
                </h2>
                <p style={{ fontSize: '11px', color: '#64748b' }}>20% fee + 10% cancel fee</p>
              </div>

              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Worker Payouts (Paid)</p>
                <h2 style={{ fontSize: '24px', color: '#4f46e5', marginTop: '4px' }}>
                  ₹{Number(withdrawalSummary.paid_total || 0).toFixed(2)}
                </h2>
              </div>

              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Avg Customer Rating</p>
                <h2 style={{ fontSize: '24px', color: '#b45309', marginTop: '4px' }}>
                  {avgRating ? `⭐ ${avgRating} / 5` : 'No reviews'}
                </h2>
                <p style={{ fontSize: '11px', color: '#64748b' }}>{ratedBookings.length} total reviews</p>
              </div>
            </div>

            {/* Visual Diagrams */}
            <div className="charts-grid">
              <div className="clay-card">
                <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '4px' }}>
                  Users &amp; Workers Breakdown
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
                  Share of Customers and Workers on HomeCare
                </p>

                <div className="donut-layout">
                  <div className="donut-box">
                    <svg width="148" height="148" viewBox="0 0 148 148" style={{ transform: 'rotate(-90deg)' }}>
                      <circle cx="74" cy="74" r={radius} fill="none" stroke="#eef2f6" strokeWidth="18" />
                      {donutSegments.map((seg) =>
                        seg.count > 0 ? (
                          <circle
                            key={seg.label}
                            cx="74"
                            cy="74"
                            r={radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="18"
                            strokeDasharray={`${seg.dash} ${circumference}`}
                            strokeDashoffset={seg.offset}
                            strokeLinecap="butt"
                          />
                        ) : null
                      )}
                    </svg>

                    <div className="donut-center">
                      <strong style={{ fontSize: '24px', color: '#1e293b' }}>{memberTotal}</strong>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Total</span>
                    </div>
                  </div>

                  <div className="legend-list">
                    {roleSlices.map((item) => (
                      <div key={item.label} className="legend-item">
                        <span>
                          <span className="legend-dot" style={{ background: item.color }} />
                          <strong>{item.label}</strong>
                        </span>
                        <span style={{ color: '#475569', fontWeight: '600' }}>
                          {item.count} ({percent(item.count, memberTotal)}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="clay-card">
                <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '4px' }}>
                  Account Verification Status
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
                  Active accounts vs pending or rejected profiles
                </p>

                <div className="bar-group">
                  {statusBars.map((bar) => (
                    <div key={bar.label}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '6px',
                          fontSize: '14px',
                        }}
                      >
                        <span style={{ fontWeight: '600', color: '#1e293b' }}>{bar.label}</span>
                        <span className={`status-pill ${bar.badge}`}>
                          {bar.count} ({percent(bar.count)}%)
                        </span>
                      </div>

                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${percent(bar.count)}%`, background: bar.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Transactions & Recent Reviews Preview */}
            <div className="charts-grid">
              <div className="clay-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Recent Transactions</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('transactions')}
                    className="clay-btn clay-btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    View All →
                  </button>
                </div>

                {transactions.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#64748b' }}>No transactions yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {transactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.uid}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          background: '#f8fafc',
                          gap: '10px',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '13px', color: '#0f172a' }}>
                            {tx.label}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{tx.party}</div>
                        </div>
                        <strong style={{ color: tx.sign === '+' ? '#059669' : '#dc2626', whiteSpace: 'nowrap' }}>
                          {tx.sign}₹{tx.amount.toFixed(2)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="clay-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Recent Customer Reviews</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reviews')}
                    className="clay-btn clay-btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    View All →
                  </button>
                </div>

                {ratedBookings.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#64748b' }}>No customer reviews yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {ratedBookings.slice(0, 5).map((rev) => (
                      <div
                        key={rev.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '12px',
                          background: '#f8fafc',
                          fontSize: '13px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                          <strong>{rev.worker?.name} • {rev.service?.title}</strong>
                          <span style={{ color: '#b45309', fontWeight: '700' }}>⭐ {rev.rating}/5</span>
                        </div>
                        <div style={{ color: '#475569' }}>
                          {rev.review ? `“${rev.review}”` : 'Rated service'} — <span style={{ color: '#64748b' }}>{rev.customer?.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* TAB 2: USERS TABLE (Customers & Admins) */}
        {activeTab === 'users' && (
          <div className="panel-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <h2 style={{ fontSize: '20px', fontWeight: '700' }}>Users ({accountUsers.length})</h2>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {['all', 'customer', 'admin'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setRoleFilter(role);
                      setUserPage(1);
                    }}
                    className={`clay-btn ${
                      roleFilter === role ? 'clay-btn-primary' : 'clay-btn-secondary'
                    }`}
                    style={{ padding: '7px 14px', fontSize: '13px', textTransform: 'capitalize' }}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <input
                type="text"
                className="clay-input"
                placeholder="Search users by name, email, or phone..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setUserPage(1);
                }}
              />
            </div>

            {message && (
              <p
                className="clay-mint"
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '16px',
                }}
              >
                ✓ {message}
              </p>
            )}

            {loading ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>Loading users...</p>
            ) : filteredUsers.length === 0 ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>No users found.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedUsers.map((u) => (
                      <tr key={`user-${u.id}`}>
                        <td>#{u.id}</td>
                        <td style={{ fontWeight: '600' }}>{u.name}</td>
                        <td>{u.email}</td>
                        <td>{u.phone || '—'}</td>
                        <td style={{ textTransform: 'capitalize', fontWeight: '600' }}>
                          {u.role}
                        </td>
                        <td>
                          <span className={`status-pill ${getStatusClass(u.status)}`}>
                            {u.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => handleEditClick(u)}
                              className="clay-btn clay-btn-secondary"
                              style={{ padding: '6px 14px', fontSize: '13px' }}
                            >
                              Edit
                            </button>
                            {u.id !== user?.id && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: 'user',
                                    id: u.id,
                                    label: `${u.name} (${u.email})`,
                                  })
                                }
                                className="clay-btn clay-red"
                                style={{ padding: '6px 14px', fontSize: '13px' }}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={safeUserPage}
              totalItems={filteredUsers.length}
              perPage={userPerPage}
              onPageChange={setUserPage}
              onPerPageChange={(size) => {
                setUserPerPage(size);
                setUserPage(1);
              }}
            />
          </div>
        )}

        {/* TAB 3: WORKERS TABLE (Separate Workers Management & Verification) */}
        {activeTab === 'workers' && (
          <div className="panel-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <h2 style={{ fontSize: '20px', fontWeight: '700' }}>Workers ({workerList.length})</h2>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { value: 'all', label: 'All' },
                  { value: 'pending', label: 'Pending Review' },
                  { value: 'active', label: 'Accepted' },
                  { value: 'rejected', label: 'Rejected' },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setWorkerStatusFilter(item.value);
                      setWorkerPage(1);
                    }}
                    className={`clay-btn ${
                      workerStatusFilter === item.value ? 'clay-btn-primary' : 'clay-btn-secondary'
                    }`}
                    style={{ padding: '7px 14px', fontSize: '13px' }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <input
                type="text"
                className="clay-input"
                placeholder="Search workers by name, email, phone, or skill..."
                value={workerSearch}
                onChange={(e) => {
                  setWorkerSearch(e.target.value);
                  setWorkerPage(1);
                }}
              />
            </div>

            {message && (
              <p
                className="clay-mint"
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '16px',
                }}
              >
                ✓ {message}
              </p>
            )}

            {loading ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>Loading workers...</p>
            ) : filteredWorkers.length === 0 ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>No workers found.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Worker</th>
                      <th>Email / Phone</th>
                      <th>Skills &amp; Exp</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedWorkers.map((w) => (
                      <tr key={`worker-${w.id}`}>
                        <td>#{w.id}</td>
                        <td style={{ fontWeight: '600' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {w.profile_photo_url && (
                              <img
                                src={w.profile_photo_url}
                                alt={w.name}
                                style={{
                                  width: '34px',
                                  height: '34px',
                                  borderRadius: '10px',
                                  objectFit: 'cover',
                                }}
                              />
                            )}
                            <span>{w.name}</span>
                          </div>
                        </td>
                        <td>
                          <div>{w.email}</div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>{w.phone || '—'}</div>
                        </td>
                        <td>
                          <div>{(w.categories || []).join(', ') || '—'}</div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>
                            {w.experience_years || 0} yrs • {w.service_location || '—'}
                          </div>
                        </td>
                        <td>
                          <span className={`status-pill ${getStatusClass(w.status)}`}>
                            {getWorkerStatusLabel(w.status)}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {w.status !== 'active' && (
                              <button
                                type="button"
                                disabled={updatingWorkerId === w.id}
                                onClick={() => handleQuickWorkerStatus(w, 'active')}
                                className="clay-btn clay-mint"
                                style={{ padding: '6px 12px', fontSize: '12px' }}
                              >
                                {updatingWorkerId === w.id ? '...' : '✓ Accept'}
                              </button>
                            )}
                            {w.status !== 'rejected' && (
                              <button
                                type="button"
                                disabled={updatingWorkerId === w.id}
                                onClick={() => handleQuickWorkerStatus(w, 'rejected')}
                                className="clay-btn clay-amber"
                                style={{ padding: '6px 12px', fontSize: '12px' }}
                              >
                                {updatingWorkerId === w.id ? '...' : '✕ Reject'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleEditClick(w)}
                              className="clay-btn clay-btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              Review
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'worker',
                                  id: w.id,
                                  label: `${w.name} (${w.email})`,
                                })
                              }
                              className="clay-btn clay-red"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={safeWorkerPage}
              totalItems={filteredWorkers.length}
              perPage={workerPerPage}
              onPageChange={setWorkerPage}
              onPerPageChange={(size) => {
                setWorkerPerPage(size);
                setWorkerPage(1);
              }}
            />
          </div>
        )}

        {/* TAB 3: CONTACT US MESSAGES */}
        {activeTab === 'contacts' && (
          <div className="panel-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <h2 style={{ fontSize: '20px', fontWeight: '700' }}>
                Contact Us Messages ({contacts.length})
              </h2>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <input
                type="text"
                className="clay-input"
                placeholder="Search messages by name, email, phone, or text..."
                value={contactSearch}
                onChange={(e) => {
                  setContactSearch(e.target.value);
                  setContactPage(1);
                }}
              />
            </div>

            {contactMsg && (
              <p
                className="clay-mint"
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '16px',
                }}
              >
                ✓ {contactMsg}
              </p>
            )}

            {loading ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>Loading messages...</p>
            ) : filteredContacts.length === 0 ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>No messages received yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Message</th>
                      <th>Received</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedContacts.map((item) => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td style={{ fontWeight: '600' }}>{item.name}</td>
                        <td>{item.email}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>{item.phone || '—'}</td>
                        <td style={{ maxWidth: '380px' }}>{item.message}</td>
                        <td style={{ whiteSpace: 'nowrap', color: '#64748b' }}>
                          {item.created_at ? new Date(item.created_at).toLocaleDateString() : '—'}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'contact',
                                id: item.id,
                                label: `message from ${item.name}`,
                              })
                            }
                            className="clay-btn clay-red"
                            style={{ padding: '6px 14px', fontSize: '13px' }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={safeContactPage}
              totalItems={filteredContacts.length}
              perPage={contactPerPage}
              onPageChange={setContactPage}
              onPerPageChange={(size) => {
                setContactPerPage(size);
                setContactPage(1);
              }}
            />
          </div>
        )}

        {/* TAB 4: SERVICES & PRICING */}
        {activeTab === 'services' && (
          <div className="panel-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <h2 style={{ fontSize: '20px', fontWeight: '700' }}>
                Services &amp; Pricing ({services.length})
              </h2>

              <button
                type="button"
                onClick={handleAddServiceClick}
                className="clay-btn clay-btn-primary"
                style={{ padding: '8px 16px', fontSize: '14px' }}
              >
                + Add New Service
              </button>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <input
                type="text"
                className="clay-input"
                style={{ flex: '1', minWidth: '220px' }}
                placeholder="Search service by title, category, or area..."
                value={serviceSearch}
                onChange={(e) => {
                  setServiceSearch(e.target.value);
                  setServicePage(1);
                }}
              />
              <select
                className="clay-input"
                style={{ width: '210px' }}
                value={serviceCategoryFilter}
                onChange={(e) => {
                  setServiceCategoryFilter(e.target.value);
                  setServicePage(1);
                }}
              >
                <option value="All">All Categories</option>
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {serviceMsg && (
              <p
                className="clay-mint"
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '16px',
                }}
              >
                ✓ {serviceMsg}
              </p>
            )}

            {loading ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>Loading services...</p>
            ) : filteredServices.length === 0 ? (
              <p style={{ color: '#64748b', padding: '16px 0' }}>No services found.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Service</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Duration</th>
                      <th>Areas</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedServices.map((srv) => (
                      <tr key={srv.id}>
                        <td>#{srv.id}</td>
                        <td style={{ fontWeight: '600' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <ServiceIcon category={srv.category} size={15} /> {srv.title}
                          </span>
                        </td>
                        <td>{srv.category}</td>
                        <td style={{ fontWeight: '700', color: '#0f172a' }}>₹{srv.price}</td>
                        <td>{srv.duration}</td>
                        <td>{srv.location}</td>
                        <td>
                          <span className={`badge-pill ${srv.is_active ? 'clay-mint' : 'clay-amber'}`}>
                            {srv.is_active ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => handleEditServiceClick(srv)}
                              className="clay-btn clay-btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              Edit / Price
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleServiceActive(srv)}
                              className={`clay-btn ${srv.is_active ? 'clay-amber' : 'clay-mint'}`}
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              {srv.is_active ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'service',
                                  id: srv.id,
                                  label: srv.title,
                                })
                              }
                              className="clay-btn clay-red"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={safeServicePage}
              totalItems={filteredServices.length}
              perPage={servicePerPage}
              onPageChange={setServicePage}
              onPerPageChange={(size) => {
                setServicePerPage(size);
                setServicePage(1);
              }}
            />
          </div>
        )}

        {/* TAB 5: BOOKINGS & 80/20 REVENUE */}
        {activeTab === 'bookings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="cards-grid-4">
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Total Bookings</p>
                <h2 style={{ fontSize: '24px' }}>{bookingSummary.total_bookings}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Escrow Held / Refunded</p>
                <h2 style={{ fontSize: '24px', color: '#4f46e5' }}>
                  ₹{bookingSummary.escrow_held}{' '}
                  <span style={{ fontSize: '14px', color: '#dc2626', fontWeight: '600' }}>
                    (/ ₹{bookingSummary.refunded_total} refunded)
                  </span>
                </h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>HomeCare Fees (20% + 10% Cancel)</p>
                <h2 style={{ fontSize: '24px', color: '#059669' }}>
                  ₹{(Number(bookingSummary.platform_commission_20 || 0) + Number(bookingSummary.cancellation_fees || 0)).toFixed(2)}
                </h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Worker Payouts (80%)</p>
                <h2 style={{ fontSize: '24px', color: '#0ea5e9' }}>₹{bookingSummary.worker_payouts_80}</h2>
              </div>
            </div>

            <div className="panel-card">
              <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>
                All Bookings ({bookings.length})
              </h2>

              {bookingMsg && (
                <p className="clay-mint" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '14px' }}>
                  ✓ {bookingMsg}
                </p>
              )}

              {loading ? (
                <p style={{ color: '#64748b' }}>Loading bookings...</p>
              ) : bookings.length === 0 ? (
                <p style={{ color: '#64748b' }}>No bookings created yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Service</th>
                        <th>Customer</th>
                        <th>Worker</th>
                        <th>Schedule</th>
                        <th>Split (Total / 20% / 80%)</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td>#{b.id}</td>
                          <td style={{ fontWeight: '600' }}>{b.service?.title}</td>
                          <td>
                            {b.customer?.name}{' '}
                            {b.customer_id === user?.id && (
                              <span style={{ fontSize: '11px', color: '#4f46e5', fontWeight: '700' }}>
                                (You)
                              </span>
                            )}
                          </td>
                          <td>{b.worker?.name}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{b.scheduled_date} • {b.scheduled_time}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <strong>₹{b.total_amount}</strong>{' '}
                            <span style={{ fontSize: '12px', color: '#64748b' }}>
                              {b.payment_status === 'refunded'
                                ? `(Refund ₹${b.refund_amount || b.total_amount}${b.cancellation_fee > 0 ? `, Fee ₹${b.cancellation_fee}` : ''})`
                                : `(₹${b.platform_fee} / ₹${b.worker_earning})`}
                            </span>
                          </td>
                          <td>
                            <span className="badge-pill clay-blue">{b.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {b.status === 'worker_completed' && b.payment_status === 'paid' && (
                                <button
                                  type="button"
                                  disabled={forcingBookingId === b.id}
                                  onClick={() => handleForceCompleteBooking(b.id)}
                                  className="clay-btn clay-mint"
                                  style={{ padding: '6px 12px', fontSize: '12px' }}
                                >
                                  {forcingBookingId === b.id ? '...' : 'Release 80%'}
                                </button>
                              )}
                              {b.payment_status === 'paid' && b.payout_status !== 'credited' ? (
                                <button
                                  type="button"
                                  disabled={forcingBookingId === b.id}
                                  onClick={() => handleRefundBooking(b.id)}
                                  className="clay-btn clay-red"
                                  style={{ padding: '6px 12px', fontSize: '12px' }}
                                >
                                  {forcingBookingId === b.id ? '...' : 'Refund'}
                                </button>
                              ) : (
                                <span style={{ fontSize: '12px', color: '#94a3b8' }}>—</span>
                              )}
                            </div>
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

        {/* TAB 6: WORKER WITHDRAWALS */}
        {activeTab === 'withdrawals' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="cards-grid-4">
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Total Requests</p>
                <h2 style={{ fontSize: '24px' }}>{withdrawalSummary.total_requests}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Pending Requests</p>
                <h2 style={{ fontSize: '24px', color: '#b45309' }}>{withdrawalSummary.pending_count}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Pending Amount</p>
                <h2 style={{ fontSize: '24px', color: '#4f46e5' }}>₹{withdrawalSummary.pending_amount}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Total Paid Out</p>
                <h2 style={{ fontSize: '24px', color: '#059669' }}>₹{withdrawalSummary.paid_total}</h2>
              </div>
            </div>

            <div className="panel-card">
              <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>
                Worker Withdrawal Requests ({withdrawals.length})
              </h2>

              {withdrawalMsg && (
                <p className="clay-mint" style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', marginBottom: '14px' }}>
                  ✓ {withdrawalMsg}
                </p>
              )}

              {loading ? (
                <p style={{ color: '#64748b' }}>Loading withdrawal requests...</p>
              ) : withdrawals.length === 0 ? (
                <p style={{ color: '#64748b' }}>No worker withdrawal requests yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Worker</th>
                        <th>Amount</th>
                        <th>Payout Details</th>
                        <th>Status</th>
                        <th>UTR / Note</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {withdrawals.map((w) => (
                        <tr key={w.id}>
                          <td>#{w.id}</td>
                          <td>
                            <div style={{ fontWeight: '600' }}>{w.worker?.name}</div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>{w.worker?.phone || w.worker?.email}</div>
                          </td>
                          <td style={{ fontWeight: '700', color: '#0f172a' }}>₹{w.amount}</td>
                          <td style={{ fontSize: '13px' }}>
                            {w.method === 'upi' ? (
                              <span><strong>UPI:</strong> {w.upi_id}</span>
                            ) : (
                              <div>
                                <div><strong>{w.account_holder_name}</strong></div>
                                <div>A/C: {w.account_number} • IFSC: {w.ifsc_code}</div>
                              </div>
                            )}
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
                              {w.status === 'paid' ? 'Paid' : w.status === 'rejected' ? 'Rejected' : 'Pending'}
                            </span>
                          </td>
                          <td style={{ fontSize: '13px', color: '#475569' }}>
                            {w.transaction_ref ? `UTR: ${w.transaction_ref}` : w.admin_note || '—'}
                          </td>
                          <td>
                            {w.status === 'pending' ? (
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenProcessModal(w, 'pay')}
                                  className="clay-btn clay-mint"
                                  style={{ padding: '6px 12px', fontSize: '12px' }}
                                >
                                  ✓ Mark Paid
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenProcessModal(w, 'reject')}
                                  className="clay-btn clay-red"
                                  style={{ padding: '6px 12px', fontSize: '12px' }}
                                >
                                  ✕ Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '12px', color: '#94a3b8' }}>—</span>
                            )}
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

        {/* TAB 7: TRANSACTIONS LEDGER */}
        {activeTab === 'transactions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="cards-grid-4">
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Gross Booking Payments</p>
                <h2 style={{ fontSize: '24px' }}>₹{grossCollected.toFixed(2)}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>HomeCare Total Profit</p>
                <h2 style={{ fontSize: '24px', color: '#059669' }}>₹{totalProfit.toFixed(2)}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Total Refunded</p>
                <h2 style={{ fontSize: '24px', color: '#dc2626' }}>₹{Number(bookingSummary.refunded_total || 0).toFixed(2)}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Worker Payouts (Paid)</p>
                <h2 style={{ fontSize: '24px', color: '#4f46e5' }}>₹{Number(withdrawalSummary.paid_total || 0).toFixed(2)}</h2>
              </div>
            </div>

            <div className="panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '700' }}>All Transactions ({filteredTransactions.length})</h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'payment', label: 'Payments' },
                    { key: 'refund', label: 'Refunds' },
                    { key: 'payout', label: 'Worker Payouts' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setTxFilter(tab.key)}
                      className={`clay-btn ${txFilter === tab.key ? 'clay-btn-primary' : 'clay-btn-secondary'}`}
                      style={{ padding: '6px 14px', fontSize: '13px' }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <input
                  type="text"
                  className="clay-input"
                  placeholder="Search transactions by customer, worker, service, or Stripe/UTR ID..."
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                />
              </div>

              {filteredTransactions.length === 0 ? (
                <p style={{ color: '#64748b' }}>No transactions match your filter.</p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Customer / Worker</th>
                        <th>Reference ID</th>
                        <th>Amount</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.map((tx) => (
                        <tr key={tx.uid}>
                          <td>
                            <span className={`badge-pill ${tx.badge}`}>{tx.label}</span>
                          </td>
                          <td style={{ fontWeight: '600' }}>{tx.party}</td>
                          <td style={{ fontSize: '12px', color: '#475569' }}>
                            <code>{tx.ref}</code>
                          </td>
                          <td style={{ fontWeight: '800', color: tx.sign === '+' ? '#059669' : '#dc2626', whiteSpace: 'nowrap' }}>
                            {tx.sign}₹{tx.amount.toFixed(2)}
                          </td>
                          <td style={{ whiteSpace: 'nowrap', color: '#64748b' }}>
                            {tx.date ? new Date(tx.date).toLocaleString() : '—'}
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

        {/* TAB 8: CUSTOMER REVIEWS */}
        {activeTab === 'reviews' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="cards-grid">
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Total Reviews</p>
                <h2 style={{ fontSize: '24px' }}>{ratedBookings.length}</h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>Average Platform Rating</p>
                <h2 style={{ fontSize: '24px', color: '#b45309' }}>
                  {avgRating ? `⭐ ${avgRating} / 5` : '—'}
                </h2>
              </div>
              <div className="panel-card">
                <p style={{ fontSize: '13px', color: '#64748b' }}>5-Star Reviews</p>
                <h2 style={{ fontSize: '24px', color: '#059669' }}>
                  {ratedBookings.filter((b) => b.rating === 5).length}
                </h2>
              </div>
            </div>

            <div className="panel-card">
              <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>
                Customer Reviews &amp; Ratings ({filteredReviews.length})
              </h2>

              <div style={{ marginBottom: '16px' }}>
                <input
                  type="text"
                  className="clay-input"
                  placeholder="Search reviews by worker, customer, service, or comment..."
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                />
              </div>

              {filteredReviews.length === 0 ? (
                <p style={{ color: '#64748b' }}>No customer reviews yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Booking #</th>
                        <th>Service</th>
                        <th>Worker</th>
                        <th>Customer</th>
                        <th>Rating</th>
                        <th>Review</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReviews.map((rev) => (
                        <tr key={rev.id}>
                          <td>#{rev.id}</td>
                          <td style={{ fontWeight: '600' }}>{rev.service?.title}</td>
                          <td>{rev.worker?.name}</td>
                          <td>{rev.customer?.name}</td>
                          <td style={{ whiteSpace: 'nowrap', fontWeight: '700', color: '#b45309' }}>
                            ⭐ {rev.rating} / 5
                          </td>
                          <td style={{ maxWidth: '320px' }}>{rev.review || '—'}</td>
                          <td style={{ whiteSpace: 'nowrap', color: '#64748b' }}>
                            {rev.completed_at ? new Date(rev.completed_at).toLocaleDateString() : '—'}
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

      {/* Edit / Review User Modal */}
      {editingUser && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '12px' }}>
              Edit / Review User #{editingUser.id}
            </h2>

            {(editingUser.city || editingUser.address) && (
              <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '12px', fontSize: '13px', color: '#475569', marginBottom: '14px' }}>
                <strong>Address:</strong> {editingUser.address || '—'} {editingUser.city ? `, ${editingUser.city}` : ''} {editingUser.pincode ? `- ${editingUser.pincode}` : ''}
              </div>
            )}

            {editingUser.role === 'worker' && (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '12px', marginBottom: '16px', fontSize: '13px', color: '#334155' }}>
                <strong style={{ display: 'block', marginBottom: '6px', fontSize: '14px' }}>
                  Worker Verification Details
                </strong>
                <div><strong>Categories:</strong> {(editingUser.categories || []).join(', ') || '—'}</div>
                <div><strong>Experience:</strong> {editingUser.experience_years || 0} years • <strong>Areas:</strong> {editingUser.service_location || '—'}</div>
                {editingUser.id_type && (
                  <div><strong>ID Type:</strong> {editingUser.id_type}</div>
                )}

                <div className="doc-grid">
                  {editingUser.profile_photo_url && (
                    <a href={editingUser.profile_photo_url} target="_blank" rel="noreferrer" className="doc-card">
                      <img src={editingUser.profile_photo_url} alt="Worker" />
                      <strong>Worker Photo ↗</strong>
                    </a>
                  )}
                  {editingUser.id_proof_url && (
                    <a href={editingUser.id_proof_url} target="_blank" rel="noreferrer" className="doc-card">
                      {editingUser.id_proof_url.endsWith('.pdf') ? (
                        <div style={{ padding: '22px 0', fontSize: '22px' }}>📄 PDF</div>
                      ) : (
                        <img src={editingUser.id_proof_url} alt="ID Front" />
                      )}
                      <strong>ID Front ↗</strong>
                    </a>
                  )}
                  {editingUser.id_proof_back_url && (
                    <a href={editingUser.id_proof_back_url} target="_blank" rel="noreferrer" className="doc-card">
                      {editingUser.id_proof_back_url.endsWith('.pdf') ? (
                        <div style={{ padding: '22px 0', fontSize: '22px' }}>📄 PDF</div>
                      ) : (
                        <img src={editingUser.id_proof_back_url} alt="ID Back" />
                      )}
                      <strong>ID Back ↗</strong>
                    </a>
                  )}
                  {editingUser.certificate_url && (
                    <a href={editingUser.certificate_url} target="_blank" rel="noreferrer" className="doc-card">
                      {editingUser.certificate_url.endsWith('.pdf') ? (
                        <div style={{ padding: '22px 0', fontSize: '22px' }}>📄 PDF</div>
                      ) : (
                        <img src={editingUser.certificate_url} alt="Certificate" />
                      )}
                      <strong>Certificate ↗</strong>
                    </a>
                  )}
                </div>
              </div>
            )}

            {editError && (
              <p
                className="clay-red"
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '14px',
                  marginBottom: '14px',
                }}
              >
                {editError}
              </p>
            )}

            <form onSubmit={handleUpdateSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  className="clay-input"
                  value={editForm.name}
                  onChange={handleEditChange}
                  required
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  className="clay-input"
                  value={editForm.email}
                  onChange={handleEditChange}
                  required
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  Phone
                </label>
                <input
                  type="text"
                  name="phone"
                  className="clay-input"
                  value={editForm.phone}
                  onChange={handleEditChange}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Role
                  </label>
                  {editingUser.role === 'worker' ? (
                    <input
                      type="text"
                      className="clay-input"
                      value="Worker"
                      disabled
                    />
                  ) : (
                    <select
                      name="role"
                      className="clay-input"
                      value={editForm.role}
                      onChange={handleEditChange}
                    >
                      <option value="customer">Customer</option>
                      <option value="admin">Admin</option>
                    </select>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Status
                  </label>
                  <select
                    name="status"
                    className="clay-input"
                    value={editForm.status}
                    onChange={handleEditChange}
                  >
                    <option value="active">
                      {editingUser.role === 'worker' ? 'Accepted (Verified)' : 'Active'}
                    </option>
                    <option value="pending">
                      {editingUser.role === 'worker' ? 'Pending Review' : 'Pending'}
                    </option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="clay-btn clay-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="clay-btn clay-btn-primary"
                >
                  {saving
                    ? 'Saving...'
                    : editingUser.role === 'worker'
                    ? 'Save Worker'
                    : 'Update User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '420px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '10px', color: '#b91c1c' }}>
              Confirm Delete
            </h2>
            <p style={{ color: '#475569', fontSize: '15px', marginBottom: '20px' }}>
              Are you sure you want to delete <strong>{deleteTarget.label}</strong>? This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="clay-btn clay-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="clay-btn clay-red"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {serviceModalOpen && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '14px' }}>
              {editingService ? `Edit Service #${editingService.id}` : 'Add New Service'}
            </h2>

            {serviceError && (
              <p
                className="clay-red"
                style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', marginBottom: '14px' }}
              >
                {serviceError}
              </p>
            )}

            <form onSubmit={handleServiceSave}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  Service Title *
                </label>
                <input
                  type="text"
                  className="clay-input"
                  value={serviceForm.title}
                  onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                  placeholder="e.g., Tap & Pipe Leak Repair"
                  required
                />
              </div>

              <div className="form-grid-2" style={{ marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Category *
                  </label>
                  <select
                    className="clay-input"
                    value={serviceForm.category}
                    onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                  >
                    {SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="clay-input"
                    value={serviceForm.price}
                    onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                    placeholder="e.g., 499"
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Duration *
                  </label>
                  <input
                    type="text"
                    className="clay-input"
                    value={serviceForm.duration}
                    onChange={(e) => setServiceForm({ ...serviceForm, duration: e.target.value })}
                    placeholder="e.g., 1 hr"
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Available Areas *
                  </label>
                  <input
                    type="text"
                    className="clay-input"
                    value={serviceForm.location}
                    onChange={(e) => setServiceForm({ ...serviceForm, location: e.target.value })}
                    placeholder="e.g., All City Zones"
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Icon Emoji
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    className="clay-input"
                    value={serviceForm.icon}
                    onChange={(e) => setServiceForm({ ...serviceForm, icon: e.target.value })}
                    placeholder="🔧"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    Card Color
                  </label>
                  <select
                    className="clay-input"
                    value={serviceForm.color_class}
                    onChange={(e) => setServiceForm({ ...serviceForm, color_class: e.target.value })}
                  >
                    <option value="clay-blue">Blue</option>
                    <option value="clay-amber">Amber</option>
                    <option value="clay-purple">Purple</option>
                    <option value="clay-mint">Mint</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  Short Description
                </label>
                <textarea
                  rows="2"
                  className="clay-input"
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                  placeholder="Describe what is included in this service..."
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '600', marginBottom: '18px' }}>
                <input
                  type="checkbox"
                  checked={serviceForm.is_active}
                  onChange={(e) => setServiceForm({ ...serviceForm, is_active: e.target.checked })}
                />
                Show on public Services page
              </label>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setServiceModalOpen(false)}
                  className="clay-btn clay-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingService}
                  className="clay-btn clay-btn-primary"
                >
                  {savingService ? 'Saving...' : editingService ? 'Update Service' : 'Add Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Process Withdrawal Modal */}
      {processModal && (
        <div className="modal-backdrop">
          <div className="clay-card" style={{ width: '100%', maxWidth: '460px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>
              {processModal.action === 'pay' ? 'Confirm Worker Payout' : 'Reject Withdrawal Request'}
            </h2>
            <p style={{ fontSize: '14px', color: '#475569', marginBottom: '14px' }}>
              Worker: <strong>{processModal.withdrawal.worker?.name}</strong> • Amount:{' '}
              <strong>₹{processModal.withdrawal.amount}</strong>
            </p>

            <form onSubmit={handleProcessWithdrawalSubmit}>
              {processModal.action === 'pay' && (
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                    UTR / Transaction Reference (Optional)
                  </label>
                  <input
                    type="text"
                    className="clay-input"
                    value={processForm.transaction_ref}
                    onChange={(e) => setProcessForm({ ...processForm, transaction_ref: e.target.value })}
                    placeholder="e.g., UTR123456789"
                  />
                </div>
              )}

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                  {processModal.action === 'pay' ? 'Admin Note (Optional)' : 'Reason for Rejection (Optional)'}
                </label>
                <input
                  type="text"
                  className="clay-input"
                  value={processForm.admin_note}
                  onChange={(e) => setProcessForm({ ...processForm, admin_note: e.target.value })}
                  placeholder={
                    processModal.action === 'pay'
                      ? 'e.g., Sent via UPI'
                      : 'e.g., Invalid UPI ID — please re-submit'
                  }
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setProcessModal(null)}
                  className="clay-btn clay-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingWithdrawal}
                  className={`clay-btn ${processModal.action === 'pay' ? 'clay-mint' : 'clay-red'}`}
                >
                  {processingWithdrawal
                    ? 'Processing...'
                    : processModal.action === 'pay'
                    ? '✓ Confirm Paid'
                    : '✕ Reject & Return to Wallet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
