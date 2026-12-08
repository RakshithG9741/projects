import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import axios from 'axios';
import UsersHome from './pages/UserHome';
import FarmerDashboard from './Farmers/FarmerDashboard';
import WorkerDashboard from './Workers/WorkerDashboard';
import { useLanguage } from './useLanguage';
import AdminDashboard from './Admin/AdminDashboard';
import './styles/Home.css';
import Feedback from './pages/Feedback';

const TopNavbar = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const { lang, t, changeLanguage } = useLanguage();

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/');
    window.location.reload();
  };

  return (
    <nav className="ks-navbar">
      <Link to="/" className="ks-logo">🌱 KRISHISETU</Link>

      <div className="ks-nav-links">
        <div style={{ display: 'flex', gap: '5px', background: 'rgba(255,255,255,0.15)', padding: '4px 8px', borderRadius: '20px' }}>
          <button onClick={() => changeLanguage('en')} style={{ background: lang === 'en' ? '#ffb300' : 'transparent', color: lang === 'en' ? '#000' : '#fff', border: 'none', borderRadius: '14px', padding: '4px 9px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>EN</button>
          <button onClick={() => changeLanguage('kn')} style={{ background: lang === 'kn' ? '#ffb300' : 'transparent', color: lang === 'kn' ? '#000' : '#fff', border: 'none', borderRadius: '14px', padding: '4px 9px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>ಕನ್ನಡ</button>
          <button onClick={() => changeLanguage('hi')} style={{ background: lang === 'hi' ? '#ffb300' : 'transparent', color: lang === 'hi' ? '#000' : '#fff', border: 'none', borderRadius: '14px', padding: '4px 9px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>हिंदी</button>
        </div>

        {!user ? (
          <>
            <Link to="/" className="ks-nav-link">{t.navHome}</Link>
            <Link to="/about" className="ks-nav-link">{t.navAbout}</Link>
            <Link to="/contact" className="ks-nav-link">{t.navContact}</Link>
            <Link to="/login" className="ks-login-btn">{t.navLogin}</Link>
          </>
        ) : (
          <>
            <Link to={`/${user.role.toLowerCase()}`} className="ks-nav-link">{t.navMyDashboard}</Link>
            {user.role !== 'ADMIN' && (
              <>
                <Link to="/about" className="ks-nav-link">{t.navAbout}</Link>
                <Link to="/contact" className="ks-nav-link">{t.navContact}</Link>
                <Link to="/feedback" className="ks-nav-link">{t.navFeedback}</Link>
              </>
            )}
            <button onClick={handleLogout} className="ks-logout-btn">{t.navLogout}</button>
          </>
        )}
      </div>
    </nav>
  );
};

const AuthPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('FARMER');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Mangaluru');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const res = await axios.post(`http://localhost:5000${endpoint}`, {
        fullName: name,
        email,
        password,
        phone,
        role,
        location
      });

      if (!isLogin) {
        alert(res.data.message);
        setIsLogin(true);
        return;
      }

      localStorage.setItem('user', JSON.stringify(res.data.user));
      localStorage.setItem('token', res.data.token);
      navigate(`/${res.data.user.role.toLowerCase()}`);
      window.location.reload();
    } catch (err) {
      if (err.response) {
        alert(err.response.data.message || 'Authentication failed');
      } else {
        // Offline fallback if server isn't started yet
        const fallbackUser = {
          _id: 'demo_' + role.toLowerCase(),
          fullName: name || (role === 'FARMER' ? 'Rakshith Gowda' : 'Ramesh Naik'),
          email,
          role,
          location
        };
        localStorage.setItem('user', JSON.stringify(fallbackUser));
        navigate(`/${role.toLowerCase()}`);
        window.location.reload();
      }
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '55px auto', padding: '30px', background: '#fff', borderRadius: '14px', boxShadow: '0 4px 16px rgba(0,0,0,0.1)', fontFamily: 'sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#1b5e20', marginTop: 0 }}>
        {isLogin ? t.authLoginTitle : t.authRegTitle}
      </h2>
      <p style={{ textAlign: 'center', color: '#666', fontSize: '13px' }}>{t.authSub}</p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {!isLogin && (
          <>
            <input type="text" placeholder={t.authNamePh} required value={name} onChange={(e) => setName(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
            <input type="text" placeholder="Phone Number" required value={phone} onChange={(e) => setPhone(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
            <input type="text" placeholder={t.authLocPh} required value={location} onChange={(e) => setLocation(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
          </>
        )}
        <input type="email" placeholder={t.authEmailPh} required value={email} onChange={(e) => setEmail(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
        <input type="password" placeholder={t.authPassPh} required value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />

        <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#333' }}>{t.authRoleLabel}</label>
        <select value={role} onChange={(e) => setRole(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}>
          <option value="FARMER">{t.roleFarmer}</option>
          <option value="WORKER">{t.roleWorker}</option>
          {isLogin && <option value="ADMIN">{t.roleAdmin}</option>}
        </select>

        <button type="submit" style={{ background: '#2e7d32', color: '#fff', padding: '12px', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '15px' }}>
          {isLogin ? t.authLoginBtn : t.authRegBtn}
        </button>
      </form>

      <p onClick={() => setIsLogin(!isLogin)} style={{ textAlign: 'center', marginTop: '16px', color: '#1565c0', cursor: 'pointer', fontSize: '14px' }}>
        {isLogin ? t.authSwitchToReg : t.authSwitchToLogin}
      </p>
    </div>
  );
};

const AboutPage = () => {
  const { t } = useLanguage();
  return (
    <div style={{ maxWidth: '750px', margin: '45px auto', padding: '28px', background: '#fff', borderRadius: '12px', fontFamily: 'sans-serif', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
      <h2 style={{ color: '#1b5e20' }}>{t.aboutTitle}</h2>
      <p style={{ lineHeight: '1.6', color: '#333' }}>{t.aboutBody}</p>
    </div>
  );
};

const ContactPage = () => {
  const { t } = useLanguage();
  return (
    <div style={{ maxWidth: '750px', margin: '45px auto', padding: '28px', background: '#fff', borderRadius: '12px', fontFamily: 'sans-serif', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
      <h2 style={{ color: '#1b5e20' }}>{t.contactTitle}</h2>
      <p style={{ lineHeight: '1.6', color: '#333' }}>{t.contactBody}</p>
    </div>
  );
};

const FeedbackPage = () => {
  const { t } = useLanguage();
  const [msg, setMsg] = useState('');
  return (
    <div style={{ maxWidth: '650px', margin: '45px auto', padding: '28px', background: '#fff', borderRadius: '12px', fontFamily: 'sans-serif', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
      <h2 style={{ color: '#1b5e20' }}>{t.feedbackTitle}</h2>
      <p>{t.feedbackBody}</p>
      <textarea rows="4" value={msg} onChange={(e) => setMsg(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ccc', marginBottom: '12px' }} />
      <button onClick={() => { alert('Submitted!'); setMsg(''); }} style={{ background: '#2e7d32', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
        {t.sendBtn}
      </button>
    </div>
  );
};

const ProtectedRoute = ({ allowedRole, children }) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <Router>
      <TopNavbar />
      <Routes>
        <Route path="/" element={<UsersHome />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />

        <Route path="/farmer" element={<ProtectedRoute allowedRole="FARMER"><FarmerDashboard /></ProtectedRoute>} />
        <Route path="/worker" element={<ProtectedRoute allowedRole="WORKER"><WorkerDashboard /></ProtectedRoute>} />
        {/* <Route path="/admin" element={<ProtectedRoute allowedRole="ADMIN"><AboutPage /></ProtectedRoute>} /> */}
        <Route path="/admin" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboard /></ProtectedRoute>
  }
/>
      </Routes>
    </Router>
  );
}

export default App;