import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../useLanguage';
import '../styles/Home.css';

const ScrollReveal = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal-section ${isVisible ? 'is-visible' : ''}`}>
      {children}
    </div>
  );
};

const UsersHome = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  const { t } = useLanguage();

  return (
    <div className="home-wrapper">
      <section className="hero-banner">
        <h1>{t.heroTitle}</h1>
        <p>{t.heroSubtitle}</p>
        <div className="hero-buttons">
          {user ? (
            <Link to={`/${user.role.toLowerCase()}`} className="btn-primary-gold">
              {t.heroGoDash}
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-primary-gold">{t.heroGetStarted}</Link>
              <a href="#how-it-works" className="btn-outline-white">{t.heroSeeHow}</a>
            </>
          )}
        </div>
      </section>

      <ScrollReveal>
        <section id="how-it-works" className="home-section">
          <h2 className="section-heading">{t.howTitle}</h2>
          <p className="section-sub">{t.howSub}</p>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3>{t.step1Title}</h3>
              <p>{t.step1Desc}</p>
            </div>

            <div className="step-card">
              <div className="step-number">2</div>
              <h3>{t.step2Title}</h3>
              <p>{t.step2Desc}</p>
            </div>

            <div className="step-card">
              <div className="step-number">3</div>
              <h3>{t.step3Title}</h3>
              <p>{t.step3Desc}</p>
            </div>
          </div>
        </section>
      </ScrollReveal>

      <ScrollReveal>
        <section className="home-section" style={{ paddingTop: '10px' }}>
          <h2 className="section-heading">{t.rolesTitle}</h2>
          <p className="section-sub">{t.rolesSub}</p>

          <div className="roles-grid">
            <div className="role-info-card">
              <h3>{t.forFarmersTitle}</h3>
              <ul>
                <li>{t.b2Title}</li>
                <li>{t.b4Title}</li>
                <li>{t.b1Title}</li>
              </ul>
            </div>

            <div className="role-info-card">
              <h3>{t.forWorkersTitle}</h3>
              <ul>
                <li>{t.workerNearby}</li>
                <li>{t.workerMapBtn}</li>
                <li>{t.workerEarnings}</li>
              </ul>
            </div>
          </div>
        </section>
      </ScrollReveal>

      <footer className="home-footer">
        <p style={{ margin: 0 }}>{t.footerText}</p>
      </footer>
    </div>
  );
};

export default UsersHome;