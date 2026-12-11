import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

import API_BASE from '../config'; // adjust path to './config' if the file is directly inside src/

// Example usage:
const res = await axios.post(`${API_BASE}/api/auth/login`, formData);


const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const LoginRegister = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [generatedWorkerId, setGeneratedWorkerId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'FARMER',
    location: '',
    skills: ''
  });
  const navigate = useNavigate();

  // Strict Validation Rules for Name, Gmail, Phone & Location
  const validateForm = () => {
    const cleanEmail = formData.email.trim().toLowerCase();
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;

    if (!gmailRegex.test(cleanEmail)) {
      return 'Please enter a valid Gmail address ending with @gmail.com (e.g., ramesh.gowda@gmail.com).';
    }

    if (formData.password.length < 6) {
      return 'Password must be at least 6 characters long.';
    }

    if (!isLogin) {
      const cleanName = formData.fullName.trim();
      const nameRegex = /^[A-Za-z\s]{3,50}$/;
      if (!nameRegex.test(cleanName)) {
        return 'Please enter a valid Full Name (letters and spaces only, minimum 3 characters, no numbers or symbols).';
      }

      const cleanPhone = formData.phone.trim();
      const phoneRegex = /^[6-9]\d{9}$/;
      if (!phoneRegex.test(cleanPhone)) {
        return 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
      }

      const cleanLocation = formData.location.trim();
      const locationRegex = /^[A-Za-z\s,.-]{2,50}$/;
      if (!locationRegex.test(cleanLocation)) {
        return 'Please enter a valid Village or City name (letters only, e.g., Mangaluru, Puttur, Mysuru).';
      }
    }

    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setGeneratedWorkerId('');

    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    const normalizedEmail = formData.email.trim().toLowerCase();
    // Format Full Name in Proper Title Case (e.g., "suresh shetty" -> "Suresh Shetty")
    const formattedName = formData.fullName
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());

    const formattedLocation = formData.location
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());

    const payload = {
      ...formData,
      fullName: formattedName,
      email: normalizedEmail,
      phone: formData.phone.trim(),
      location: formattedLocation
    };

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const res = await axios.post(`${API_BASE}${endpoint}`, payload);

      if (isLogin) {
        const savedProfiles = JSON.parse(localStorage.getItem('ks_registered_users') || '{}');
        const localProfile = savedProfiles[normalizedEmail] || {};

        const loggedInUser = {
          ...localProfile,
          ...res.data.user,
          fullName: res.data.user?.fullName || localProfile.fullName || formattedName,
          location: res.data.user?.location || localProfile.location || 'Mangaluru'
        };

        localStorage.setItem('user', JSON.stringify(loggedInUser));
        localStorage.setItem('token', res.data.token);
        navigate(`/${loggedInUser.role.toLowerCase()}`);
      } else {
        const savedProfiles = JSON.parse(localStorage.getItem('ks_registered_users') || '{}');
        savedProfiles[normalizedEmail] = {
          fullName: formattedName,
          email: normalizedEmail,
          phone: formData.phone.trim(),
          role: formData.role,
          location: formattedLocation,
          workerIdCode: res.data.workerIdCode
        };
        localStorage.setItem('ks_registered_users', JSON.stringify(savedProfiles));

        if (res.data.workerIdCode) {
          setGeneratedWorkerId(res.data.workerIdCode);
        }
        alert(res.data.message || `Registered successfully as ${formattedName}! Please log in.`);
        setIsLogin(true);
      }
    } catch (err) {
      // Fallback preview mode if backend is offline
      if (!err.response) {
        const savedProfiles = JSON.parse(localStorage.getItem('ks_registered_users') || '{}');

        if (!isLogin) {
          const previewWorkerId =
            formData.role === 'WORKER'
              ? `KSW-${Math.floor(1000 + Math.random() * 9000)}`
              : undefined;

          savedProfiles[normalizedEmail] = {
            _id: `user_${Date.now()}`,
            fullName: formattedName,
            email: normalizedEmail,
            phone: formData.phone.trim(),
            role: formData.role,
            location: formattedLocation,
            workerIdCode: previewWorkerId
          };
          localStorage.setItem('ks_registered_users', JSON.stringify(savedProfiles));

          if (previewWorkerId) {
            setGeneratedWorkerId(previewWorkerId);
            alert(`Registered! Your Worker ID is: ${previewWorkerId}. Now log in.`);
          } else {
            alert(`Registered as ${formattedName} (${formattedLocation})! Now log in.`);
          }
          setIsLogin(true);
          return;
        }

        const existingProfile = savedProfiles[normalizedEmail];
        if (!existingProfile) {
          setErrorMsg('No account found with this Gmail address. Please register first.');
          return;
        }

        localStorage.setItem('user', JSON.stringify(existingProfile));
        navigate(`/${existingProfile.role.toLowerCase()}`);
      } else {
        setErrorMsg(err.response.data.message || 'Authentication failed');
      }
    }
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.box}>
        <h2>{isLogin ? '🔐 KrishiSetu Login' : '📝 Create Valid Account'}</h2>
        <p style={{ color: '#666', fontSize: '14px' }}>
          {isLogin
            ? 'Log in with your registered Gmail address and password.'
            : 'Use your real Full Name and valid @gmail.com ID'}
        </p>

        {/* Inline Validation Error Alert */}
        {errorMsg && (
          <div style={styles.errorBanner}>
            ⚠️ {errorMsg}
          </div>
        )}

        {generatedWorkerId && (
          <div style={styles.workerIdBanner}>
            <div style={{ fontSize: '12px', color: '#1b5e20' }}>🪪 Your Generated Worker ID Number:</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#0d47a1', letterSpacing: '1px' }}>
              {generatedWorkerId}
            </div>
            <small style={{ color: '#444' }}>
              Save this ID. Wait for Admin approval before logging in.
            </small>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          {!isLogin && (
            <>
              <input
                type="text"
                placeholder="Full Name (Letters only, e.g., Suresh Shetty)"
                required
                value={formData.fullName}
                onChange={(e) => {
                  // Allow only letters and spaces while typing
                  const onlyLetters = e.target.value.replace(/[^A-Za-z\s]/g, '');
                  setFormData({ ...formData, fullName: onlyLetters });
                }}
                style={styles.input}
              />
              <input
                type="tel"
                placeholder="10-Digit Mobile Number (e.g., 9876543210)"
                maxLength={10}
                required
                value={formData.phone}
                onChange={(e) => {
                  const onlyDigits = e.target.value.replace(/\D/g, '');
                  setFormData({ ...formData, phone: onlyDigits });
                }}
                style={styles.input}
              />
              <input
                type="text"
                placeholder="Village / City (e.g., Puttur, Mangaluru, Mysuru)"
                required
                value={formData.location}
                onChange={(e) => {
                  const cleanCity = e.target.value.replace(/[^A-Za-z\s,.-]/g, '');
                  setFormData({ ...formData, location: cleanCity });
                }}
                style={styles.input}
              />
            </>
          )}

          <input
            type="email"
            placeholder="Valid Gmail Address (example@gmail.com)"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            style={styles.input}
          />
          <input
            type="password"
            placeholder="Password (Min 6 characters)"
            required
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            style={styles.input}
          />

          <label style={{ textAlign: 'left', fontSize: '13px', fontWeight: 'bold' }}>Select Role:</label>
          <select
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            style={styles.input}
          >
            <option value="FARMER">👨‍🌾 Farmer</option>
            <option value="WORKER">👷 Worker</option>
            <option value="ADMIN">🛡️ Admin</option>
          </select>

          {!isLogin && formData.role === 'WORKER' && (
            <>
              <input
                type="text"
                placeholder="Skills (e.g., Harvesting, Spraying, Climbing)"
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                style={styles.input}
              />
              <div style={styles.infoNote}>
                ℹ️ A unique <strong>Worker ID (KSW-XXXX)</strong> will be generated upon registration.
              </div>
            </>
          )}

          <button type="submit" style={styles.btn}>
            {isLogin ? 'Login' : 'Register'}
          </button>
        </form>

        <p
          style={{ marginTop: '15px', cursor: 'pointer', color: '#1565c0' }}
          onClick={() => {
            setIsLogin(!isLogin);
            setErrorMsg('');
            setGeneratedWorkerId('');
          }}
        >
          {isLogin ? "Don't have an account? Register here" : 'Already registered? Login here'}
        </p>
      </div>
    </div>
  );
};

const styles = {
  wrapper: { display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', fontFamily: 'sans-serif', background: '#f5f7f5' },
  box: { background: '#fff', padding: '30px', borderRadius: '12px', boxShadow: '0 4px 14px rgba(0,0,0,0.1)', width: '400px', textAlign: 'center' },
  form: { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '15px' },
  input: { padding: '10px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '14px' },
  btn: { background: '#2e7d32', color: '#fff', padding: '12px', border: 'none', borderRadius: '6px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  errorBanner: { background: '#ffebee', color: '#c62828', border: '1px solid #ef9a9a', padding: '10px', borderRadius: '6px', fontSize: '13px', marginTop: '10px', textAlign: 'left' },
  workerIdBanner: { background: '#e8f5e9', border: '2px dashed #2e7d32', padding: '12px', borderRadius: '8px', marginTop: '12px' },
  infoNote: { background: '#e3f2fd', color: '#0d47a1', fontSize: '12px', padding: '8px', borderRadius: '6px', textAlign: 'left' }
};

export default LoginRegister;