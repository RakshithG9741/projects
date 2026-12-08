import React from 'react';
import '../Farmers/Farmer.css';

const JobDetailsMap = ({ job, onClose, onAccept, isAccepted }) => {
  const lat = job.coordinates?.lat || 12.9141; // Mangaluru default
  const lng = job.coordinates?.lng || 74.8560;
  const totalPay = job.dailyWage * (job.durationDays || 1);

  return (
    <div className="modal-overlay">
      <div className="soil-modal-box">
        <div className="modal-header">
          <h3>📄 {job.title} — Farm Details & Map</h3>
          <button onClick={onClose} className="close-x">✖</button>
        </div>

        <div style={{ fontSize: '14px', lineHeight: '1.7', marginBottom: '10px' }}>
          <div><strong>👨‍🌾 Farmer:</strong> {job.farmerId?.fullName || 'Rakshith Gowda'} (⭐ Credit Score: {job.farmerId?.creditScore || 135})</div>
          <div><strong>🌾 Crop Type:</strong> {job.cropType}</div>
          <div><strong>💰 Wage:</strong> ₹{job.dailyWage}/day × {job.durationDays} days = <strong>₹{totalPay} Total</strong></div>
          <div><strong>📅 Start Date:</strong> {new Date(job.startDate).toLocaleDateString()}</div>
          <div><strong>📍 Farm Location:</strong> {job.locationName}</div>
          {job.notes && <div><strong>📝 Instructions:</strong> {job.notes}</div>}
        </div>

        {/* Interactive Embedded Google Map */}
        <iframe
          title="Farm GPS Location"
          width="100%"
          height="220"
          style={{ border: 0, borderRadius: '8px', marginBottom: '14px' }}
          src={`https://maps.google.com/maps?q=${lat},${lng}&z=14&output=embed`}
        />

        <div className="modal-btn-group">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
            target="_blank"
            rel="noreferrer"
            style={{ background: '#ff8f00', color: '#fff', padding: '9px 14px', borderRadius: '6px', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}
          >
            🧭 Open Google Maps Directions
          </a>

          {!isAccepted && (
            <button onClick={() => onAccept(job._id)} className="submit-btn">
              ✔ Accept Job
            </button>
          )}
          <button onClick={onClose} className="cancel-btn">Close</button>
        </div>
      </div>
    </div>
  );
};

export default JobDetailsMap;