import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiCheck, FiClock, FiMapPin } from 'react-icons/fi';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import useAutoRefresh from '../hooks/useAutoRefresh';
import TiltCard from '../components/TiltCard';
import Reveal from '../components/Reveal';
import ServiceIcon from '../components/ServiceIcon';
import Pagination from '../components/Pagination';
import WavingBuddy from '../components/WavingBuddy';

const categories = [
  'All',
  'Plumbing',
  'Electrical Work',
  'Painting',
  'Home Cleaning',
  'Carpentry',
  'AC & Appliance Repair',
  'Home Cooking',
  'Pest Control',
];

function Services() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelledMsg] = useState(() =>
    searchParams.get('payment') === 'cancelled'
      ? 'Stripe payment was cancelled. No booking was created.'
      : ''
  );
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(12);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await api.get('/services');
        setServices(res.data.services || []);
      } catch {
        setError('Could not load services right now. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  // Keep service prices and visibility updated live
  useAutoRefresh(async () => {
    const res = await api.get('/services');
    if (res.data?.services) {
      setServices(res.data.services);
    }
  }, 10000);

  useEffect(() => {
    if (searchParams.get('payment') === 'cancelled') {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleBookClick = (service) => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (!['customer', 'admin'].includes(user.role)) {
      setError('Workers cannot book a service. Please login as a Customer or Admin.');
      return;
    }

    navigate(`/book/${service.id}`);
  };

  const filteredServices = services.filter((service) => {
    const matchesCategory =
      selectedCategory === 'All' || service.category === selectedCategory;

    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      service.title.toLowerCase().includes(query) ||
      service.location.toLowerCase().includes(query) ||
      service.category.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  const safePage = Math.min(currentPage, Math.max(1, Math.ceil(filteredServices.length / perPage)));
  const paginatedServices = filteredServices.slice(
    (safePage - 1) * perPage,
    safePage * perPage
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header + Search + Category Filter */}
      <Reveal>
        <section className="clay-card services-hero-card">
          <h1
            style={{
              fontSize: '28px',
              fontWeight: '800',
              marginBottom: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <span>Explore HomeMaintenance Services</span>
            <WavingBuddy inline size={68} tool="hammer" />
          </h1>
          <p style={{ color: '#475569', marginBottom: '20px', fontSize: '15px' }}>
            Pick a service below, choose a verified worker on the booking page, and pay safely into HomeMaintenance Escrow.
          </p>

          <div style={{ marginBottom: '16px' }}>
            <input
              type="text"
              className="clay-input"
              placeholder="Search by service or area (e.g., Carpentry, Cooking, Downtown)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setCurrentPage(1);
                }}
                className={`clay-btn ${
                  selectedCategory === category ? 'clay-btn-primary' : 'clay-btn-secondary'
                }`}
                style={{ padding: '8px 16px', fontSize: '14px' }}
              >
                {category}
              </button>
            ))}
          </div>
        </section>
      </Reveal>

      {cancelledMsg && (
        <div className="clay-card clay-amber" style={{ textAlign: 'center', fontWeight: '600' }}>
          {cancelledMsg}
        </div>
      )}

      {error && (
        <div className="clay-card clay-red" style={{ textAlign: 'center', fontWeight: '600' }}>
          {error}
        </div>
      )}

      {/* Services Grid */}
      {loading ? (
        <div className="clay-card" style={{ textAlign: 'center', color: '#64748b' }}>
          Loading services...
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="clay-card" style={{ textAlign: 'center', color: '#64748b' }}>
          No services match &ldquo;{searchQuery}&rdquo;. Try another keyword or category.
        </div>
      ) : (
        <>
          <div className="cards-grid">
            {paginatedServices.map((service, index) => {
            const colorClass = service.color_class || 'clay-blue';

            return (
              <Reveal key={service.id} delay={(index % 4) * 70}>
                <TiltCard style={{ height: '100%' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '14px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div
                      className={`${colorClass} service-icon`}
                      style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '24px',
                      }}
                    >
                      <ServiceIcon category={service.category} size={22} />
                    </div>

                    <span
                      className={colorClass}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: '700',
                      }}
                    >
                      {service.category}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '6px' }}>
                    {service.title}
                  </h3>
                  <p style={{ fontSize: '14px', color: '#475569', marginBottom: '12px' }}>
                    {service.description}
                  </p>

                  <div
                    style={{
                      fontSize: '13px',
                      color: '#64748b',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      marginBottom: '16px',
                    }}
                  >
                    <span style={{ color: '#059669', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <FiCheck size={13} aria-hidden="true" /> Verified Workers
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <FiMapPin size={13} aria-hidden="true" /> {service.location}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <FiClock size={13} aria-hidden="true" /> Takes about {service.duration}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderTop: '1px solid #e2e8f0',
                      paddingTop: '12px',
                    }}
                  >
                    <strong style={{ fontSize: '18px', color: '#0f172a' }}>
                      ₹{service.price}
                    </strong>
                    <button
                      type="button"
                      onClick={() => handleBookClick(service)}
                      className="clay-btn clay-btn-primary"
                      style={{ padding: '8px 14px', fontSize: '13px' }}
                    >
                      Book Now <span className="card-arrow">→</span>
                    </button>
                  </div>
                </TiltCard>
              </Reveal>
            );
          })}
          </div>

          <div className="clay-card" style={{ padding: '14px 20px' }}>
            <Pagination
              currentPage={safePage}
              totalItems={filteredServices.length}
              perPage={perPage}
              perPageOptions={[6, 9, 12, 18]}
              onPageChange={(page) => {
                setCurrentPage(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPerPageChange={(nextPerPage) => {
                setPerPage(nextPerPage);
                setCurrentPage(1);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default Services;
