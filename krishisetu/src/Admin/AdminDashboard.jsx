import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE from '../config';

const AdminDashboard = () => {
  const [allWorkers, setAllWorkers] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [rates, setRates] = useState([]);
  const [allJobs, setAllJobs] = useState([]);
  const [searchWorkerQuery, setSearchWorkerQuery] = useState('');
  const [activeTab, setActiveTab] = useState('WORKERS'); // 'WORKERS' | 'FEEDBACK' | 'RATES' | 'JOBS'
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost:5000/api/admin/overview');
      setAllWorkers(res.data.allWorkers || []);
      setFeedbacks(res.data.feedbacks || []);
      setRates(res.data.rates || []);
      setAllJobs(res.data.allJobs || []);
    } catch (err) {
      console.error('Error loading admin overview:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  // 1. Approve Worker
  const handleApprove = async (worker) => {
    try {
      await axios.put(`http://localhost:5000/api/admin/approve-worker/${worker._id}`);
      alert(`✅ Approved ${worker.fullName} (Worker ID: ${worker.workerIdCode || 'N/A'})!`);
      fetchAdminData();
    } catch (e) {
      alert('Failed to approve worker.');
    }
  };

  // 2. Suspend Worker for 5 Days + Send Suspension Notice
  const handleSuspend5Days = async (worker, defaultReason = '') => {
    const reason = window.prompt(
      `Enter suspension reason for ${worker.fullName} (ID: ${worker.workerIdCode}):`,
      defaultReason || 'Booked farm job but failed to arrive at the farm.'
    );
    if (!reason) return;

    try {
      const res = await axios.put(`http://localhost:5000/api/admin/suspend-worker/${worker._id}`, {
        reason,
        workerIdCode: worker.workerIdCode
      });
      alert(`🚫 ${res.data.message}`);
      fetchAdminData();
    } catch (e) {
      alert('Failed to suspend worker.');
    }
  };

  // 3. Unsuspend Worker
  const handleUnsuspend = async (worker) => {
    try {
      await axios.put(`http://localhost:5000/api/admin/unsuspend-worker/${worker._id}`);
      alert(`🔓 Suspension lifted for ${worker.fullName} (${worker.workerIdCode}).`);
      fetchAdminData();
    } catch (e) {
      alert('Failed to unsuspend worker.');
    }
  };

  // 4. Send Direct Message to Worker
  const handleSendMessage = async (worker) => {
    const msg = window.prompt(
      `Send message to ${worker.fullName} (ID: ${worker.workerIdCode}, Phone: ${worker.phone}):`
    );
    if (!msg || !msg.trim()) return;

    try {
      const res = await axios.post(`http://localhost:5000/api/admin/send-message/${worker._id}`, {
        message: msg
      });
      alert(`📩 ${res.data.message}`);
      fetchAdminData();
    } catch (e) {
      alert('Failed to send message.');
    }
  };

  // 5. Find Reported Worker from Feedback & Suspend 5 Days
  const handleActionFromFeedback = async (fb) => {
    const matchedWorker = allWorkers.find(
      (w) =>
        (w.workerIdCode && w.workerIdCode.toUpperCase() === fb.workerIdCode?.toUpperCase()) ||
        w.phone === fb.workerPhone
    );

    if (!matchedWorker) {
      alert(`⚠️ No registered worker found matching ID "${fb.workerIdCode}" or Phone "${fb.workerPhone}".`);
      return;
    }

    await handleSuspend5Days(matchedWorker, fb.reason);
    await axios.put(`http://localhost:5000/api/admin/resolve-feedback/${fb._id}`);
    fetchAdminData();
  };

  // 6. Rate Price Handlers
  const handlePriceChange = (id, newPrice) => {
    setRates(rates.map((r) => (r._id === id ? { ...r, price: Number(newPrice) } : r)));
  };

  const saveRate = async (rate) => {
    try {
      await axios.put(`http://localhost:5000/api/admin/update-rate/${rate._id}`, { price: rate.price });
      alert(`✅ Updated ${rate.name} price to ₹${rate.price}!`);
    } catch (e) {
      alert('Failed to save price.');
    }
  };

  const filteredWorkers = allWorkers.filter((w) => {
    const q = searchWorkerQuery.toLowerCase();
    return (
      (w.fullName || '').toLowerCase().includes(q) ||
      (w.workerIdCode || '').toLowerCase().includes(q) ||
      (w.phone || '').toLowerCase().includes(q) ||
      (w.location || '').toLowerCase().includes(q)
    );
  });

  const pendingCount = allWorkers.filter((w) => !w.isApproved).length;
  const openFeedbackCount = feedbacks.filter((f) => f.status !== 'RESOLVED').length;

  return (
    <div style={styles.container}>
      <div style={styles.topHeader}>
        <div>
          <h2 style={{ margin: 0, color: '#1b5e20' }}>🛡️ KrishiSetu Admin Control Panel</h2>
          <small style={{ color: '#555' }}>
            Verify Workers, Manage Worker IDs, Review Farmer No-Show Feedbacks, Suspend (5 Days) & Send Messages
          </small>
        </div>
        <button onClick={fetchAdminData} style={styles.saveBtn}>↻ Refresh Data</button>
      </div>

      {/* Navigation Tabs */}
      <div style={styles.tabBar}>
        <button
          onClick={() => setActiveTab('WORKERS')}
          style={activeTab === 'WORKERS' ? styles.activeTab : styles.inactiveTab}
        >
          👷 Registered Workers ({allWorkers.length}) {pendingCount > 0 && `[${pendingCount} Pending]`}
        </button>
        <button
          onClick={() => setActiveTab('FEEDBACK')}
          style={activeTab === 'FEEDBACK' ? styles.activeTab : styles.inactiveTab}
        >
          🚨 Farmer No-Show Reports ({openFeedbackCount} Open)
        </button>
        <button
          onClick={() => setActiveTab('RATES')}
          style={activeTab === 'RATES' ? styles.activeTab : styles.inactiveTab}
        >
          📈 Daily Market & Fertilizer Rates ({rates.length})
        </button>
        <button
          onClick={() => setActiveTab('JOBS')}
          style={activeTab === 'JOBS' ? styles.activeTab : styles.inactiveTab}
        >
          📋 All Jobs ({allJobs.length})
        </button>
      </div>

      {loading ? (
        <p>Loading Admin Data...</p>
      ) : (
        <>
          {/* TAB 1: REGISTERED WORKERS (APPROVE, SUSPEND 5 DAYS, SEND MESSAGE) */}
          {activeTab === 'WORKERS' && (
            <div style={styles.section}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ margin: 0 }}>👷 Registered Workers Directory</h3>
                <input
                  type="text"
                  placeholder="🔍 Search by Worker ID (KSW-...), Name, or Phone..."
                  value={searchWorkerQuery}
                  onChange={(e) => setSearchWorkerQuery(e.target.value)}
                  style={styles.searchInput}
                />
              </div>

              {filteredWorkers.length === 0 ? (
                <p>No registered workers found.</p>
              ) : (
                filteredWorkers.map((w) => {
                  const isSuspended = w.suspendedUntil && new Date(w.suspendedUntil) > new Date();
                  return (
                    <div key={w._id} style={styles.workerCard}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={styles.workerIdPill}>
                            🪪 {w.workerIdCode || 'NO-ID'}
                          </span>
                          <strong style={{ fontSize: '16px' }}>{w.fullName}</strong>

                          {w.isApproved ? (
                            <span style={styles.approvedBadge}>✔ Approved</span>
                          ) : (
                            <span style={styles.pendingBadge}>⏳ Pending Approval</span>
                          )}

                          {isSuspended && (
                            <span style={styles.suspendedBadge}>
                              🚫 Suspended until {new Date(w.suspendedUntil).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: '13px', color: '#444', marginTop: '6px' }}>
                          📞 <strong>{w.phone}</strong> &nbsp;|&nbsp;
                          📧 {w.email} &nbsp;|&nbsp;
                          📍 {w.location}
                          {w.skills?.length > 0 && <> &nbsp;|&nbsp; 🛠️ Skills: {w.skills.join(', ')}</>}
                        </div>

                        {isSuspended && w.suspensionReason && (
                          <div style={{ fontSize: '12px', color: '#c62828', marginTop: '4px' }}>
                            <strong>Suspension Reason:</strong> {w.suspensionReason}
                          </div>
                        )}
                      </div>

                      {/* ADMIN ACTION BUTTONS: APPROVE | SUSPEND 5 DAYS | SEND MESSAGE */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {!w.isApproved && (
                          <button onClick={() => handleApprove(w)} style={styles.approveBtn}>
                            ✔ Approve
                          </button>
                        )}

                        {!isSuspended ? (
                          <button onClick={() => handleSuspend5Days(w)} style={styles.suspendBtn}>
                            🚫 Suspend (5 Days)
                          </button>
                        ) : (
                          <button onClick={() => handleUnsuspend(w)} style={styles.unsuspendBtn}>
                            🔓 Unsuspend
                          </button>
                        )}

                        <button onClick={() => handleSendMessage(w)} style={styles.msgBtn}>
                          📩 Send Msg
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: FARMER NO-SHOW FEEDBACKS */}
          {activeTab === 'FEEDBACK' && (
            <div style={styles.section}>
              <h3 style={{ marginTop: 0 }}>🚨 Farmer Complaints (Worker Did Not Show Up for Booked Work)</h3>
              {feedbacks.length === 0 ? (
                <p style={{ color: '#666' }}>No farmer complaints reported yet.</p>
              ) : (
                feedbacks.map((fb) => (
                  <div key={fb._id} style={styles.workerCard}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={styles.workerIdPill}>🪪 Reported ID: {fb.workerIdCode}</span>
                        <strong>Worker: {fb.workerName}</strong> (📞 {fb.workerPhone})
                        <span style={fb.status === 'RESOLVED' ? styles.approvedBadge : styles.suspendedBadge}>
                          {fb.status}
                        </span>
                      </div>
                      <p style={{ margin: '6px 0 2px', fontSize: '13px', color: '#333' }}>
                        <strong>Reported by Farmer:</strong> {fb.farmerName} {fb.jobTitle && `(Job: ${fb.jobTitle})`}
                      </p>
                      <p style={{ margin: 0, fontSize: '13px', color: '#b71c1c' }}>
                        <strong>Complaint:</strong> {fb.reason}
                      </p>
                    </div>

                    {fb.status !== 'RESOLVED' && (
                      <button onClick={() => handleActionFromFeedback(fb)} style={styles.suspendBtn}>
                        🚫 Find & Suspend Worker (5 Days)
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: LIVE MARKET & FERTILIZER PRICE EDITOR */}
          {activeTab === 'RATES' && (
            <div style={styles.section}>
              <h3 style={{ marginTop: 0 }}>📈 Edit Daily Agri Product & Fertilizer Rates</h3>
              {rates.map((rate) => (
                <div key={rate._id} style={styles.row}>
                  <span>
                    <strong>[{rate.category}]</strong> {rate.name} (per {rate.unit})
                  </span>
                  <div>
                    ₹{' '}
                    <input
                      type="number"
                      value={rate.price}
                      onChange={(e) => handlePriceChange(rate._id, e.target.value)}
                      style={styles.priceInput}
                    />
                    <button onClick={() => saveRate(rate)} style={styles.saveBtn}>Save Price</button>
                  </div>
                </div>
              ))}
            </div>
          )}


{feedbacks.map((fb) => {
  const isWorkerComplaint = fb.type === 'NO_SHOW' || Boolean(fb.workerIdCode || fb.workerName);
  return (
    <div key={fb._id} style={styles.workerCard}>
      <div style={{ flex: 1 }}>
        {!isWorkerComplaint ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={styles.approvedBadge}>⭐ Rated {fb.rating}/5 Stars</span>
              <strong>{fb.farmerName}</strong> ({fb.userRole})
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#333' }}>{fb.reason}</p>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={styles.workerIdPill}>🪪 Worker ID: {fb.workerIdCode || 'N/A'}</span>
              <strong>Worker: {fb.workerName}</strong> (📞 {fb.workerPhone})
              <span style={fb.status === 'RESOLVED' ? styles.approvedBadge : styles.suspendedBadge}>
                {fb.status || 'OPEN'}
              </span>
            </div>
            <p style={{ margin: '6px 0 2px', fontSize: '13px', color: '#333' }}>
              <strong>Reported by Farmer:</strong> {fb.farmerName} {fb.jobTitle && `(Job: ${fb.jobTitle})`}
            </p>
            <p style={{ margin: 0, fontSize: '13px', color: '#b71c1c', fontWeight: 'bold' }}>
              ⚠️ Issue: {fb.reason}
            </p>
          </>
        )}
      </div>

      {isWorkerComplaint && fb.status !== 'RESOLVED' && (
        <button onClick={() => handleActionFromFeedback(fb)} style={styles.suspendBtn}>
          🚫 Find & Suspend Worker (5 Days)
        </button>
      )}
    </div>
  );
})}

          {/* TAB 4: ALL JOBS */}
          {activeTab === 'JOBS' && (
            <div style={styles.section}>
              <h3 style={{ marginTop: 0 }}>📋 All Platform Jobs</h3>
              {allJobs.map((job) => (
                <div key={job._id} style={styles.row}>
                  <div>
                    <strong>{job.title}</strong> ({job.cropType}) — 👨‍🌾 {job.farmerId?.fullName || 'Farmer'} | 📍 {job.locationName}
                  </div>
                  <span style={{ fontWeight: 'bold', color: '#1565c0' }}>
                    {job.status} ({job.acceptedWorkers?.length || 0}/{job.workersNeeded} Workers)
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

const styles = {
  container: { maxWidth: '1100px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' },
  topHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', background: '#fff', padding: '16px 20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' },
  tabBar: { display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' },
  activeTab: { background: '#1b5e20', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  inactiveTab: { background: '#e8f5e9', color: '#1b5e20', border: '1px solid #c8e6c9', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  section: { background: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '20px' },
  workerCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', border: '1px solid #e0e0e0', borderRadius: '8px', marginBottom: '12px', gap: '12px', flexWrap: 'wrap', background: '#fafafa' },
  workerIdPill: { background: '#e3f2fd', color: '#0d47a1', padding: '3px 10px', borderRadius: '6px', fontWeight: 'bold', fontSize: '12px', border: '1px solid #90caf9' },
  approvedBadge: { background: '#e8f5e9', color: '#2e7d32', padding: '3px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' },
  pendingBadge: { background: '#fff3e0', color: '#e65100', padding: '3px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' },
  suspendedBadge: { background: '#ffebee', color: '#c62828', padding: '3px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' },
  searchInput: { padding: '8px 12px', borderRadius: '6px', border: '1px solid #ccc', width: '320px', fontSize: '13px' },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #eee' },
  approveBtn: { background: '#2e7d32', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' },
  suspendBtn: { background: '#c62828', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' },
  unsuspendBtn: { background: '#ef6c00', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' },
  msgBtn: { background: '#1565c0', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' },
  priceInput: { width: '90px', padding: '6px', marginRight: '8px', borderRadius: '4px', border: '1px solid #ccc' },
  saveBtn: { background: '#1565c0', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }
};

export default AdminDashboard;