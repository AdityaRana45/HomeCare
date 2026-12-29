import { Link } from 'react-router-dom';
import { FiHome, FiPhone } from 'react-icons/fi';
import Reveal from './Reveal';

function Footer() {
  return (
    <div className="footer-wrap">
      <Reveal>
        <footer
          className="clay-card clay-frame-soft"
          style={{
            width: '100%',
            padding: '36px 28px 20px',
            color: '#cbd5e1',
          }}
        >
        {/* Top Multi-Column Grid */}
        <div className="footer-grid">
          {/* Brand Column */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '18px',
                fontWeight: '800',
                color: '#ffffff',
                marginBottom: '10px',
              }}
            >
              <span
                className="clay-mint"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '15px',
                }}
              >
                <FiHome size={16} aria-hidden="true" />
              </span>
              <span>
                Home<span style={{ color: '#34d399' }}>Maintenance</span>
              </span>
            </div>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#cbd5e1' }}>
              Trusted professionals for plumbing, electrical work, painting, and home cleaning.
            </p>
          </div>

          {/* Services Column */}
          <div>
            <h4 style={{ color: '#ffffff', marginBottom: '10px', fontSize: '15px', fontWeight: '700' }}>
              Services
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
              <li><Link to="/services" className="nav-link-soft">Plumbing</Link></li>
              <li><Link to="/services" className="nav-link-soft">Electrical Work</Link></li>
              <li><Link to="/services" className="nav-link-soft">Carpentry &amp; Painting</Link></li>
              <li><Link to="/services" className="nav-link-soft">Cleaning &amp; Cooking</Link></li>
            </ul>
          </div>

          {/* Platform Column */}
          <div>
            <h4 style={{ color: '#ffffff', marginBottom: '10px', fontSize: '15px', fontWeight: '700' }}>
              Get Started
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
              <li><Link to="/services" className="nav-link-soft">Book a Service</Link></li>
              <li><Link to="/signup?role=worker" className="nav-link-soft">Join as a Worker</Link></li>
              <li><Link to="/login" className="nav-link-soft">Customer &amp; Worker Login</Link></li>
            </ul>
          </div>

          {/* Support Column */}
          <div>
            <h4 style={{ color: '#ffffff', marginBottom: '10px', fontSize: '15px', fontWeight: '700' }}>
              Support
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', color: '#cbd5e1' }}>
              <li>support@homemaintenance.test</li>
              <li>Mon – Sat: 8:00 AM – 8:00 PM</li>
              <li>Verified Workers • Online Payments</li>
              <li><Link to="/contact-us" className="nav-link-soft" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><FiPhone size={14} aria-hidden="true" /> Contact Us</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            paddingTop: '16px',
            textAlign: 'center',
            fontSize: '13px',
            color: '#cbd5e1',
          }}
        >
          © {new Date().getFullYear()} <strong style={{ color: '#ffffff' }}>HomeMaintenance</strong> – Trusted Home Services Platform. All rights reserved.
        </div>
        </footer>
      </Reveal>
    </div>
  );
}

export default Footer;
