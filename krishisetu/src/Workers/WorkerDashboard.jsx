import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../useLanguage';
import API_BASE from '../config';
import './Worker.css';

const WorkerDashboard = () => {
  const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
  const worker = {
    _id: storedUser?._id || 'demo_worker_1',
    fullName: storedUser?.fullName || 'Ramesh Naik',
    phone: storedUser?.phone || '9876543210',
    location: storedUser?.location || 'Mangaluru',
    skills: Array.isArray(storedUser?.skills)
      ? storedUser.skills.join(', ')
      : storedUser?.skills || 'Arecanut Climbing, Harvesting, Spraying',
    workerIdCode: storedUser?.workerIdCode || 'KSW-1042',
    rating: storedUser?.rating || 4.8
  };

  const { t } = useLanguage();

  const heroSlides = [
    {
      badge: '👷 VERIFIED KRISHISETU WORKER',
      title: `Namaste, ${worker.fullName}!`,
      desc: 'Browse verified nearby farm jobs, lock in fair daily wages, and build your trusted worker rating.',
      image: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1400&q=80'
    },
    {
      badge: '💰 INSTANT WAGE TRANSPARENCY',
      title: 'Zero Middlemen — 100% Direct Farmer Wages',
      desc: 'See exact daily pay, duration, and farm location before accepting any harvesting or spraying work.',
      image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1400&q=80'
    },
    {
      badge: '⭐ TOP WORKER REWARDS',
      title: 'Arrive On Time & Earn Priority Job Alerts',
      desc: 'Workers who complete booked jobs on schedule receive top ratings and first access to high-paying plantations.',
      image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1400&q=80'
    }
  ];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [availableJobs, setAvailableJobs] = useState([]);
  const [myAcceptedJobs, setMyAcceptedJobs] = useState([]);
  const [adminMessages, setAdminMessages] = useState(storedUser?.adminMessages || []);
  const [activeTab, setActiveTab] = useState('AVAILABLE');
  const [cropFilter, setCropFilter] = useState('ALL');
  const [arrivalTimes, setArrivalTimes] = useState({});
  const [openMapJobId, setOpenMapJobId] = useState(null);

  // Daily Wage Calculator State
  const [estWage, setEstWage] = useState(650);
  const [estDays, setEstDays] = useState(4);
  const [estBonus, setEstBonus] = useState(100);

  // Build destination string from job location or farmer profile location
  const getDestination = (job) => {
    const place = job.locationName || job.farmerId?.location || 'Mangaluru';
    return `${place}, Karnataka`;
  };

  // Open turn-by-turn Google Maps directions from worker's location to the farm
  const openDirectionsToFarm = (job) => {
    const origin = encodeURIComponent(`${worker.location || 'Mangaluru'}, Karnataka`);
    const destination = encodeURIComponent(getDestination(job));
    window.open(
      `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const fetchWorkerData = async () => {
    try {
      const openRes = await axios.get(`${API_BASE}/api/worker/open-jobs`);
      if (Array.isArray(openRes.data)) {
        setAvailableJobs(openRes.data);
      }

      if (worker._id && !worker._id.startsWith('demo_')) {
        const myRes = await axios.get(`${API_BASE}/api/worker/my-jobs/${worker._id}`);
        if (Array.isArray(myRes.data)) {
          setMyAcceptedJobs(myRes.data);
        }

        const msgRes = await axios.get(`${API_BASE}/api/worker/messages/${worker._id}`);
        if (msgRes.data?.adminMessages) {
          setAdminMessages(msgRes.data.adminMessages);
        }
        return;
      }
    } catch (err) {
      // Fallback to shared local storage if offline
    }

    const sharedJobs = JSON.parse(localStorage.getItem('ks_all_jobs') || '[]');
    setAvailableJobs(sharedJobs.filter((j) => j.status !== 'COMPLETED'));
    setMyAcceptedJobs(
      sharedJobs.filter((j) =>
        (j.acceptedWorkers || []).some(
          (w) => (w.workerId?._id || w.workerId) === worker._id
        )
      )
    );
  };

  useEffect(() => {
    fetchWorkerData();
    const poll = setInterval(fetchWorkerData, 5000);
    return () => clearInterval(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAcceptJob = async (job) => {
    const chosenArrival = arrivalTimes[job._id] || '8:00 AM on Start Date';

    try {
      const res = await axios.post(`${API_BASE}/api/worker/accept-job/${job._id}`, {
        workerId: worker._id,
        workerName: worker.fullName,
        workerPhone: worker.phone,
        workerLocation: worker.location,
        workerSkills: worker.skills,
        arrivalInfo: chosenArrival
      });
      alert(`✅ ${res.data.message || 'Job booked! Farmer has been notified of your arrival time.'}`);
      fetchWorkerData();
      setActiveTab('MY_JOBS');
      setOpenMapJobId(job._id);
    } catch (err) {
      if (err.response?.data?.message) {
        alert(`⚠️ ${err.response.data.message}`);
        return;
      }

      const sharedJobs = JSON.parse(localStorage.getItem('ks_all_jobs') || '[]');
      const updated = sharedJobs.map((j) => {
        if (j._id !== job._id) return j;
        const existing = j.acceptedWorkers || [];
        return {
          ...j,
          acceptedWorkers: [
            ...existing,
            {
              workerId: {
                _id: worker._id,
                fullName: worker.fullName,
                phone: worker.phone,
                location: worker.location,
                workerIdCode: worker.workerIdCode
              },
              arrivalInfo: chosenArrival
            }
          ]
        };
      });
      localStorage.setItem('ks_all_jobs', JSON.stringify(updated));
      alert(`✅ Job booked! Arrival time (${chosenArrival}) saved.`);
      fetchWorkerData();
      setActiveTab('MY_JOBS');
      setOpenMapJobId(job._id);
    }
  };

  const completedJobs = myAcceptedJobs.filter((j) => j.status === 'COMPLETED');
  const activeBookedJobs = myAcceptedJobs.filter((j) => j.status !== 'COMPLETED');

  const totalEarned = completedJobs.reduce(
    (sum, j) => sum + Number(j.dailyWage || 0) * Number(j.durationDays || 1),
    0
  );
  const pendingEarnings = activeBookedJobs.reduce(
    (sum, j) => sum + Number(j.dailyWage || 0) * Number(j.durationDays || 1),
    0
  );

  const monthlyTarget = 15000;
  const earningProgress = Math.min(100, Math.round((totalEarned / monthlyTarget) * 100));

  const filteredOpenJobs = availableJobs.filter((job) => {
    const alreadyAccepted = (job.acceptedWorkers || []).some(
      (w) => (w.workerId?._id || w.workerId) === worker._id
    );
    const isFull = (job.acceptedWorkers?.length || 0) >= Number(job.workersNeeded || 1);
    if (alreadyAccepted || isFull) return false;
    if (cropFilter !== 'ALL' && (job.cropType || '').toLowerCase() !== cropFilter.toLowerCase()) {
      return false;
    }
    return true;
  });

  const activeHero = heroSlides[currentSlide];

  return (
    <div className="worker-layout">
      {/* ===== LEFT SIDEBAR ===== */}
      <aside className="worker-sidebar">
        <div className="worker-id-card">
          <div className="worker-id-header">
            <span>🪪 KRISHISETU WORKER PASS</span>
            <span className="worker-verified-badge">✔ VERIFIED</span>
          </div>
          <h3 className="worker-id-name">👷 {worker.fullName}</h3>
          <div className="worker-id-code">ID: {worker.workerIdCode}</div>
          <div className="worker-id-meta">
            📍 {worker.location} &nbsp;|&nbsp; ⭐ {worker.rating} Rating
          </div>
          <div className="worker-id-skills">🛠️ {worker.skills}</div>
        </div>

        <div className="worker-earnings-box">
          <div className="worker-earnings-label">💰 Total Earned Wages</div>
          <div className="worker-earnings-amount">₹{totalEarned.toLocaleString()}</div>
          <div className="worker-earnings-sub">
            Upcoming (Booked): <strong>₹{pendingEarnings.toLocaleString()}</strong>
          </div>
          <div className="worker-progress-bg">
            <div className="worker-progress-fill" style={{ width: `${earningProgress}%` }} />
          </div>
          <small className="worker-progress-text">
            {earningProgress}% of ₹{monthlyTarget.toLocaleString()} Monthly Goal
          </small>
        </div>

        <button
          onClick={() => setActiveTab('AVAILABLE')}
          className={`worker-nav-btn ${activeTab === 'AVAILABLE' ? 'active' : ''}`}
        >
          🌾 Available Farm Jobs ({filteredOpenJobs.length})
        </button>

        <button
          onClick={() => setActiveTab('MY_JOBS')}
          className={`worker-nav-btn ${activeTab === 'MY_JOBS' ? 'active' : ''}`}
        >
          📋 My Booked & Completed ({myAcceptedJobs.length})
        </button>

        <button
          onClick={() => setActiveTab('MESSAGES')}
          className={`worker-nav-btn ${activeTab === 'MESSAGES' ? 'active' : ''}`}
        >
          📩 Admin Notices ({adminMessages.length})
        </button>

        <div className="worker-calc-card">
          <div className="worker-calc-title">🧮 Daily Wage Calculator</div>
          <label className="worker-calc-label">Daily Wage (₹):</label>
          <input
            type="number"
            value={estWage}
            onChange={(e) => setEstWage(Number(e.target.value))}
            className="worker-calc-input"
          />
          <label className="worker-calc-label">Number of Work Days:</label>
          <input
            type="number"
            min="1"
            value={estDays}
            onChange={(e) => setEstDays(Math.max(1, Number(e.target.value)))}
            className="worker-calc-input"
          />
          <label className="worker-calc-label">Travel / Food Allowance (₹):</label>
          <input
            type="number"
            value={estBonus}
            onChange={(e) => setEstBonus(Number(e.target.value))}
            className="worker-calc-input"
          />
          <div className="worker-calc-total">
            Total Take-Home: ₹{(estWage * estDays + estBonus).toLocaleString()}
          </div>
        </div>

        <div className="worker-welfare-card">
          <div className="worker-welfare-title">🛡️ Worker Safety & Welfare</div>
          <div>e-Shram Helpline: <strong>14434</strong></div>
          <div className="worker-welfare-note">
            Always carry your Worker ID (<strong>{worker.workerIdCode}</strong>) and arrive on time to maintain a 5-star rating.
          </div>
        </div>
      </aside>

      {/* ===== MAIN WORKSPACE ===== */}
      <main className="worker-main">
        <div
          className="worker-hero-banner"
          style={{
            backgroundImage: `linear-gradient(to right, rgba(13, 59, 22, 0.9), rgba(27, 94, 32, 0.55)), url(${activeHero.image})`
          }}
        >
          <div className="worker-hero-content">
            <span className="worker-hero-badge">{activeHero.badge}</span>
            <h2 className="worker-hero-title">{activeHero.title}</h2>
            <p className="worker-hero-desc">{activeHero.desc}</p>
            <div className="worker-hero-dots">
              {heroSlides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  className={`worker-hero-dot ${currentSlide === idx ? 'active' : ''}`}
                  title={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="worker-stats-grid">
          <div className="worker-stat-card">
            <span className="worker-stat-icon">🌾</span>
            <div>
              <div className="worker-stat-num">{filteredOpenJobs.length}</div>
              <div className="worker-stat-label">Open Jobs Nearby</div>
            </div>
          </div>
          <div className="worker-stat-card">
            <span className="worker-stat-icon">📅</span>
            <div>
              <div className="worker-stat-num">{activeBookedJobs.length}</div>
              <div className="worker-stat-label">Active Booked Jobs</div>
            </div>
          </div>
          <div className="worker-stat-card">
            <span className="worker-stat-icon">✅</span>
            <div>
              <div className="worker-stat-num">{completedJobs.length}</div>
              <div className="worker-stat-label">Jobs Completed</div>
            </div>
          </div>
          <div className="worker-stat-card">
            <span className="worker-stat-icon">⭐</span>
            <div>
              <div className="worker-stat-num">{worker.rating} / 5.0</div>
              <div className="worker-stat-label">Trust Rating</div>
            </div>
          </div>
        </div>

        {/* TAB 1: AVAILABLE FARM JOBS */}
        {activeTab === 'AVAILABLE' && (
          <div className="worker-section-box">
            <div className="worker-section-header">
              <h3 className="worker-section-title">
                🌾 {t.availableJobs || 'Available Farm Jobs Near You'}
              </h3>

              <div className="worker-filter-group">
                {['ALL', 'Arecanut', 'Black Pepper', 'Coconut', 'Paddy'].map((crop) => (
                  <button
                    key={crop}
                    onClick={() => setCropFilter(crop)}
                    className={`worker-filter-pill ${cropFilter === crop ? 'active' : ''}`}
                  >
                    {crop}
                  </button>
                ))}
              </div>
            </div>

            {filteredOpenJobs.length === 0 ? (
              <div className="worker-empty-box">
                No open jobs matching this filter right now. Check back soon!
              </div>
            ) : (
              filteredOpenJobs.map((job) => {
                const totalJobPay = Number(job.dailyWage || 0) * Number(job.durationDays || 1);
                const farmLocation =
                  job.locationName || job.farmerId?.location || 'Mangaluru';

                return (
                  <div key={job._id} className="worker-job-card">
                    <div style={{ flex: 1 }}>
                      <div className="worker-job-title-row">
                        <h4 className="worker-job-title">{job.title}</h4>
                        <span className="worker-crop-tag">{job.cropType}</span>
                        <span className="worker-pay-pill">
                          💵 Total Earning: ₹{totalJobPay.toLocaleString()}
                        </span>
                      </div>

                      <p className="worker-job-meta">
                        💰 <strong>₹{job.dailyWage}/day</strong> &nbsp;|&nbsp;
                        📅 <strong>{new Date(job.startDate).toLocaleDateString()}</strong> ({job.durationDays} Days) &nbsp;|&nbsp;
                        👷 {job.acceptedWorkers?.length || 0}/{job.workersNeeded} Workers Joined
                      </p>

                      <p className="worker-job-loc">
                        👨‍🌾 Farmer: <strong>{job.farmerId?.fullName || 'Verified Farmer'}</strong> &nbsp;|&nbsp;
                        📍 {farmLocation}
                        {job.notes && <> &nbsp;•&nbsp; 📝 {job.notes}</>}
                      </p>
                    </div>

                    <div className="worker-action-col">
                      <select
                        value={arrivalTimes[job._id] || '8:00 AM on Start Date'}
                        onChange={(e) =>
                          setArrivalTimes({ ...arrivalTimes, [job._id]: e.target.value })
                        }
                        className="worker-arrival-select"
                      >
                        <option value="7:30 AM on Start Date">🕒 Coming: 7:30 AM</option>
                        <option value="8:00 AM on Start Date">🕒 Coming: 8:00 AM</option>
                        <option value="9:00 AM on Start Date">🕒 Coming: 9:00 AM</option>
                      </select>

                      <button onClick={() => handleAcceptJob(job)} className="worker-accept-btn">
                        ✔ Accept & Book Job
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: MY BOOKED & COMPLETED JOBS (WITH LOCATION, EMBEDDED MAP & ROUTE) */}
        {activeTab === 'MY_JOBS' && (
          <div className="worker-section-box">
            <h3 className="worker-section-title" style={{ marginBottom: '16px' }}>
              📋 My Accepted & Completed Farm Work
            </h3>
            {myAcceptedJobs.length === 0 ? (
              <div className="worker-empty-box">
                You haven't accepted any jobs yet. Go to "Available Farm Jobs" to book work!
              </div>
            ) : (
              myAcceptedJobs.map((job) => {
                const isDone = job.status === 'COMPLETED';
                const earned = Number(job.dailyWage || 0) * Number(job.durationDays || 1);
                const farmLocation =
                  job.locationName || job.farmerId?.location || 'Location not specified';
                const myEntry = (job.acceptedWorkers || []).find(
                  (w) => (w.workerId?._id || w.workerId) === worker._id
                );
                const isMapOpen = openMapJobId === job._id;
                const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
                  getDestination(job)
                )}&t=&z=14&ie=UTF8&iwloc=&output=embed`;

                return (
                  <div
                    key={job._id}
                    className="worker-job-card"
                    style={{ flexDirection: 'column', alignItems: 'stretch' }}
                  >
                    {/* Top Row: Job Info on Left, Map & Directions Buttons on Right */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '14px'
                      }}
                    >
                      <div style={{ flex: 1, minWidth: '250px' }}>
                        <div className="worker-job-title-row">
                          <h4 className="worker-job-title">{job.title}</h4>
                          <span className="worker-crop-tag">{job.cropType}</span>
                          <span className={isDone ? 'worker-done-badge' : 'worker-booked-badge'}>
                            {isDone ? '✅ Completed & Paid' : '⏳ Booked • Scheduled'}
                          </span>
                        </div>

                        <p className="worker-job-meta">
                          💰 ₹{job.dailyWage}/day × {job.durationDays} days ={' '}
                          <strong>₹{earned.toLocaleString()}</strong> &nbsp;|&nbsp;
                          📅 {new Date(job.startDate).toLocaleDateString()} &nbsp;|&nbsp;
                          🕒 {myEntry?.arrivalInfo || '8:00 AM on Start Date'}
                        </p>

                        <p className="worker-job-loc">
                          📍 <strong>Farm Location:</strong> {farmLocation}
                          {job.farmerId?.fullName && (
                            <>
                              {' '}
                              &nbsp;|&nbsp; 👨‍🌾 <strong>Farmer:</strong> {job.farmerId.fullName}
                            </>
                          )}
                          {job.farmerId?.phone && <> (📞 {job.farmerId.phone})</>}
                        </p>
                      </div>

                      {/* Map & Route Controls */}
                      <div className="worker-action-col" style={{ minWidth: '210px' }}>
                        <button
                          type="button"
                          onClick={() => setOpenMapJobId(isMapOpen ? null : job._id)}
                          style={{
                            background: isMapOpen ? '#33691e' : '#e8f5e9',
                            color: isMapOpen ? '#ffffff' : '#1b5e20',
                            border: '1px solid #2e7d32',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            cursor: 'pointer'
                          }}
                        >
                          {isMapOpen ? '✖ Hide Map' : '🗺️ Show Map to Reach'}
                        </button>

                        <button
                          type="button"
                          onClick={() => openDirectionsToFarm(job)}
                          className="worker-accept-btn"
                        >
                          🧭 Get Directions to Farm
                        </button>
                      </div>
                    </div>

                    {/* Full-Width Embedded Interactive Map (Expands cleanly below row) */}
                    {isMapOpen && (
                      <div
                        style={{
                          marginTop: '14px',
                          width: '100%',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          border: '1px solid #a5d6a7'
                        }}
                      >
                        <iframe
                          title={`Map to ${farmLocation}`}
                          src={mapEmbedUrl}
                          width="100%"
                          height="260"
                          style={{ border: 0, display: 'block' }}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: ADMIN NOTICES & WARNINGS */}
        {activeTab === 'MESSAGES' && (
          <div className="worker-section-box">
            <h3 className="worker-section-title" style={{ marginBottom: '16px' }}>
              📩 Messages & Notices from KrishiSetu Admin
            </h3>
            {adminMessages.length === 0 ? (
              <div className="worker-empty-box">
                No messages from Admin. Keep up the great work!
              </div>
            ) : (
              adminMessages
                .slice()
                .reverse()
                .map((m, idx) => (
                  <div
                    key={idx}
                    className={`worker-notice-card ${m.type === 'SUSPENSION' ? 'suspension' : ''}`}
                  >
                    <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{m.message}</div>
                    {m.sentAt && (
                      <small style={{ color: '#555' }}>
                        {new Date(m.sentAt).toLocaleString()}
                      </small>
                    )}
                  </div>
                ))
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default WorkerDashboard;
