import React, { useState, useEffect, useRef } from 'react';
import { articles } from '../knowledgeBase';
import './Support.css';

const Support = () => {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'support', text: 'Hello! How can we help you today?', timestamp: new Date() }
  ]);
  const [newMessage, setNewMessage] = useState('');
  const [faqSearch, setFaqSearch] = useState('');
  const [filteredFaqs, setFilteredFaqs] = useState(articles);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    setFilteredFaqs(
      articles.filter(article =>
        article.title.toLowerCase().includes(faqSearch.toLowerCase()) ||
        article.content.toLowerCase().includes(faqSearch.toLowerCase())
      )
    );
  }, [faqSearch]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!newMessage.trim()) return;
    const userMsg = {
      id: messages.length + 1,
      sender: 'user',
      text: newMessage.trim(),
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setNewMessage('');

    setTimeout(() => {
      const supportMsg = {
        id: Date.now(),
        sender: 'support',
        text: 'Thank you for your message. A support agent will be with you shortly.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, supportMsg]);
    }, 1000);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const insertFaq = (faq) => {
    setNewMessage(`Regarding "${faq.title}": `);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="support-container">
      <h1>Support</h1>
      <div className="support-content">
        <div className="chat-section">
          <div className="chat-header">
            <div className="chat-header-avatar">CS</div>
            <div className="chat-header-info">
              <span className="chat-header-name">Chain-IQ Support</span>
              <span className="chat-header-status">● Online</span>
            </div>
          </div>
          <div className="chat-messages">
            {messages.map(msg => (
              <div key={msg.id} className={`message ${msg.sender}`}>
                <div className="message-bubble">{msg.text}</div>
                <div className="message-time">{formatTime(msg.timestamp)}</div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="chat-input">
            <input
              type="text"
              placeholder="Type a message… (Enter to send)"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
            <button onClick={sendMessage}>Send</button>
          </div>
        </div>

        <div className="faq-section">
          <h2>Knowledge Base</h2>
          <input
            type="text"
            placeholder="Search articles…"
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
            autoComplete="off"
          />
          <div className="faq-list">
            {filteredFaqs.slice(0, 8).map(faq => (
              <div key={faq.id} className="faq-item">
                <h3>{faq.title}</h3>
                <p>{faq.content.substring(0, 120)}…</p>
                <button onClick={() => insertFaq(faq)}>Use in Chat</button>
              </div>
            ))}
            {filteredFaqs.length === 0 && (
              <p style={{ color: 'var(--muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: 20 }}>
                No articles found for "{faqSearch}"
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Support;
