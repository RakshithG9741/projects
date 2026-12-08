import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import PostJobModal from './PostJobModal';
import AiChatbot from './AiChatbot';
import SoilReportModal from './SoilReportModal';
import { useLanguage } from '../useLanguage';
import './Farmer.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const FarmerDashboard = () => {
  // 1. Dynamically read logged-in farmer details from localStorage
  const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
  const user = {
    _id: storedUser?._id || 'demo_farmer_1',
    fullName: storedUser?.fullName || storedUser?.name || 'Farmer',
    location: storedUser?.location || 'Mangaluru',
    phone: storedUser?.phone || ''
  };

  const { t } = useLanguage();

  // 4-Second Rotating Farmer & Government Schemes Slides
  const bannerSlides = [
    {
      badge: '🏛️ GOVT SCHEME • PM-KISAN',
      title: 'PM-KISAN Samman Nidhi: ₹6,000/Year Direct Support',
      desc: 'Check your beneficiary status, complete e-KYC, or register online for direct bank transfer installments.',
      image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1400&q=80',
      link: 'https://pmkisan.gov.in/',
      linkLabel: '🔗 Apply / Check PM-KISAN Portal →'
    },
    {
      badge: '🛡️ GOVT SCHEME • CROP INSURANCE',
      title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      desc: 'Protect your Arecanut, Paddy, and Black Pepper crops against unseasonal rain, pests, and natural calamities.',
      image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1400&q=80',
      link: 'https://pmfby.gov.in/',
      linkLabel: '🔗 Follow & Apply on PMFBY Portal →'
    },
    {
      badge: '🌾 KARNATAKA RAITA MITRA',
      title: 'Karnataka State Agriculture Subsidies & Drip Irrigation',
      desc: 'Explore Krishi Bhagya, farm mechanization subsidies, and soil health card schemes from the Govt. of Karnataka.',
      image: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1400&q=80',
      link: 'https://raitamitra.karnataka.gov.in/',
      linkLabel: '🔗 Visit Karnataka Raita Mitra →'
    },
    {
      badge: t.b1Badge || '⭐ FARMER CREDIT SCORE REWARDS',
      title: t.b1Title || 'Earn +10 Credit Points for Every Worker You Employ!',
      desc: t.b1Desc || 'Completing posted jobs boosts your Farmer Credit Score and unlocks Gold Employer priority.',
      image: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1400&q=80'
    }
  ];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [sidebarView, setSidebarView] = useState('DASHBOARD');
  const jobsSectionRef = useRef(null);

  // Rotate farmer hero image every 4 seconds
  useEffect(() => {
    const slideTimer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % bannerSlides.length);
    }, 4000);
    return () => clearInterval(slideTimer);
  }, [bannerSlides.length]);

  // 2. Live Weather State + Google Cloud & Open-Meteo Live Fallback
  const [weather, setWeather] = useState({
    temp: '--',
    humidity: '--',
    wind: '-- km/h',
    rainChance: '--%',
    condition: 'Fetching live weather...',
    uv: 'Checking...',
    updatedAt: null
  });

  const fetchLiveWeather = async () => {
    const city = user.location || 'Mangaluru';

    try {
      const res = await axios.get(`${API_BASE}/api/farmer/weather?location=${encodeURIComponent(city)}`);
      if (res.data && typeof res.data.temp === 'number') {
        setWeather({
          ...res.data,
          updatedAt: res.data.updatedAt || new Date().toISOString()
        });
        return;
      }
    } catch (err) {
      // Fallback to live Open-Meteo API if Google Cloud key is not active yet
    }

    try {
      const coordsMap = {
        mangaluru: { lat: 12.9141, lng: 74.8560 },
        puttur: { lat: 12.7687, lng: 75.2071 },
        sullia: { lat: 12.5644, lng: 75.3871 },
        bantwal: { lat: 12.8913, lng: 75.0345 },
        belthangady: { lat: 12.9882, lng: 75.2747 },
        udupi: { lat: 13.3409, lng: 74.7421 },
        shivamogga: { lat: 13.9299, lng: 75.5681 },
        chikkamagaluru: { lat: 13.3161, lng: 75.7720 },
        bengaluru: { lat: 12.9716, lng: 77.5946 }
      };
      const { lat, lng } = coordsMap[city.toLowerCase().trim()] || coordsMap.mangaluru;

      const liveRes = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,uv_index&timezone=auto`
      );
      const cur = liveRes.data?.current;
      if (cur) {
        const code = cur.weather_code;
        const condText =
          code === 0 ? 'Clear Sky' :
          code <= 3 ? 'Partly Cloudy' :
          code <= 48 ? 'Foggy / Misty' :
          code <= 67 ? 'Light to Moderate Rain' :
          code <= 82 ? 'Rain Showers' : 'Thunderstorm';

        const uvVal = cur.uv_index ?? 4;
        const uvLabel = uvVal >= 8 ? 'Very High' : uvVal >= 6 ? 'High' : uvVal >= 3 ? 'Moderate' : 'Low';

        setWeather({
          temp: Math.round(cur.temperature_2m),
          humidity: cur.relative_humidity_2m ?? 70,
          rainChance: `${cur.precipitation_probability ?? 10}%`,
          wind: `${Math.round(cur.wind_speed_10m ?? 12)} km/h`,
          condition: condText,
          uv: uvLabel,
          updatedAt: new Date().toISOString()
        });
      }
    } catch (fallbackErr) {
      console.error('Weather update error:', fallbackErr.message);
    }
  };

  useEffect(() => {
    fetchLiveWeather();
    const weatherTimer = setInterval(fetchLiveWeather, 15 * 60 * 1000);
    return () => clearInterval(weatherTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.location]);

  // 4. Sidebar Crop Profit Calculator State
  const [calcCropPrice, setCalcCropPrice] = useState(54000);
  const [calcQuantity, setCalcQuantity] = useState(5);

  const [agriRates, setAgriRates] = useState([
    { _id: 'c1', name: 'Arecanut (Double Chole)', details: 'Mangaluru CAMPCO', price: 54000, unit: 'Quintal' },
    { _id: 'c2', name: 'Arecanut (Chole / Old)', details: 'Mangaluru CAMPCO', price: 46500, unit: 'Quintal' },
    { _id: 'c3', name: 'Arecanut (New Variety)', details: 'Mangaluru APMC', price: 31500, unit: 'Quintal' },
    { _id: 'c4', name: 'Black Pepper (Malabar)', details: 'Mangaluru Spice Mandi', price: 64500, unit: 'Quintal' },
    { _id: 'c5', name: 'Dry Cocoa Beans', details: 'Mangaluru CAMPCO', price: 43500, unit: 'Quintal' },
    { _id: 'c6', name: 'Coconut (Mature)', details: 'Mangaluru APMC', price: 34, unit: 'Piece' }
  ]);

  const [fertilizers, setFertilizers] = useState([
    { _id: 'f1', name: 'Neem Coated Urea', details: '45kg Bag | NPK 46:0:0', price: 266, unit: 'Bag' },
    { _id: 'f2', name: 'DAP (Di-Ammonium Phosphate)', details: '50kg Bag | NPK 18:46:0', price: 1350, unit: 'Bag' },
    { _id: 'f3', name: 'MOP (Muriate of Potash)', details: '50kg Bag | 60% K2O', price: 1650, unit: 'Bag' },
    { _id: 'f4', name: 'NPK 19:19:19 Complex', details: '50kg Bag | Balanced NPK', price: 1480, unit: 'Bag' },
    { _id: 'f5', name: 'Organic Neem Cake', details: '40kg Bag | Soil Conditioner', price: 850, unit: 'Bag' }
  ]);

  const [jobs, setJobs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  const [creditScore, setCreditScore] = useState(() => {
    const saved = localStorage.getItem(`creditScore_${user._id}`);
    return saved ? Number(saved) : 135;
  });

  const [totalWorkersEmployed, setTotalWorkersEmployed] = useState(() => {
    const saved = localStorage.getItem(`workersEmployed_${user._id}`);
    return saved ? Number(saved) : 3;
  });

  const [activeTab, setActiveTab] = useState('ACTIVE');
  const [showPostModal, setShowPostModal] = useState(false);
  const [showSoilModal, setShowSoilModal] = useState(false);

  // Sync Dashboard Rates, Farmer's Jobs & Acceptance Notifications
  const fetchDashboardData = async () => {
    try {
      const infoRes = await axios.get(`${API_BASE}/api/farmer/dashboard-info`);
      if (infoRes.data.crops?.length > 0) setAgriRates(infoRes.data.crops);
      if (infoRes.data.fertilizers?.length > 0) setFertilizers(infoRes.data.fertilizers);

      if (user._id && !user._id.startsWith('demo_')) {
        const jobsRes = await axios.get(`${API_BASE}/api/farmer/my-jobs/${user._id}`);
        if (jobsRes.data) {
          setJobs(jobsRes.data);
          return;
        }
      }
    } catch (err) {}

    const sharedJobs = JSON.parse(localStorage.getItem('ks_all_jobs') || '[]');
    const myJobs = sharedJobs.filter((j) => (j.farmerId?._id || j.farmerId) === user._id);
    setJobs(myJobs);
  };

  const fetchNotifications = async () => {
    try {
      if (user._id && !user._id.startsWith('demo_')) {
        const res = await axios.get(`${API_BASE}/api/farmer/notifications/${user._id}`);
        if (res.data) {
          setNotifications(res.data);
          return;
        }
      }
    } catch (err) {}

    const localNotifs = JSON.parse(localStorage.getItem(`farmer_notifications_${user._id}`) || '[]');
    setNotifications(localNotifs);
  };

  useEffect(() => {
    fetchDashboardData();
    fetchNotifications();
    const poll = setInterval(() => {
      fetchDashboardData();
      fetchNotifications();
    }, 4000);
    return () => clearInterval(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenNotifications = async () => {
    const nextState = !showNotifPanel;
    setShowNotifPanel(nextState);
    if (nextState) {
      try {
        if (user._id && !user._id.startsWith('demo_')) {
          await axios.put(`${API_BASE}/api/farmer/notifications/mark-read/${user._id}`);
        }
      } catch (e) {}
      const updated = notifications.map((n) => ({ ...n, isRead: true }));
      setNotifications(updated);
      localStorage.setItem(`farmer_notifications_${user._id}`, JSON.stringify(updated));
    }
  };

  const handleAddJobLocally = (newJob) => {
    setJobs((prev) => [newJob, ...prev]);
  };

  const handleCompleteJob = async (jobId) => {
    const targetJob = jobs.find((j) => j._id === jobId);
    if (!targetJob || targetJob.status === 'COMPLETED') return;

    const workersGivenWork =
      targetJob.acceptedWorkers && targetJob.acceptedWorkers.length > 0
        ? targetJob.acceptedWorkers.length
        : Number(targetJob.workersNeeded) || 1;

    const multiDayBonus = Number(targetJob.durationDays) > 1 ? 5 : 0;
    const earnedPoints = workersGivenWork * 10 + multiDayBonus;

    try {
      await axios.put(`${API_BASE}/api/farmer/complete-job/${jobId}`);
    } catch (e) {}

    const updatedScore = creditScore + earnedPoints;
    const updatedWorkersCount = totalWorkersEmployed + workersGivenWork;

    setCreditScore(updatedScore);
    setTotalWorkersEmployed(updatedWorkersCount);
    localStorage.setItem(`creditScore_${user._id}`, updatedScore);
    localStorage.setItem(`workersEmployed_${user._id}`, updatedWorkersCount);

    const sharedJobs = JSON.parse(localStorage.getItem('ks_all_jobs') || '[]');
    const updatedShared = sharedJobs.map((j) =>
      j._id === jobId ? { ...j, status: 'COMPLETED', creditsEarned: earnedPoints } : j
    );
    localStorage.setItem('ks_all_jobs', JSON.stringify(updatedShared));

    setJobs(
      jobs.map((j) =>
        j._id === jobId ? { ...j, status: 'COMPLETED', creditsEarned: earnedPoints } : j
      )
    );

    alert(`✅ Job Marked Completed! +${earnedPoints} Credit Points added (New Score: ${updatedScore}).`);
  };

  const handleRateWorker = (jobId) => {
    setJobs(jobs.map((j) => (j._id === jobId ? { ...j, rated: true } : j)));
    alert('⭐⭐⭐⭐⭐ Rating submitted!');
  };

  const handleReportNoShow = async (job, workerEntry) => {
    const wName = workerEntry.workerId?.fullName || '';
    const wPhone = workerEntry.workerId?.phone || '';
    const wIdCode =
      workerEntry.workerId?.workerIdCode ||
      window.prompt('Enter Worker ID (e.g., KSW-4821):') ||
      '';

    const reason = window.prompt(
      `Report No-Show Complaint to Admin for ${wName} (ID: ${wIdCode}, Phone: ${wPhone}):`,
      'Worker booked this job but did not show up on the scheduled date.'
    );
    if (!reason) return;

    try {
      const res = await axios.post(`${API_BASE}/api/farmer/report-worker`, {
        farmerId: user._id,
        farmerName: user.fullName,
        workerName: wName,
        workerPhone: wPhone,
        workerIdCode: wIdCode,
        jobTitle: job.title,
        reason
      });
      alert(`🚨 ${res.data.message}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not send report.');
    }
  };

  const handleSidebarPostedJobs = () => {
    setSidebarView('POSTED_JOBS');
    if (jobsSectionRef.current) {
      jobsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const getCreditTier = (score) => {
    if (score >= 250) return t.tierGold;
    if (score >= 150) return t.tierTrusted;
    return t.tierActive;
  };

  const filteredJobs = jobs.filter((job) =>
    activeTab === 'ACTIVE' ? job.status !== 'COMPLETED' : job.status === 'COMPLETED'
  );

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const activeBanner = bannerSlides[currentSlide];
  const progressPercent = Math.min(100, Math.round((creditScore / 300) * 100));

  return (
    <div className="farmer-layout">
      {/* ===== LEFT SIDEBAR ===== */}
      <aside className="farmer-sidebar">
        <div className="sidebar-profile">
          <h4>👨‍🌾 {user.fullName}</h4>
          <span>📍 {user.location}</span>
        </div>

        <div className="credit-score-box">
          <div className="credit-score-label">{t.creditScoreLabel}</div>
          <div className="credit-score-value">{creditScore} pts</div>
          <span className="credit-tier-badge">{getCreditTier(creditScore)}</span>
          <span className="credit-subtext">
            {t.workGivenTo} <strong>{totalWorkersEmployed}</strong> {t.workersSuffix}
          </span>
          <div className="credit-progress-bg">
            <div className="credit-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        <button
          onClick={() => {
            setSidebarView('DASHBOARD');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`sidebar-btn ${sidebarView === 'DASHBOARD' ? 'active-nav' : ''}`}
        >
          {t.menuOverview}
        </button>

        <button
          onClick={handleSidebarPostedJobs}
          className={`sidebar-btn ${sidebarView === 'POSTED_JOBS' ? 'active-nav' : ''}`}
        >
          {t.menuPostedJobs} ({jobs.length})
        </button>

        <button onClick={() => setShowPostModal(true)} className="sidebar-create-btn">
          {t.menuCreateJob}
        </button>

        <button onClick={() => setShowSoilModal(true)} className="sidebar-soil-btn">
          🧪 Scan Soil Report (PDF)
        </button>

        {/* Harvest Profit Estimator */}
        <div
          style={{
            marginTop: '16px',
            background: 'linear-gradient(145deg, #f1f8e9, #e8f5e9)',
            border: '1px solid #c5e1a5',
            borderRadius: '10px',
            padding: '12px'
          }}
        >
          <div style={{ fontWeight: 'bold', color: '#1b5e20', fontSize: '13px', marginBottom: '8px' }}>
            🌾 Harvest Profit Estimator
          </div>

          <label style={{ fontSize: '11px', color: '#333', display: 'block', marginBottom: '3px' }}>
            Select Crop Rate:
          </label>
          <select
            value={calcCropPrice}
            onChange={(e) => setCalcCropPrice(Number(e.target.value))}
            style={{
              width: '100%',
              padding: '6px',
              borderRadius: '6px',
              border: '1px solid #a5d6a7',
              fontSize: '12px',
              marginBottom: '8px',
              background: '#fff'
            }}
          >
            {agriRates.map((item) => (
              <option key={item._id} value={item.price}>
                {item.name} (₹{item.price}/{item.unit})
              </option>
            ))}
          </select>

          <label style={{ fontSize: '11px', color: '#333', display: 'block', marginBottom: '3px' }}>
            Quantity (Quintals / Pieces):
          </label>
          <input
            type="number"
            min="1"
            value={calcQuantity}
            onChange={(e) => setCalcQuantity(Math.max(0, Number(e.target.value)))}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '6px',
              borderRadius: '6px',
              border: '1px solid #a5d6a7',
              fontSize: '12px',
              marginBottom: '8px'
            }}
          />

          <div
            style={{
              background: '#1b5e20',
              color: '#fff',
              padding: '8px',
              borderRadius: '6px',
              textAlign: 'center',
              fontSize: '13px',
              fontWeight: 'bold'
            }}
          >
            Est. Value: ₹{(calcCropPrice * calcQuantity).toLocaleString()}
          </div>
        </div>

        {/* Kisan Helpline & Schemes Card */}
        <div
          style={{
            marginTop: '12px',
            background: '#fff8e1',
            border: '1px solid #ffe082',
            borderRadius: '10px',
            padding: '12px',
            fontSize: '12px',
            color: '#5d4037'
          }}
        >
          <div style={{ fontWeight: 'bold', color: '#e65100', marginBottom: '4px' }}>
            📞 Kisan Call Center (24/7)
          </div>
          <div>Toll-Free: <strong>1800-180-1551</strong></div>
          <div style={{ marginTop: '4px', fontSize: '11px', color: '#6d4c41' }}>
            PM-KISAN, Crop Insurance & Soil Health support in Kannada, Hindi & English.
          </div>
        </div>
      </aside>

      {/* ===== MAIN WORKSPACE ===== */}
      <main className="farmer-main-content">
        <div className="farmer-container">
          {/* Personalized Welcome Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#fff',
              padding: '14px 20px',
              borderRadius: '12px',
              marginBottom: '14px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <div>
              <h2 style={{ margin: 0, color: '#1b5e20', fontSize: '21px' }}>
                Namaste, {user.fullName}! 👨‍🌾
              </h2>
              <span style={{ fontSize: '13px', color: '#555' }}>
                📍 {user.location} Farm Dashboard • Live Weather & Workforce Hub
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  background: '#e8f5e9',
                  color: '#2e7d32',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}
              >
                ⭐ {creditScore} Credit Pts
              </span>
            </div>
          </div>

          {/* Notification Bell Bar */}
          <div
            className="lang-switcher-bar"
            style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}
          >
            <button onClick={handleOpenNotifications} className="notif-bell-btn">
              🔔 Worker Acceptance Alerts
              {unreadCount > 0 && <span className="notif-count-badge">{unreadCount} New</span>}
            </button>
          </div>

          {/* Worker Acceptance Notification Panel */}
          {showNotifPanel && (
            <div className="notif-dropdown-panel">
              <div className="notif-dropdown-header">
                <strong style={{ color: '#1b5e20' }}>🔔 Worker Acceptance & Arrival Notifications</strong>
                <button onClick={() => setShowNotifPanel(false)} className="close-x">✖</button>
              </div>
              {notifications.length === 0 ? (
                <p style={{ margin: 0, color: '#666', fontSize: '13px' }}>
                  No worker acceptance notifications yet. When a worker accepts your job, their name, phone, skills, and arrival time will appear here!
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n._id} className={`notif-item ${n.isRead ? 'read' : 'unread'}`}>
                    <div>
                      <div style={{ fontSize: '14px', color: '#1b5e20' }}>{n.message}</div>
                      <div style={{ marginTop: '4px', fontSize: '12px', color: '#333' }}>
                        <strong>🕒 Arrival / Coming Info:</strong> {n.arrivalInfo || '8:00 AM on Start Date'} &nbsp;|&nbsp;
                        <strong>📞 Phone:</strong> {n.workerPhone} &nbsp;|&nbsp;
                        <strong>📍 From:</strong> {n.workerLocation || 'Mangaluru'}
                        {n.workerSkills && <> &nbsp;|&nbsp; <strong>🛠️ Skills:</strong> {n.workerSkills}</>}
                      </div>
                    </div>
                    <small style={{ whiteSpace: 'nowrap' }}>
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </small>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 4-Second Rotating Farmer & Govt Schemes Banner */}
          <div
            className="hero-carousel"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(13, 59, 22, 0.9), rgba(27, 94, 32, 0.55)), url(${activeBanner.image})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              minHeight: '250px',
              display: 'flex',
              alignItems: 'center',
              padding: '32px',
              borderRadius: '14px',
              transition: 'background-image 0.8s ease-in-out'
            }}
          >
            <div style={{ maxWidth: '680px' }}>
              <span className="carousel-badge">{activeBanner.badge}</span>
              <h2 className="carousel-title" style={{ fontSize: '28px', margin: '10px 0' }}>
                {activeBanner.title}
              </h2>
              <p className="carousel-desc" style={{ fontSize: '15px', lineHeight: '1.5' }}>
                {activeBanner.desc}
              </p>

              {activeBanner.link && (
                <a
                  href={activeBanner.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    marginTop: '14px',
                    background: '#ffca28',
                    color: '#1b5e20',
                    padding: '9px 18px',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    fontSize: '13px',
                    textDecoration: 'none',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                  }}
                >
                  {activeBanner.linkLabel || '🔗 Follow Govt Scheme →'}
                </a>
              )}

              <div className="carousel-dots" style={{ marginTop: '16px' }}>
                {bannerSlides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`carousel-dot ${currentSlide === idx ? 'active' : ''}`}
                    title={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* TOP 3 CARDS (Live Weather, Market Rates, Fertilizer Rates) */}
          <div className="farmer-top-grid">
            <div className="farmer-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="farmer-card-title">{t.weatherTitle}</div>
                <button
                  onClick={fetchLiveWeather}
                  title="Refresh Live Weather"
                  style={{
                    background: '#e8f5e9',
                    border: '1px solid #a5d6a7',
                    color: '#1b5e20',
                    borderRadius: '6px',
                    padding: '2px 8px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  ↻ Live
                </button>
              </div>
              <div className="temp-display">{weather.temp}°C</div>
              <div className="weather-sub">
                {weather.condition} — {user.location}
              </div>
              <div className="weather-grid">
                <div className="weather-stat">{t.humidity}: <strong>{weather.humidity}%</strong></div>
                <div className="weather-stat">{t.rain}: <strong>{weather.rainChance}</strong></div>
                <div className="weather-stat">{t.wind}: <strong>{weather.wind}</strong></div>
                <div className="weather-stat">☀️ UV: <strong>{weather.uv}</strong></div>
              </div>
              {weather.updatedAt && (
                <small style={{ display: 'block', marginTop: '8px', color: '#2e7d32', fontSize: '11px', fontWeight: 'bold' }}>
                  🟢 Live Updated: {new Date(weather.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </small>
              )}
            </div>

            <div className="farmer-card">
              <div className="farmer-card-title">{t.ratesTitle}</div>
              <div className="scroll-list">
                {agriRates.map((item) => (
                  <div key={item._id} className="list-row">
                    <div>
                      <div className="item-name">{item.name}</div>
                      <small className="item-sub">{item.details}</small>
                    </div>
                    <div className="price-tag">₹{item.price.toLocaleString()} / {item.unit}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="farmer-card">
              <div className="farmer-card-title">{t.fertTitle}</div>
              <div className="scroll-list">
                {fertilizers.map((fert) => (
                  <div key={fert._id} className="list-row">
                    <div style={{ maxWidth: '68%' }}>
                      <div className="item-name">{fert.name}</div>
                      <small className="item-sub">{fert.details}</small>
                    </div>
                    <div className="fert-price-tag">₹{fert.price} / {fert.unit}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SMART SUGGESTION BANNER */}
          <div className="suggestion-banner">
            <div className="suggestion-title">{t.suggestionTitle}</div>
            <p className="suggestion-text">{t.suggestionBody}</p>
          </div>

          {/* POSTED & COMPLETED JOBS SECTION */}
          <div className="jobs-section" ref={jobsSectionRef}>
            <div className="jobs-header">
              <h3>{t.jobsHeading}</h3>
              <div className="tab-group">
                <button
                  onClick={() => setActiveTab('ACTIVE')}
                  className={activeTab === 'ACTIVE' ? 'active-tab' : 'inactive-tab'}
                >
                  {t.tabActive} ({jobs.filter((j) => j.status !== 'COMPLETED').length})
                </button>
                <button
                  onClick={() => setActiveTab('COMPLETED')}
                  className={activeTab === 'COMPLETED' ? 'active-tab' : 'inactive-tab'}
                >
                  {t.tabCompleted} ({jobs.filter((j) => j.status === 'COMPLETED').length})
                </button>
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="empty-box">{t.emptyJobs}</div>
            ) : (
              filteredJobs.map((job) => {
                const acceptedCount = job.acceptedWorkers?.length || 0;
                const potentialCredits =
                  ((acceptedCount || job.workersNeeded) * 10) +
                  (Number(job.durationDays) > 1 ? 5 : 0);

                return (
                  <div key={job._id} className="job-card">
                    <div style={{ flex: 1 }}>
                      <div className="job-title-row">
                        <h4>{job.title}</h4>
                        <span className="crop-badge">{job.cropType}</span>

                        {job.status === 'COMPLETED' ? (
                          <span className="completed-tag">{t.completedBadge}</span>
                        ) : acceptedCount === 0 ? (
                          <span style={{ background: '#ffebee', color: '#c62828', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', border: '1px solid #ef9a9a' }}>
                            🔴 Not Accepted Yet (Waiting for Workers)
                          </span>
                        ) : (
                          <span style={{ background: '#e3f2fd', color: '#0d47a1', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', border: '1px solid #90caf9' }}>
                            🔄 In Progress ({acceptedCount}/{job.workersNeeded} Accepted)
                          </span>
                        )}

                        {job.status !== 'COMPLETED' && (
                          <span className="credit-gain-pill">+{potentialCredits} {t.ptsOnCompletion}</span>
                        )}
                      </div>

                      <p className="job-meta">
                        💰 <strong>₹{job.dailyWage}/day</strong> &nbsp;|&nbsp;
                        👷 <strong>{acceptedCount} / {job.workersNeeded} {t.workersConfirmed}</strong> &nbsp;|&nbsp;
                        📅 {new Date(job.startDate).toLocaleDateString()} ({job.durationDays} Days)
                      </p>
                      <p className="job-loc">📍 {job.locationName} {job.notes && `• 📝 ${job.notes}`}</p>

                      {acceptedCount > 0 && (
                        <div className="worker-list" style={{ flexDirection: 'column', alignItems: 'flex-start', marginTop: '10px' }}>
                          <strong>{t.assignedWorkers}</strong>
                          {job.acceptedWorkers.map((w, idx) => (
                            <div
                              key={idx}
                              className="worker-chip"
                              style={{
                                width: '100%',
                                boxSizing: 'border-box',
                                padding: '6px 10px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '8px'
                              }}
                            >
                              <span>
                                👷 <strong>{w.workerId?.fullName}</strong> (ID: <strong>{w.workerId?.workerIdCode || 'N/A'}</strong>) &nbsp;|&nbsp;
                                📞 {w.workerId?.phone} &nbsp;|&nbsp;
                                📍 {w.workerId?.location || 'Mangaluru'} &nbsp;|&nbsp;
                                🕒 <strong>Coming:</strong> {w.arrivalInfo || '8:00 AM on Start Date'}
                              </span>
                              {job.status !== 'COMPLETED' && (
                                <button
                                  onClick={() => handleReportNoShow(job, w)}
                                  style={{
                                    background: '#ffebee',
                                    color: '#c62828',
                                    border: '1px solid #ef9a9a',
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: 'bold'
                                  }}
                                >
                                  🚨 Report No-Show
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ marginLeft: '15px', textAlign: 'right', minWidth: '190px' }}>
                      {job.status === 'COMPLETED' ? (
                        <div>
                          <div className="completed-tag">{t.completedBadge}</div>
                          <div className="credit-gain-pill">
                            ⭐ +{job.creditsEarned || potentialCredits} {t.ptsEarned}
                          </div>
                          <small style={{ display: 'block', margin: '5px 0', color: '#555' }}>
                            {t.totalPaid}: ₹{job.dailyWage * job.durationDays * (acceptedCount || job.workersNeeded)}
                          </small>
                          {!job.rated ? (
                            <button onClick={() => handleRateWorker(job._id)} className="rate-btn">
                              {t.rateWorkers}
                            </button>
                          ) : (
                            <span style={{ fontSize: '12px', color: '#2e7d32' }}>{t.ratedText}</span>
                          )}
                        </div>
                      ) : acceptedCount === 0 ? (
                        <div
                          style={{
                            background: '#fff3e0',
                            color: '#e65100',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            border: '1px solid #ffcc80',
                            display: 'inline-block'
                          }}
                        >
                          ⏳ Pending
                          <div style={{ fontSize: '11px', fontWeight: 'normal', marginTop: '2px' }}>
                            Not accepted by worker yet
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                          <span
                            style={{
                              background: '#e8f5e9',
                              color: '#1b5e20',
                              padding: '5px 12px',
                              borderRadius: '8px',
                              fontWeight: 'bold',
                              fontSize: '12px',
                              border: '1px solid #a5d6a7'
                            }}
                          >
                            ✔ Accepted • Job Not Done
                          </span>
                          <button onClick={() => handleCompleteJob(job._id)} className="complete-btn">
                            {t.markCompleted}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      <button onClick={() => setShowPostModal(true)} className="plus-fab" title={t.menuCreateJob}>+</button>

      {showPostModal && (
        <PostJobModal
          farmer={user}
          onClose={() => setShowPostModal(false)}
          onJobPosted={(newJob) => {
            handleAddJobLocally(newJob);
            fetchDashboardData();
          }}
        />
      )}

      {showSoilModal && (
        <SoilReportModal
          defaultLocation={user.location}
          onClose={() => setShowSoilModal(false)}
        />
      )}

      <AiChatbot />
    </div>
  );
};

export default FarmerDashboard;