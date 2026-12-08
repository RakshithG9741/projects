import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    alert('Logged out successfully!');
    navigate('/login');
  };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.logo}>🌱 KRISHISETU</Link>

      <div style={styles.links}>
        {!user ? (
          <>
            <Link to="/" style={styles.link}>Home</Link>
            <Link to="/about" style={styles.link}>About</Link>
            <Link to="/contact" style={styles.link}>Contact Us</Link>
            <Link to="/login" style={styles.loginBtn}>Login / Register</Link>
          </>
        ) : (
          <>
            <Link to={`/${user.role.toLowerCase()}`} style={styles.link}>Dashboard</Link>
            {user.role !== 'ADMIN' && (
              <>
                <Link to="/about" style={styles.link}>About</Link>
                <Link to="/contact" style={styles.link}>Contact Us</Link>
                <Link to="/feedback" style={styles.link}>Feedback</Link>
              </>
            )}
            <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

const styles = {
  nav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 30px', background: '#1b5e20', color: '#fff', fontFamily: 'sans-serif' },
  logo: { fontSize: '22px', fontWeight: 'bold', color: '#fff', textDecoration: 'none' },
  links: { display: 'flex', alignItems: 'center', gap: '20px' },
  link: { color: '#fff', textDecoration: 'none', fontSize: '15px' },
  loginBtn: { background: '#ffb300', color: '#000', padding: '8px 16px', borderRadius: '6px', textDecoration: 'none', fontWeight: 'bold' },
  logoutBtn: { background: '#d32f2f', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }
};

export default Navbar;