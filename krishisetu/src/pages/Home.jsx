import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div style={styles.container}>
      <div style={styles.hero}>
        <h1>🌱 KrishiSetu — Connecting to Reliable Hands</h1>
        <p style={styles.subtitle}>
          A trusted digital bridge connecting Farmers with verified, skilled Agricultural Workers.
        </p>
        <div style={styles.ctaGroup}>
          <Link to="/login" style={styles.farmerBtn}>🚜 Join as a Farmer</Link>
          <Link to="/login" style={styles.workerBtn}>👷 Join as a Worker</Link>
        </div>
      </div>

      <div style={styles.statsBar}>
        <div style={styles.statBox}><h2>120+</h2><p>Verified Farmers</p></div>
        <div style={styles.statBox}><h2>350+</h2><p>Approved Workers</p></div>
        <div style={styles.statBox}><h2>500+</h2><p>Jobs Completed</p></div>
      </div>

      <div style={styles.features}>
        <div style={styles.card}>
          <h3>👨‍🌾 For Farmers</h3>
          <p>Post jobs in one click, check live weather, daily Arecanut & Pepper rates, fertilizer prices, and ask our AI Chatbot.</p>
        </div>
        <div style={styles.card}>
          <h3>🛠️ For Workers</h3>
          <p>Get instant nearby job alerts, view exact farm GPS locations, accept work easily, and track your total earnings.</p>
        </div>
        <div style={styles.card}>
          <h3>🛡️ Verified Trust</h3>
          <p>Only registered emails can log in, and all worker profiles are verified by our Admin for reliable service.</p>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: { fontFamily: 'sans-serif', textAlign: 'center', padding: '40px 20px', maxWidth: '1100px', margin: '0 auto' },
  hero: { background: '#e8f5e9', padding: '50px 20px', borderRadius: '14px', marginBottom: '30px' },
  subtitle: { fontSize: '18px', color: '#333', maxWidth: '650px', margin: '15px auto 25px' },
  ctaGroup: { display: 'flex', justifyContent: 'center', gap: '15px', flexWrap: 'wrap' },
  farmerBtn: { background: '#2e7d32', color: '#fff', padding: '12px 24px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold' },
  workerBtn: { background: '#1565c0', color: '#fff', padding: '12px 24px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold' },
  statsBar: { display: 'flex', justifyContent: 'space-around', background: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' },
  statBox: { color: '#1b5e20' },
  features: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' },
  card: { background: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }
};

export default Home;