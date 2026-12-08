import React, { useState } from 'react';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Feedback = () => {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const [feedbackType, setFeedbackType] = useState('GENERAL'); // 'GENERAL' | 'NO_SHOW'
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  // Worker Report Fields
  const [workerIdCode, setWorkerIdCode] = useState('');
  const [workerName, setWorkerName] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/api/admin/feedback`, {
        type: feedbackType,
        userName: user?.fullName || 'Guest User',
        userRole: user?.role || 'FARMER',
        rating: Number(rating),
        comment,
        workerIdCode,
        workerName,
        workerPhone,
        jobTitle
      });

      alert(`✅ ${res.data.message}`);
      setComment('');
      setRating(5);
      setWorkerIdCode('');
      setWorkerName('');
      setWorkerPhone('');
      setJobTitle('');
    } catch (err) {
      alert(err.response?.data?.message || '⚠️ Could not send feedback to Admin. Check if server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '620px', margin: '40px auto', padding: '25px', background: '#fff', borderRadius: '12px', fontFamily: 'sans-serif', boxShadow: '0 4px 14px rgba(0,0,0,0.1)' }}>
      <h2 style={{ color: '#1b5e20', marginTop: 0 }}>📝 KrishiSetu Feedback & Worker Report</h2>
      <p style={{ color: '#555', fontSize: '13px' }}>
        Logged in as: <strong>{user?.fullName || 'Guest User'}</strong> ({user?.role || 'Visitor'})
      </p>

      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => setFeedbackType('GENERAL')}
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 'bold',
            background: feedbackType === 'GENERAL' ? '#2e7d32' : '#e8f5e9',
            color: feedbackType === 'GENERAL' ? '#fff' : '#1b5e20'
          }}
        >
          ⭐ Rate KrishiSetu App
        </button>

        <button
          type="button"
          onClick={() => setFeedbackType('NO_SHOW')}
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 'bold',
            background: feedbackType === 'NO_SHOW' ? '#c62828' : '#ffebee',
            color: feedbackType === 'NO_SHOW' ? '#fff' : '#c62828'
          }}
        >
          🚨 Report Worker (No-Show / Incomplete)
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {feedbackType === 'GENERAL' ? (
          <>
            <label style={{ fontWeight: 'bold', fontSize: '14px' }}>Rate KrishiSetu (1 to 5 Stars):</label>
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            >
              <option value="5">⭐⭐⭐⭐⭐ (5 - Excellent)</option>
              <option value="4">⭐⭐⭐⭐ (4 - Good)</option>
              <option value="3">⭐⭐⭐ (3 - Average)</option>
              <option value="2">⭐⭐ (2 - Needs Improvement)</option>
              <option value="1">⭐ (1 - Poor)</option>
            </select>
          </>
        ) : (
          <div style={{ background: '#fff8f8', border: '1px solid #ffcdd2', padding: '14px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <strong style={{ color: '#c62828', fontSize: '14px' }}>
              Enter Booked Worker Details (Admin will verify & suspend for 5 days):
            </strong>
            <input
              type="text"
              placeholder="Worker ID Number (e.g., KSW-4821)"
              value={workerIdCode}
              onChange={(e) => setWorkerIdCode(e.target.value)}
              required
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
            <input
              type="text"
              placeholder="Worker Full Name"
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value)}
              required
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
            <input
              type="text"
              placeholder="Worker Phone Number"
              value={workerPhone}
              onChange={(e) => setWorkerPhone(e.target.value)}
              required
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
            <input
              type="text"
              placeholder="Booked Job Title (Optional, e.g., Arecanut Harvesting)"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
          </div>
        )}

        <textarea
          rows="4"
          placeholder={
            feedbackType === 'GENERAL'
              ? 'Write your rating comments or suggestions...'
              : 'Describe what happened (e.g., Worker accepted the job but did not come to the farm / left work incomplete)...'
          }
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required
          style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc', fontFamily: 'inherit' }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            background: feedbackType === 'GENERAL' ? '#1565c0' : '#c62828',
            color: '#fff',
            padding: '12px',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '15px'
          }}
        >
          {loading
            ? 'Sending to Admin...'
            : feedbackType === 'GENERAL'
            ? 'Submit Star Rating'
            : '🚨 Send Worker Complaint to Admin'}
        </button>
      </form>
    </div>
  );
};

export default Feedback;