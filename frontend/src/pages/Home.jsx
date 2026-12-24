import { Link } from 'react-router-dom';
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
  },
  {
    step: '02',
    title: 'Choose Date & Time',
    text: 'Pick a convenient time slot and enter your home address.',
  },
  {
    step: '03',
    title: 'Pay & Relax',
    text: 'Pay online after confirmation and let our verified worker handle it.',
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
    colorClass: 'clay-purple',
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
    colorClass: 'clay-purple',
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
      {/* 1. Animated Split Hero Section */}
      <Reveal>
        <HeroSection />
      </Reveal>

      {/* 2. How It Works (slides up on scroll) */}
      <section>
        <Reveal>
          <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '18px' }}>
            How HomeCare Works
          </h2>
        </Reveal>

        <div className="cards-grid">
          {steps.map((item, index) => (
            <Reveal key={item.step} delay={index * 100}>
              <div className="clay-card clay-card-hover" style={{ height: '100%' }}>
                <span
                  className="clay-blue"
                  style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: '700',
                    marginBottom: '12px',
                  }}
                >
                  Step {item.step}
                </span>
                <h3 style={{ fontSize: '17px', fontWeight: '700', marginBottom: '6px' }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: '14px', color: '#475569' }}>{item.text}</p>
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
                  style={{ fontSize: '14px', fontWeight: '600', color: '#4f46e5' }}
                >
                  View Details <span className="card-arrow">→</span>
                </Link>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;
