import React, { useState, useEffect } from 'react';
import axios from 'axios';
import NoticeCard from '../components/NoticeCard';
import NoticeModal from '../components/NoticeModal';

const UserNoticeBoard = () => {
  const [notices, setNotices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [useAISmartSearch, setUseAISmartSearch] = useState(false);
  const [aiSearchDetails, setAiSearchDetails] = useState(null);

  // Modal active notice
  const [activeNotice, setActiveNotice] = useState(null);

  // Text-To-Speech Global States
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentSpeechNoticeId, setCurrentSpeechNoticeId] = useState(null);

  // Load notices and categories initially
  useEffect(() => {
    fetchCategories();
    fetchNotices();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await axios.get('/api/categories');
      setCategories(res.data);
    } catch (err) {
      console.error('Error fetching categories', err);
    }
  };

  const fetchNotices = async (filters = {}) => {
    setLoading(true);
    setError('');
    setAiSearchDetails(null);
    try {
      const { category, priority, search } = filters;
      const params = { status: 'Published' };
      if (category) params.category_id = category;
      if (priority) params.priority = priority;
      if (search) params.search = search;

      const res = await axios.get('/api/notices', { params });
      setNotices(res.data);
    } catch (err) {
      console.error('Error fetching notices', err);
      setError('Could not connect to database services.');
    } finally {
      setLoading(false);
    }
  };

  // Perform standard filters or AI smart search
  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (useAISmartSearch && searchTerm.trim() !== '') {
      // Execute AI natural language parsing query
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`/api/ai/smart-search?query=${encodeURIComponent(searchTerm)}`);
        setNotices(res.data.notices);
        setAiSearchDetails(res.data.extractedFilters);
      } catch (err) {
        console.error(err);
        setError('AI Smart Search query execution failed. Falling back to default search.');
        fetchNotices({ search: searchTerm });
      } finally {
        setLoading(false);
      }
    } else {
      // Standard search
      fetchNotices({
        category: selectedCategory,
        priority: selectedPriority,
        search: searchTerm
      });
    }
  };

  // Handle category/priority selections
  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    setUseAISmartSearch(false); // Reset AI smart search when manual filter is applied
    fetchNotices({
      category: catId,
      priority: selectedPriority,
      search: searchTerm
    });
  };

  const handlePriorityChange = (priority) => {
    setSelectedPriority(priority);
    setUseAISmartSearch(false);
    fetchNotices({
      category: selectedCategory,
      priority,
      search: searchTerm
    });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setSelectedPriority('');
    setUseAISmartSearch(false);
    fetchNotices();
  };

  // View notice click
  const handleViewNotice = async (notice) => {
    setActiveNotice(notice);
    // Refresh notices locally to update views count on notice cards
    try {
      const res = await axios.get(`/api/notices/${notice.id}`);
      setNotices(prev => prev.map(n => n.id === notice.id ? { ...n, views_count: res.data.views_count } : n));
    } catch (err) {
      console.error(err);
    }
  };

  // --- Speech Synthesis Handlers ---
  const handleSpeak = (text, voiceName, rate = 1) => {
    // Cancel any ongoing speaking
    window.speechSynthesis.cancel();
    
    if (!text) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;

    // Apply voice if selected
    if (voiceName) {
      const allVoices = window.speechSynthesis.getVoices();
      const targetVoice = allVoices.find(v => v.name === voiceName);
      if (targetVoice) utterance.voice = targetVoice;
    }

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      setCurrentSpeechNoticeId(null);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      setCurrentSpeechNoticeId(null);
    };

    setIsSpeaking(true);
    setIsPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  const handlePauseSpeak = () => {
    if (window.speechSynthesis.speaking) {
      if (isPaused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
      } else {
        window.speechSynthesis.pause();
        setIsPaused(true);
      }
    }
  };

  const handleStopSpeak = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
    setCurrentSpeechNoticeId(null);
  };

  // Click quick speak on card
  const handleQuickSpeak = (notice) => {
    if (isSpeaking && currentSpeechNoticeId === notice.id) {
      handleStopSpeak();
    } else {
      const textToRead = `${notice.title}. Category ${notice.category_name}. Priority ${notice.priority}. Notice details: ${notice.summary || notice.content}`;
      setCurrentSpeechNoticeId(notice.id);
      handleSpeak(textToRead);
    }
  };

  return (
    <div className="container-fluid px-lg-5 py-5 min-vh-100">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-5 flex-wrap gap-3">
        <div>
          <h2 className="fw-extrabold text-white m-0 d-flex align-items-center gap-3" style={{ fontFamily: 'var(--font-display)', fontSize: '2.25rem' }}>
            <span className="fs-3" style={{ filter: 'drop-shadow(0 0 10px rgba(99, 102, 241, 0.4))' }}>📌</span> Bulletin Dashboard
          </h2>
          <p className="text-secondary small m-0 mt-2">Real-time college circulars, notifications, and event announcements</p>
        </div>
        <div className="d-flex align-items-center gap-2 text-secondary bg-surface p-2 px-3 rounded-pill border small shadow-sm">
          <span className="ai-pulse-glow"></span>
          <span className="fw-semibold" style={{ letterSpacing: '0.02em' }}>AI-Enabled Notice Board</span>
        </div>
      </div>

      {/* Filter panel */}
      <div className="glass-card p-4 mb-5">
        <form onSubmit={handleSearchSubmit}>
          <div className="row g-3 align-items-center">
            {/* Search Input */}
            <div className="col-12 col-lg-5">
              <div className="input-group shadow-sm">
                <input 
                  type="text" 
                  className="form-control px-3 rounded-start-pill py-2" 
                  placeholder={useAISmartSearch ? "Ask anything: 'show placements' or 'upcoming exams'..." : "Search notices..."}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button 
                  type="button" 
                  onClick={() => setUseAISmartSearch(!useAISmartSearch)}
                  className={`btn d-flex align-items-center gap-2 px-3 ${useAISmartSearch ? 'btn-primary-gradient' : 'btn-outline-info'}`}
                  title="Toggle Natural Language Smart Search"
                  style={{ borderTopRightRadius: '0', borderBottomRightRadius: '0' }}
                >
                  <span className="fs-6">✨</span>
                  <span className="d-none d-md-inline small fw-semibold">AI Search</span>
                </button>
                <button type="submit" className="btn btn-primary-gradient rounded-end-pill px-4 py-2">
                  <i className="bi bi-search"></i>
                </button>
              </div>
            </div>

            {/* Category Dropdown */}
            <div className="col-12 col-sm-6 col-lg-3">
              <select 
                className="form-select rounded-pill py-2"
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id} style={{ background: 'var(--bg-app)', color: '#fff' }}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Priority Dropdown */}
            <div className="col-12 col-sm-6 col-lg-2">
              <select 
                className="form-select rounded-pill py-2"
                value={selectedPriority}
                onChange={(e) => handlePriorityChange(e.target.value)}
              >
                <option value="" style={{ background: 'var(--bg-app)', color: '#fff' }}>All Priorities</option>
                <option value="High" style={{ background: 'var(--bg-app)', color: '#fff' }}>High</option>
                <option value="Medium" style={{ background: 'var(--bg-app)', color: '#fff' }}>Medium</option>
                <option value="Low" style={{ background: 'var(--bg-app)', color: '#fff' }}>Low</option>
              </select>
            </div>

            {/* Reset Button */}
            <div className="col-12 col-lg-2">
              <button 
                type="button" 
                className="btn btn-secondary-custom w-100 rounded-pill py-2.5 fw-semibold btn-sm shadow-sm"
                onClick={handleResetFilters}
              >
                Clear Filters
              </button>
            </div>
          </div>
        </form>

        {/* AI search extra information indicator */}
        {aiSearchDetails && (
          <div className="alert border-0 bg-primary bg-opacity-10 text-white rounded-3 mt-3 py-2.5 px-3 small d-flex align-items-center gap-2 animate-fade-in" style={{ border: '1px solid rgba(99, 102, 241, 0.2) !important' }}>
            <span className="fs-5">✨</span>
            <div>
              <strong className="text-secondary">AI Smart Search:</strong> 
              {aiSearchDetails.categoryName && <span className="badge category-badge ms-2" style={{ fontSize: '0.7rem' }}>Category: {aiSearchDetails.categoryName}</span>}
              {aiSearchDetails.priority && <span className="badge priority-badge-high ms-2" style={{ fontSize: '0.7rem' }}>Priority: {aiSearchDetails.priority}</span>}
              {aiSearchDetails.searchTerms && <span className="badge bg-dark ms-2 text-white border border-secondary" style={{ fontSize: '0.7rem' }}>Keywords: "{aiSearchDetails.searchTerms}"</span>}
            </div>
          </div>
        )}
      </div>

      {/* Alerts / Error messages */}
      {error && <div className="alert alert-danger border-0 rounded-3 p-3 mb-4 shadow" style={{ backgroundColor: 'var(--priority-high-bg)', color: 'var(--priority-high)' }}>{error}</div>}

      {/* Main Grid View */}
      {loading ? (
        <div className="text-center py-5 mt-5">
          <div className="spinner-border text-info" role="status" style={{ width: '3rem', height: '3rem' }}></div>
          <p className="mt-3 text-secondary">Loading announcements...</p>
        </div>
      ) : (
        <>
          {notices.length === 0 ? (
            <div className="text-center py-5 glass-card p-5">
              <span className="display-2 d-block mb-3">📭</span>
              <h4 className="fw-bold text-white">No announcements found</h4>
              <p className="text-secondary small">Try adjusting your filters, searching other keywords, or clicking Clear Filters.</p>
            </div>
          ) : (
            <div className="row g-4">
              {notices.map((notice) => (
                <div key={notice.id} className="col-12 col-md-6 col-lg-4">
                  <NoticeCard 
                    notice={notice} 
                    onViewClick={handleViewNotice}
                    onSpeakClick={handleQuickSpeak}
                    isSpeaking={isSpeaking && currentSpeechNoticeId === notice.id}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Notice Detail Overlay Modal */}
      {activeNotice && (
        <NoticeModal 
          notice={activeNotice} 
          onClose={() => setActiveNotice(null)}
          onSpeak={handleSpeak}
          onStopSpeak={handleStopSpeak}
          onPauseSpeak={handlePauseSpeak}
          isSpeaking={isSpeaking && currentSpeechNoticeId === null} // Modal speaker active
          isPaused={isPaused}
        />
      )}
    </div>
  );
};

export default UserNoticeBoard;
