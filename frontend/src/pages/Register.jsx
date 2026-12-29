import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatIcon from '../components/StatIcon';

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

const ID_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Driving License',
  'Passport',
  'Voter ID',
];

const Req = () => <span className="req-star">*</span>;

function Register() {
  const [searchParams, setSearchParams] = useSearchParams();
  const role = searchParams.get('role') === 'worker' ? 'worker' : 'customer';

  // For workers: Step 1 = Basic Info, Step 2 = Work Details & Documents
  const [workerStep, setWorkerStep] = useState(1);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    address: '',
    pincode: '',
    password: '',
    password_confirmation: '',
    experience_years: '',
    service_location: '',
    bio: '',
    id_type: 'Aadhaar Card',
    terms_accepted: false,
  });

  const [selectedCategories, setSelectedCategories] = useState([]);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [idProof, setIdProof] = useState(null);
  const [idPreview, setIdPreview] = useState('');
  const [idProofBack, setIdProofBack] = useState(null);
  const [idBackPreview, setIdBackPreview] = useState('');
  const [certificate, setCertificate] = useState(null);
  const [certPreview, setCertPreview] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { saveAuth } = useAuth();
  const navigate = useNavigate();

  // Live password rule checks
  const hasMinLen = formData.password.length >= 6;
  const hasUpper = /[A-Z]/.test(formData.password);
  const hasNumber = /\d/.test(formData.password);
  const hasSpecial = /[^A-Za-z0-9]/.test(formData.password);
  const isStrongPassword = hasMinLen && hasUpper && hasNumber && hasSpecial;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const selectRole = (selectedRole) => {
    setSearchParams({ role: selectedRole });
    setWorkerStep(1);
    setError('');
  };

  const toggleCategory = (category) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter((item) => item !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  const handleFileChange = (e, setFile, setPreview) => {
    const file = e.target.files?.[0] || null;
    setFile(file);
    if (file && file.type.startsWith('image/')) {
      setPreview(URL.createObjectURL(file));
    } else {
      setPreview('');
    }
  };

  const validateStep1 = () => {
    if (formData.name.trim().length < 2) {
      return 'Please enter your full name (at least 2 letters).';
    }
    if (!/^[0-9+\-\s]{10,15}$/.test(formData.phone.trim())) {
      return 'Please enter a valid mobile number (10 to 15 digits).';
    }
    if (formData.city.trim().length < 2) {
      return 'Please enter your city or area.';
    }
    if (!/^[0-9A-Za-z\s-]{4,10}$/.test(formData.pincode.trim())) {
      return 'Please enter a valid pincode (4 to 10 characters).';
    }
    if (formData.address.trim().length < 5) {
      return 'Please enter your full home address.';
    }
    if (!isStrongPassword) {
      return 'Password must have at least 6 characters, 1 capital letter, 1 number, and 1 special character.';
    }
    if (formData.password !== formData.password_confirmation) {
      return 'Passwords do not match.';
    }
    return '';
  };

  // Validate Step 1 before advancing Worker to Step 2
  const handleNextStep = (e) => {
    e.preventDefault();
    const errMsg = validateStep1();
    if (errMsg) {
      setError(errMsg);
      return;
    }
    setError('');
    setWorkerStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const step1Err = validateStep1();
    if (step1Err) {
      setError(step1Err);
      return;
    }

    if (!formData.terms_accepted) {
      setError('Please tick the box to accept the terms.');
      return;
    }

    if (role === 'worker') {
      if (selectedCategories.length === 0) {
        setError('Please pick at least one work type you can do.');
        return;
      }
      if (!profilePhoto || !idProof || !idProofBack || !certificate) {
        setError('Please upload your Photo, ID Card (Front & Back), and Work Experience Certificate.');
        return;
      }
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('name', formData.name.trim());
      payload.append('email', formData.email.trim());
      payload.append('phone', formData.phone.trim());
      payload.append('city', formData.city.trim());
      payload.append('address', formData.address.trim());
      payload.append('pincode', formData.pincode.trim());
      payload.append('role', role);
      payload.append('password', formData.password);
      payload.append('password_confirmation', formData.password_confirmation);
      payload.append('terms_accepted', formData.terms_accepted ? '1' : '0');

      if (role === 'worker') {
        selectedCategories.forEach((cat) => payload.append('categories[]', cat));
        payload.append('experience_years', formData.experience_years);
        payload.append('service_location', formData.service_location.trim());
        payload.append('bio', formData.bio.trim());
        payload.append('id_type', formData.id_type);
        payload.append('profile_photo', profilePhoto);
        payload.append('id_proof', idProof);
        payload.append('id_proof_back', idProofBack);
        payload.append('certificate', certificate);
      }

      const response = await api.post('/register', payload);
      const { user, token } = response.data;
      saveAuth(user, token);
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0][0] : null;
      setError(firstError || err.response?.data?.message || err.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontWeight: '600',
    fontSize: '14px',
  };

  const showStep1Fields = role === 'customer' || workerStep === 1;
  const showWorkerStep2 = role === 'worker' && workerStep === 2;

  return (
    <div className="clay-card" style={{ maxWidth: '620px', margin: '24px auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <span
          className="clay-mint"
          style={{
            display: 'inline-flex',
            width: '54px',
            height: '54px',
            borderRadius: '16px',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '12px',
          }}
        >
          <StatIcon type="account" />
        </span>
        <h2 style={{ fontSize: '24px', fontWeight: '800' }}>Create Your Account</h2>
        <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
          Choose what you want to do on HomeMaintenance (<Req /> required)
        </p>
      </div>

      {/* Simple 2-Option Choice Cards */}
      <div className="role-choice-grid">
        <button
          type="button"
          onClick={() => selectRole('customer')}
          className={`role-choice-card ${role === 'customer' ? 'active' : ''}`}
        >
          {role === 'customer' && <span className="role-check-badge">✓</span>}
          <div className="role-choice-icon clay-blue">
            <StatIcon type="customers" />
          </div>
          <div style={{ fontWeight: '800', fontSize: '15px', color: '#1e293b', marginBottom: '4px' }}>
            I Need Home Services
          </div>
          <div style={{ fontSize: '13px', color: '#475569' }}>
            Customer account — Book a plumber, electrician, cleaner, or cook for your home.
          </div>
        </button>

        <button
          type="button"
          onClick={() => selectRole('worker')}
          className={`role-choice-card ${role === 'worker' ? 'active' : ''}`}
        >
          {role === 'worker' && <span className="role-check-badge">✓</span>}
          <div className="role-choice-icon clay-mint">
            <StatIcon type="workers" />
          </div>
          <div style={{ fontWeight: '800', fontSize: '15px', color: '#1e293b', marginBottom: '4px' }}>
            I Want to Work &amp; Earn
          </div>
          <div style={{ fontSize: '13px', color: '#475569' }}>
            Worker account — Offer your skills, get verified by Admin, and take jobs.
          </div>
        </button>
      </div>

      {/* 2-Step Indicator for Workers */}
      {role === 'worker' && (
        <div className="step-pills">
          <div className={`step-pill ${workerStep === 1 ? 'active' : 'done'}`}>
            {workerStep > 1 ? '✓ ' : '1. '}Basic Details
          </div>
          <div className={`step-pill ${workerStep === 2 ? 'active' : ''}`}>
            2. Work Details &amp; Documents
          </div>
        </div>
      )}

      {error && (
        <p
          className="clay-red"
          style={{
            padding: '10px 14px',
            borderRadius: '12px',
            fontSize: '14px',
            marginBottom: '16px',
          }}
        >
          {error}
        </p>
      )}

      <form onSubmit={role === 'worker' && workerStep === 1 ? handleNextStep : handleSubmit}>
        {/* STEP 1: Basic Info & Password (kept mounted so Step 2 files are never lost on Back) */}
        <div style={{ display: showStep1Fields ? 'block' : 'none' }}>
          <div className="form-grid-2" style={{ marginBottom: '14px' }}>
            <div>
              <label style={labelStyle}>
                Your Full Name <Req />
              </label>
              <input
                type="text"
                name="name"
                className="clay-input"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required={showStep1Fields}
              />
            </div>

            <div>
              <label style={labelStyle}>
                Mobile / Phone Number <Req />
              </label>
              <input
                type="tel"
                name="phone"
                maxLength={15}
                className="clay-input"
                placeholder="10-digit mobile number"
                value={formData.phone}
                onChange={handleChange}
                required={showStep1Fields}
              />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>
              Email Address <Req />
            </label>
            <input
              type="email"
              name="email"
              className="clay-input"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required={showStep1Fields}
            />
          </div>

          <div className="form-grid-2" style={{ marginBottom: '14px' }}>
            <div>
              <label style={labelStyle}>
                City / Area <Req />
              </label>
              <input
                type="text"
                name="city"
                className="clay-input"
                placeholder="e.g., Mumbai, Delhi"
                value={formData.city}
                onChange={handleChange}
                required={showStep1Fields}
              />
            </div>

            <div>
              <label style={labelStyle}>
                Pincode <Req />
              </label>
              <input
                type="text"
                name="pincode"
                maxLength={10}
                className="clay-input"
                placeholder="e.g., 400001"
                value={formData.pincode}
                onChange={handleChange}
                required={showStep1Fields}
              />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>
              Full Home Address <Req />
            </label>
            <input
              type="text"
              name="address"
              className="clay-input"
              placeholder="House No., Building, Street name"
              value={formData.address}
              onChange={handleChange}
              required={showStep1Fields}
            />
          </div>

          <div style={{ marginBottom: '18px' }}>
            <div className="form-grid-2">
              <div>
                <label style={labelStyle}>
                  Create Password <Req />
                </label>
                <div className="password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="clay-input"
                    placeholder="e.g., Home@123"
                    value={formData.password}
                    onChange={handleChange}
                    required={showStep1Fields}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-toggle"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div>
                <label style={labelStyle}>
                  Type Password Again <Req />
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password_confirmation"
                  className="clay-input"
                  placeholder="Re-enter password"
                  value={formData.password_confirmation}
                  onChange={handleChange}
                  required={showStep1Fields}
                />
              </div>
            </div>

            {/* Live Password Strength Checklist */}
            <div className="pw-rules">
              <span className={`pw-rule ${hasMinLen ? 'ok' : ''}`}>
                {hasMinLen ? '✓' : '○'} 6+ characters
              </span>
              <span className={`pw-rule ${hasUpper ? 'ok' : ''}`}>
                {hasUpper ? '✓' : '○'} 1 Capital letter (A–Z)
              </span>
              <span className={`pw-rule ${hasNumber ? 'ok' : ''}`}>
                {hasNumber ? '✓' : '○'} 1 Number (0–9)
              </span>
              <span className={`pw-rule ${hasSpecial ? 'ok' : ''}`}>
                {hasSpecial ? '✓' : '○'} 1 Special char (@, #, $, !...)
              </span>
            </div>
          </div>

          {role === 'worker' && (
            <button type="submit" className="clay-btn clay-btn-primary" style={{ width: '100%' }}>
              Next: Work Details &amp; Documents →
            </button>
          )}
        </div>

        {/* STEP 2 FOR WORKER: Kept mounted so uploaded files stay intact when going Back */}
        <div
          style={{
            display: showWorkerStep2 ? 'block' : 'none',
            border: '1px solid #cbd5e1',
            borderRadius: '18px',
            padding: '18px',
            background: '#f8fafc',
            marginBottom: '18px',
          }}
        >
          <p
            className="clay-amber"
            style={{
              padding: '10px 14px',
              borderRadius: '14px',
              fontSize: '13px',
              fontWeight: '600',
              marginBottom: '16px',
            }}
          >
            Step 2 of 2: Fill your work details &amp; upload documents for Admin verification.
          </p>

          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>
              What work can you do? (Pick one or more) <Req />
            </label>
            <div className="category-chips">
              {SERVICE_CATEGORIES.map((cat) => {
                const selected = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`chip-btn ${selected ? 'selected' : ''}`}
                  >
                    {selected ? '✓ ' : ''}
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-grid-2" style={{ marginBottom: '14px' }}>
            <div>
              <label style={labelStyle}>
                How many years of work experience? <Req />
              </label>
              <input
                type="number"
                name="experience_years"
                min="0"
                max="60"
                className="clay-input"
                placeholder="e.g., 5"
                value={formData.experience_years}
                onChange={handleChange}
                required={showWorkerStep2}
              />
            </div>

            <div>
              <label style={labelStyle}>
                Which areas can you visit? <Req />
              </label>
              <input
                type="text"
                name="service_location"
                className="clay-input"
                placeholder="e.g., Andheri, Bandra"
                value={formData.service_location}
                onChange={handleChange}
                required={showWorkerStep2}
              />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>Tell us about your work (Optional)</label>
            <textarea
              name="bio"
              rows="2"
              className="clay-input"
              placeholder="Write a few lines about your skills..."
              value={formData.bio}
              onChange={handleChange}
            />
          </div>

          {/* 1. Worker Profile Photo */}
          <div className="upload-box" style={{ marginBottom: '12px' }}>
            <label style={labelStyle}>
              1. Upload Your Clear Photo (JPG / PNG) <Req />
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              onChange={(e) => handleFileChange(e, setProfilePhoto, setPhotoPreview)}
            />
            {photoPreview && <img src={photoPreview} alt="Worker preview" className="preview-img" />}
            {profilePhoto && (
              <p style={{ fontSize: '12px', color: '#047857', fontWeight: '600', marginTop: '6px' }}>
                ✓ Selected: {profilePhoto.name}
              </p>
            )}
          </div>

          {/* 2. Government ID Proof (Front & Back) */}
          <div className="upload-box" style={{ marginBottom: '12px' }}>
            <div style={{ marginBottom: '12px' }}>
              <label style={labelStyle}>
                2. Select ID Card Type <Req />
              </label>
              <select
                name="id_type"
                value={formData.id_type}
                onChange={handleChange}
                className="clay-input"
              >
                {ID_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid-2">
              <div>
                <label style={labelStyle}>
                  Front of ID Card (Photo / PDF) <Req />
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,.pdf"
                  onChange={(e) => handleFileChange(e, setIdProof, setIdPreview)}
                />
                {idPreview && <img src={idPreview} alt="ID front preview" className="preview-img" />}
                {idProof && (
                  <p style={{ fontSize: '12px', color: '#047857', fontWeight: '600', marginTop: '6px' }}>
                    ✓ Front: {idProof.name}
                  </p>
                )}
              </div>

              <div>
                <label style={labelStyle}>
                  Back of ID Card (Photo / PDF) <Req />
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,.pdf"
                  onChange={(e) => handleFileChange(e, setIdProofBack, setIdBackPreview)}
                />
                {idBackPreview && <img src={idBackPreview} alt="ID back preview" className="preview-img" />}
                {idProofBack && (
                  <p style={{ fontSize: '12px', color: '#047857', fontWeight: '600', marginTop: '6px' }}>
                    ✓ Back: {idProofBack.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 3. Work Experience Certificate */}
          <div className="upload-box">
            <label style={labelStyle}>
              3. Upload Work Experience Certificate (Photo or PDF) <Req />
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,.pdf"
              onChange={(e) => handleFileChange(e, setCertificate, setCertPreview)}
            />
            {certPreview && <img src={certPreview} alt="Certificate preview" className="preview-img" />}
            {certificate && (
              <p style={{ fontSize: '12px', color: '#047857', fontWeight: '600', marginTop: '6px' }}>
                ✓ Selected: {certificate.name}
              </p>
            )}
          </div>
        </div>

        {/* Terms & Final Submit */}
        {(role === 'customer' || workerStep === 2) && (
          <>
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                fontSize: '13px',
                color: '#475569',
                marginBottom: '20px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                name="terms_accepted"
                checked={formData.terms_accepted}
                onChange={handleChange}
                style={{ marginTop: '3px' }}
                required
              />
              <span>
                {role === 'worker'
                  ? 'All my details, photo, ID card, and work certificate are real, and I agree to HomeMaintenance Terms.'
                  : 'I agree to the HomeMaintenance Terms and Privacy Policy.'}{' '}
                <Req />
              </span>
            </label>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {role === 'worker' && (
                <button
                  type="button"
                  onClick={() => {
                    setWorkerStep(1);
                    setError('');
                  }}
                  className="clay-btn clay-btn-secondary"
                >
                  ← Back
                </button>
              )}

              <button
                type="submit"
                disabled={loading}
                className="clay-btn clay-btn-primary"
                style={{ flex: 1 }}
              >
                {loading
                  ? 'Please wait...'
                  : role === 'worker'
                  ? 'Create Worker Account'
                  : 'Create Customer Account'}
              </button>
            </div>
          </>
        )}
      </form>

      <p style={{ marginTop: '18px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: '#059669', fontWeight: '700' }}>
          Login
        </Link>
      </p>
    </div>
  );
}

export default Register;
