import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import './Farmer.css';
import API_BASE from '../config'; // adjust path to './config' if the file is directly inside src/


const AiChatbot = () => {
  const user = JSON.parse(localStorage.getItem('user')) || { location: 'Mangaluru' };
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatBodyRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: `Namaste! 🌱 I am KrishiMitra AI (Powered by Google). Ask me anything about Arecanut, Black Pepper, fertilizer dosage, pest control, market rates in ${user.location || 'Mangaluru'}, or hiring workers!`
    }
  ]);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const sendMessage = async (e, quickQuestion = null) => {
    if (e) e.preventDefault();
    const userText = (quickQuestion || input).trim();
    if (!userText || isTyping) return;

    const updatedMessages = [...messages, { sender: 'user', text: userText }];
    setMessages(updatedMessages);
    if (!quickQuestion) setInput('');
    setIsTyping(true);

    try {
      const res = await axios.post(`${API_BASE}/api/farmer/chatbot`, {
        message: userText,
        location: user.location || 'Mangaluru',
        history: updatedMessages
      });

      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: res.data.reply }
      ]);
    } catch (err) {
      const serverReply = err.response?.data?.reply;
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text:
            serverReply ||
            '⚠️ Cannot connect to the backend server right now. Please make sure node server.js is running and GEMINI_API_KEY is configured.'
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div>
      <button onClick={() => setIsOpen(!isOpen)} className="chat-fab" title="Ask KrishiMitra AI">
        🤖
      </button>

      {isOpen && (
        <div className="chat-box">
          <div className="chat-header">
            <span>🌱 KrishiMitra AI (Google Powered)</span>
            <button onClick={() => setIsOpen(false)} className="chat-close-btn">✖</button>
          </div>

          <div className="chat-body" ref={chatBodyRef} style={{ whiteSpace: 'pre-line' }}>
            {messages.map((m, i) => (
              <div key={i} className={m.sender === 'user' ? 'user-msg' : 'bot-msg'}>
                {m.text}
              </div>
            ))}

            {isTyping && (
              <div className="bot-msg" style={{ fontStyle: 'italic', color: '#555' }}>
                🔍 Searching Google & thinking...
              </div>
            )}
          </div>

          {/* Quick Suggestion Chips */}
          {messages.length <= 2 && !isTyping && (
            <div style={{ display: 'flex', gap: '6px', padding: '6px 10px', flexWrap: 'wrap', background: '#f1f8e9' }}>
              <button
                type="button"
                onClick={() => sendMessage(null, 'How to prevent Koleroga disease in Arecanut?')}
                style={chipStyle}
              >
                🌴 Arecanut Koleroga
              </button>
              <button
                type="button"
                onClick={() => sendMessage(null, 'Best fertilizer schedule for Black Pepper')}
                style={chipStyle}
              >
                🌿 Pepper Fertilizer
              </button>
              <button
                type="button"
                onClick={() => sendMessage(null, 'Latest PM-KISAN & Karnataka farm schemes')}
                style={chipStyle}
              >
                🏛️ Govt Schemes
              </button>
            </div>
          )}

          <form onSubmit={sendMessage} className="chat-footer">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English, ಕನ್ನಡ, or हिंदी..."
              className="chat-input"
              disabled={isTyping}
            />
            <button type="submit" className="chat-send-btn" disabled={isTyping}>
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

const chipStyle = {
  background: '#fff',
  border: '1px solid #81c784',
  color: '#1b5e20',
  borderRadius: '12px',
  padding: '4px 8px',
  fontSize: '11px',
  cursor: 'pointer',
  fontWeight: 'bold'
};

export default AiChatbot;