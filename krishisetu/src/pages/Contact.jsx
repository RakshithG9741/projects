import React, { useState } from 'react';

const Contact = () => {
  const [msg, setMsg] = useState('');
  const handleSend = (e) => {
    e.preventDefault();
    alert('Thank you! Your support message has been sent to the KrishiSetu Admin.');
    setMsg('');
  };

  return (
    <div style={{ maxWidth: '600px', margin: '40px auto', padding: '25px', background: '#fff', borderRadius: '10px', fontFamily: 'sans-serif', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
      <h2>📞 Contact Us</h2>
      <p>Helpline: +91 98765 43210 | Email: support@krishisetu.in</p>
      <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input type="text" placeholder="Subject" required style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
        <textarea rows="4" placeholder="Write your message..." value={msg} onChange={(e) => setMsg(e.target.value)} required style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }} />
        <button type="submit" style={{ background: '#2e7d32', color: '#fff', padding: '10px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Send Message</button>
      </form>
    </div>
  );
};
export default Contact;