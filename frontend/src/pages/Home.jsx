import { Link } from 'react-router-dom';
import { FiCheckCircle, FiCreditCard, FiShield, FiUsers } from 'react-icons/fi';
import HeroSection from '../components/HeroSection';
import TiltCard from '../components/TiltCard';
import KineticText from '../components/KineticText';
import Reveal from '../components/Reveal';
import ServiceIcon from '../components/ServiceIcon';

const steps = [
  {
    step: '01',
    title: 'Pick a Service',
    text: 'Choose the service you need and check clear prices upfront.',
    image: '/images/step-1.jpg',
  },
  {
    step: '02',
    title: 'Choose Date & Time',
    text: 'Pick a convenient time slot and enter your home address.',
    image: '/images/step-2.jpg',
  },
  {
    step: '03',
    title: 'Pay & Relax',
    text: 'Pay online after confirmation and let our verified worker handle it.',
    image: '/images/step-3.jpg',
  },
];

const services = [
  {
    id: 1,
    title: 'Plumbing',
    icon: '🔧',
    colorClass: 'clay-blue',
    description: 'Fix leaking taps, blocked pipes, and bathroom fittings easily.',
  },
  {
    id: 2,
    title: 'Electrical Work',
    icon: '⚡',
    colorClass: 'clay-amber',
    description: 'Safe repair for switches, wiring, fans, and home lights.',
  },
  {
    id: 3,
    title: 'Painting',
    icon: '🎨',
    colorClass: 'clay-rose',
    description: 'Neat wall painting for rooms, ceilings, and home exteriors.',
  },
  {
    id: 4,
    title: 'Home Cleaning',
    icon: '🧹',
    colorClass: 'clay-mint',
    description: 'Deep cleaning for your kitchen, bathrooms, and living areas.',
  },
  {
    id: 5,
    title: 'Carpentry',
    icon: '🔨',
    colorClass: 'clay-amber',
    description: 'Repair doors, locks, cabinets, and assemble wooden furniture.',
  },
  {
    id: 6,
    title: 'AC & Appliance Repair',
    icon: '❄️',
    colorClass: 'clay-blue',
    description: 'Quick service for ACs, fridges, washing machines, and more.',
  },
  {
    id: 7,
    title: 'Home Cooking',
    icon: '🍳',
    colorClass: 'clay-orange',
    description: 'Book verified home cooks for daily meals and family dinners.',
  },
  {
    id: 8,
    title: 'Pest Control',
    icon: '🛡️',
    colorClass: 'clay-mint',
    description: 'Safe home treatment to keep bugs, ants, and termites away.',
  },
];

function Home() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
      {/* 1. Animated Split Hero Section (renders immediately with zero delay) */}
      <HeroSection />

      {/* 2. How It Works (slides up on scroll) */}
      <section>
        <Reveal>
          <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '18px' }}>
            How HomeMaintenance Works
          </h2>
        </Reveal>

        <div className="cards-grid">
          {steps.map((item, index) => (
            <Reveal key={item.step} delay={index * 100}>
              <div
                className="clay-card clay-card-hover"
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span
                    className="clay-mint"
                    style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: '10px',
                      fontSize: '13px',
                      fontWeight: '700',
                      marginBottom: '10px',
                    }}
                  >
                    Step {item.step}
                  </span>
                  <h3 style={{ fontSize: '17px', fontWeight: '700', marginBottom: '6px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '14px', color: '#475569' }}>{item.text}</p>
                </div>

                <div
                  style={{
                    width: '124px',
                    height: '114px',
                    overflow: 'hidden',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '14px',
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      transform: 'scale(1.22)',
                      mixBlendMode: 'multiply',
                    }}
                  />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. Popular Service Categories (slides up on scroll) */}
      <section>
        <Reveal>
          <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '18px' }}>
            Popular Service Categories
          </h2>
        </Reveal>

        <div className="cards-grid-4">
          {services.map((service, index) => (
            <Reveal key={service.id} delay={(index % 4) * 90}>
              <TiltCard style={{ height: '100%' }}>
                <div
                  className={`${service.colorClass} service-icon`}
                  style={{
                    width: '54px',
                    height: '54px',
                    borderRadius: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '26px',
                    marginBottom: '16px',
                  }}
                >
                  <ServiceIcon category={service.title} size={24} />
                </div>

                <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '6px' }}>
                  <KineticText
                    text={service.title}
                    duration={700}
                    delay={index * 60}
                    spread={22}
                    replayOnHover
                    seed={100 + service.id}
                  />
                </h3>
                <p style={{ fontSize: '14px', color: '#475569', marginBottom: '14px' }}>
                  {service.description}
                </p>

                <Link
                  to="/services"
                  style={{ fontSize: '14px', fontWeight: '600', color: '#059669' }}
                >
                  View Details <span className="card-arrow">→</span>
                </Link>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 4. About HomeCare Split Card with Team Illustration */}
      <section>
        <Reveal>
          <div
            className="clay-card"
            style={{
              padding: '32px 30px',
              background: 'linear-gradient(135deg, #f3faf5 0%, #e9f5ee 55%, #f7f3e6 100%)',
              border: '1px solid #cce2d3',
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                alignItems: 'center',
                gap: '28px',
              }}
            >
              {/* Left: Story & Yellow/Green Trust Highlights */}
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '5px 14px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: '800',
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: '#ffffff',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    boxShadow: '0 6px 14px rgba(5, 150, 105, 0.25)',
                    marginBottom: '14px',
                  }}
                >
                  About Us
                </span>

                <h2 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '10px', lineHeight: '1.22', color: '#0f172a' }}>
                  Reliable Home Care,{' '}
                  <span style={{ color: '#059669' }}>Built Around Trust</span>
                </h2>

                <p style={{ fontSize: '15px', color: '#475569', lineHeight: '1.65', marginBottom: '16px' }}>
                  HomeMaintenance connects families with verified local professionals across plumbing,
                  electrical repairs, cleaning, carpentry, painting, and appliances — with upfront
                  pricing and safe Escrow protection.
                </p>

                {/* Short Separate-Color Trust Pills */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span
                    className="clay-blue"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '12.5px',
                      fontWeight: '700',
                    }}
                  >
                    <FiShield size={14} aria-hidden="true" /> ID-Verified Workers
                  </span>
                  <span
                    className="clay-mint"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '12.5px',
                      fontWeight: '700',
                    }}
                  >
                    <FiCheckCircle size={14} aria-hidden="true" /> Safe Escrow Pay
                  </span>
                  <span
                    className="clay-amber"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '12.5px',
                      fontWeight: '700',
                    }}
                  >
                    <FiUsers size={14} aria-hidden="true" /> Clear Fixed Pricing
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      background: '#ffedd5',
                      color: '#c2410c',
                      border: '1px solid #fed7aa',
                    }}
                  >
                    <FiCreditCard size={14} aria-hidden="true" /> Online Payment
                  </span>
                </div>
              </div>

              {/* Right: Custom Generated Team Illustration */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <img
                  src="/images/about-team.jpg"
                  alt="Verified HomeMaintenance professionals team"
                  style={{
                    width: '100%',
                    maxWidth: '450px',
                    height: 'auto',
                    borderRadius: '20px',
                    objectFit: 'contain',
                    mixBlendMode: 'multiply',
                  }}
                />
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

export default Home;
