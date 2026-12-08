import React, { useState } from 'react';
import axios from 'axios';
import './Farmer.css';
import API_BASE from '../config'; // adjust path to './config' if the file is directly inside src/

// Example usage:

const PostJobModal = ({ farmer, onClose, onJobPosted }) => {
  const [formData, setFormData] = useState({
    title: '',
    cropType: 'Arecanut',
    workersNeeded: 2,
    dailyWage: 600,
    startDate: new Date().toISOString().split('T')[0],
    durationDays: 1,
    locationName: farmer.location || 'Mangaluru',
    notes: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const localJob = {
      ...formData,
      _id: 'job_' + Date.now(),
      farmerId: {
        _id: farmer._id,
        fullName: farmer.fullName,
        location: farmer.location || 'Mangaluru',
        creditScore: Number(localStorage.getItem(`creditScore_${farmer._id}`)) || 135,
        phone: farmer.phone || '9876543210'
      },
      status: 'OPEN', // Not accepted yet
      acceptedWorkers: [],
      createdAt: new Date().toISOString()
    };

    let savedJob = localJob;

    try {
      const res = await axios.post('http://localhost:5000/api/farmer/post-job', {
        ...formData,
        farmerId: farmer._id
      });
      if (res.data?.job) {
        savedJob = {
          ...res.data.job,
          farmerId: localJob.farmerId
        };
      }
    } catch (err) {}

    // Save to shared local jobs store so WorkerDashboard sees it immediately
    const sharedJobs = JSON.parse(localStorage.getItem('ks_all_jobs') || '[]');
    localStorage.setItem('ks_all_jobs', JSON.stringify([savedJob, ...sharedJobs]));

    onJobPosted(savedJob);
    alert('✅ Job posted! It is now visible on the Worker Dashboard (Status: Waiting for Workers).');
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <h3>➕ Create & Post a New Farm Job</h3>
          <button onClick={onClose} className="close-x">✖</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <label className="modal-label">Work Title</label>
          <input
            type="text"
            placeholder="e.g., Arecanut Harvesting / Pesticide Spraying"
            required
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="modal-input"
          />

          <div className="modal-row-two">
            <div style={{ flex: 1 }}>
              <label className="modal-label">Crop Type</label>
              <select
                value={formData.cropType}
                onChange={(e) => setFormData({ ...formData, cropType: e.target.value })}
                className="modal-input"
              >
                <option value="Arecanut">Arecanut</option>
                <option value="Black Pepper">Black Pepper</option>
                <option value="Paddy">Paddy</option>
                <option value="Coconut">Coconut</option>
                <option value="Cardamom">Cardamom</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div style={{ flex: 1 }}>
              <label className="modal-label">Workers Needed</label>
              <input
                type="number"
                value={formData.workersNeeded}
                min="1"
                required
                onChange={(e) => setFormData({ ...formData, workersNeeded: Number(e.target.value) })}
                className="modal-input"
              />
            </div>
          </div>

          <div className="modal-row-two">
            <div style={{ flex: 1 }}>
              <label className="modal-label">Daily Wage (₹)</label>
              <input
                type="number"
                value={formData.dailyWage}
                min="100"
                required
                onChange={(e) => setFormData({ ...formData, dailyWage: Number(e.target.value) })}
                className="modal-input"
              />
            </div>

            <div style={{ flex: 1 }}>
              <label className="modal-label">Duration (Days)</label>
              <input
                type="number"
                value={formData.durationDays}
                min="1"
                required
                onChange={(e) => setFormData({ ...formData, durationDays: Number(e.target.value) })}
                className="modal-input"
              />
            </div>
          </div>

          <label className="modal-label">Start Date</label>
          <input
            type="date"
            value={formData.startDate}
            required
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            className="modal-input"
          />

          <label className="modal-label">Farm Location / Village</label>
          <input
            type="text"
            value={formData.locationName}
            required
            onChange={(e) => setFormData({ ...formData, locationName: e.target.value })}
            className="modal-input"
          />

          <label className="modal-label">Additional Notes (Optional)</label>
          <input
            type="text"
            placeholder="e.g., Lunch provided, bring sickle"
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="modal-input"
          />

          <div className="modal-btn-group">
            <button type="button" onClick={onClose} className="cancel-btn">Cancel</button>
            <button type="submit" className="submit-btn">Post Job Now</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostJobModal;