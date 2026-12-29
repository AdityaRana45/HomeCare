import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import KineticText from './KineticText';

const photoSets = [
  {
    name: 'Home Repairs',
    items: [
      { id: 'plumbing', src: '/images/plumbing.png', label: 'Plumbing' },
      { id: 'electrical', src: '/images/electrical.jpg', label: 'Electrical' },
      { id: 'painting', src: '/images/painting.png', label: 'Painting' },
      { id: 'cleaning', src: '/images/cleaning.jpg', label: 'Cleaning' },
    ],
  },
  {
    name: 'Home & Lifestyle',
    items: [
      { id: 'carpentry', src: '/images/carpentry.jpg', label: 'Carpentry' },
      { id: 'ac', src: '/images/ac-repair.jpg', label: 'AC & Appliances' },
      { id: 'cooking', src: '/images/cooking.jpg', label: 'Home Cooking' },
      { id: 'pest', src: '/images/pest-control.jpg', label: 'Pest Control' },
    ],
  },
];

function HeroSection() {
  const [activeSet, setActiveSet] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveSet((prev) => (prev === 0 ? 1 : 0));
    }, 3500);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section className="clay-card hero-card">
      <div className="hero-split">
        {/* Left Side: Simple, Clear Value & Actions */}
        <div className="hero-left">
          <span
            className="clay-mint"
            style={{
              display: 'inline-block',
              padding: '6px 16px',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: '700',
              marginBottom: '16px',
            }}
          >
            Trusted Home Maintenance Platform
          </span>

          <h1 className="hero-title">
            <KineticText text="Reliable Home Services, Booked in Minutes" duration={950} spread={44} />
          </h1>

          <p style={{ color: '#475569', fontSize: '16px', marginBottom: '24px', maxWidth: '560px' }}>
            Book trusted workers for plumbing, electrical, painting, cleaning, carpentry,
            AC repair, home cooking, and pest control — with clear prices and safe online payment.
          </p>

          <div className="hero-actions">
            <Link to="/services" className="clay-btn clay-btn-primary">
              Browse Services
            </Link>
            <Link to="/signup?role=worker" className="clay-btn clay-btn-secondary">
              Join as a Worker
            </Link>
          </div>

          <div className="hero-trust">
            <span className="hero-trust-pill">
              <span style={{ color: '#10b981' }}>✓</span> Verified Workers
            </span>
            <span className="hero-trust-pill">
              <span style={{ color: '#2563eb' }}>✓</span> Clear Pricing
            </span>
            <span className="hero-trust-pill">
              <span style={{ color: '#d97706' }}>✓</span> Safe Online Pay
            </span>
          </div>
        </div>

        {/* Right Side: Animated 2x2 Photo Grid (cycles between all 8 services) */}
        <div
          className="hero-gallery-wrap"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="hero-gallery">
            {[0, 1, 2, 3].map((slotIndex) => (
              <Link
                key={slotIndex}
                to="/services"
                className="hero-img-card"
              >
                {photoSets.map((set, setIdx) => {
                  const item = set.items[slotIndex];
                  const isActive = activeSet === setIdx;
                  return (
                    <div
                      key={item.id}
                      className={`hero-img-layer ${isActive ? 'active' : ''}`}
                    >
                      <img
                        src={item.src}
                        alt={item.label}
                        loading={setIdx === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                      <span className="hero-img-label">{item.label}</span>
                    </div>
                  );
                })}
              </Link>
            ))}
          </div>

          <div className="hero-gallery-tabs">
            {photoSets.map((set, idx) => (
              <button
                key={set.name}
                type="button"
                onClick={() => setActiveSet(idx)}
                className={`hero-tab-btn ${activeSet === idx ? 'active' : ''}`}
              >
                {set.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
