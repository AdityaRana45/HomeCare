import { useState } from 'react';
import api from '../api/axios';

function ContactUs() {
  // 1. State to store form inputs
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 2. Updates the matching input field
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // 3. Runs when the user clicks "Send Message"
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSent(false);
    setError('');
    setLoading(true);

    try {
      await api.post('/contact-us', formData);
      setSent(true);
      setFormData({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setError(firstError || err.response?.data?.message || err.message || 'Failed to send message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="clay-card" style={{ maxWidth: '520px', margin: '24px auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <span
          className="clay-blue"
          style={{
            display: 'inline-flex',
            width: '48px',
            height: '48px',
            borderRadius: '16px',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            marginBottom: '12px',
          }}
        >
          📞
        </span>
        <h1 style={{ fontSize: '26px', fontWeight: '800' }}>Contact Us</h1>
        <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
          Have a question or need help with a booking? Send us a message.
        </p>
      </div>

      {/* Shows only after submitting the form */}
      {sent && (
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
          ✓ Thank you! Your message has been received.
        </p>
      )}

      {/* Shows if an API or validation error happens */}
      {error && (
        <p
          style={{
            background: '#fee2e2',
            color: '#b91c1c',
            padding: '10px 14px',
            borderRadius: '12px',
            fontSize: '14px',
            marginBottom: '16px',
          }}
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
            Your Name <span className="req-star">*</span>
          </label>
          <input
            type="text"
            name="name"
            className="clay-input"
            placeholder="Enter your name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
            Email <span className="req-star">*</span>
          </label>
          <input
            type="email"
            name="email"
            className="clay-input"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
            Phone Number <span className="req-star">*</span>
          </label>
          <input
            type="tel"
            name="phone"
            maxLength={20}
            className="clay-input"
            placeholder="Enter your phone number"
            value={formData.phone}
            onChange={handleChange}
            required
          />
        </div>

        <div style={{ marginBottom: '18px' }}>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
            Message <span className="req-star">*</span>
          </label>
          <textarea
            name="message"
            rows="4"
            maxLength={255}
            className="clay-input"
            placeholder="Write your question here..."
            value={formData.message}
            onChange={handleChange}
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="clay-btn clay-btn-primary"
          style={{ width: '100%' }}
        >
          {loading ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

export default ContactUs;
