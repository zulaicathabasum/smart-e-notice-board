import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import AIHelperModal from '../components/AIHelperModal';

const AdminNoticeForm = () => {
  const { id } = useParams(); // notice id for edit mode
  const isEditMode = !!id;
  
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form Fields State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [summary, setSummary] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('Published');
  const [isPinned, setIsPinned] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [file, setFile] = useState(null);
  
  // Edit Mode Specific State
  const [existingAttachment, setExistingAttachment] = useState(null);
  const [deleteAttachmentFlag, setDeleteAttachmentFlag] = useState(false);

  // AI Assistant Modal State
  const [showAIHelper, setShowAIHelper] = useState(false);

  // Voice Dictation (Speech Recognition) State
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [dictationLang, setDictationLang] = useState('en-US');
  const [translateVoice, setTranslateVoice] = useState(false);
  const [isTranslatingVoice, setIsTranslatingVoice] = useState(false);

  // Keep a ref of translation states to prevent recreation of speech recognition loop
  const translateVoiceRef = useRef(translateVoice);
  useEffect(() => {
    translateVoiceRef.current = translateVoice;
  }, [translateVoice]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = dictationLang;

      rec.onresult = async (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        
        if (translateVoiceRef.current) {
          setIsTranslatingVoice(true);
          try {
            // Determine language target based on dictationLang
            const targetLang = dictationLang === 'ta-IN' ? 'English' : 'Tamil';
            const res = await axios.post('/api/ai/translate', {
              content: transcript,
              language: targetLang
            });
            const translatedText = res.data.translated;
            setContent(prev => prev ? `${prev} ${translatedText}` : translatedText);
          } catch (err) {
            console.error('Voice translation failed:', err);
            // Fallback to original transcript if translation fails
            setContent(prev => prev ? `${prev} ${transcript}` : transcript);
          } finally {
            setIsTranslatingVoice(false);
          }
        } else {
          setContent(prev => prev ? `${prev} ${transcript}` : transcript);
        }
      };

      rec.onerror = (e) => {
        console.error('Speech recognition error:', e.error);
        setIsListening(false);
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          alert('Microphone access was blocked. Please allow microphone permission for this site and try again.');
        } else if (e.error === 'language-not-supported') {
          alert('Tamil voice dictation isn\'t supported by this browser\'s speech engine. Please try Microsoft Edge or Google Chrome with a Tamil language pack installed.');
        } else if (e.error === 'no-speech') {
          // Silent - user just paused, no need to alert
        } else {
          alert(`Voice dictation stopped due to an error: ${e.error}`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);

      return () => {
        rec.stop();
      };
    }
  }, [dictationLang]);

  // Toggle Voice Dictation
  const handleToggleDictation = () => {
    if (!recognition) {
      alert('Speech Recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      try {
        recognition.start();
        setIsListening(true);
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Load categories and prefill notice details if editing
  useEffect(() => {
    fetchCategories();
    if (isEditMode) {
      fetchNoticeDetails();
    }
  }, [id]);

  const fetchCategories = async () => {
    try {
      const res = await axios.get('/api/categories');
      setCategories(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNoticeDetails = async () => {
    setFetching(true);
    setError('');
    try {
      const res = await axios.get(`/api/notices/${id}`);
      const notice = res.data;
      
      setTitle(notice.title);
      setContent(notice.content);
      setSummary(notice.summary || '');
      setCategoryId(notice.category_id || '');
      setPriority(notice.priority || 'Medium');
      setStatus(notice.status || 'Published');
      setIsPinned(!!notice.is_pinned);
      
      if (notice.expires_at) {
        // Format YYYY-MM-DDTHH:MM for datetime-local input
        const expDate = new Date(notice.expires_at);
        const formatted = expDate.toISOString().slice(0, 16);
        setExpiresAt(formatted);
      } else {
        setExpiresAt('');
      }

      if (notice.attachments && notice.attachments.length > 0) {
        setExistingAttachment(notice.attachments[0]);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch announcement details for editing.');
    } finally {
      setFetching(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files.length > 0) {
      setFile(e.target.files[0]);
      if (isEditMode) {
        // Flag old attachment for deletion if uploading new one
        setDeleteAttachmentFlag(true);
      }
    }
  };

  const handleRemoveExistingAttachment = () => {
    setExistingAttachment(null);
    setDeleteAttachmentFlag(true);
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      return setError('Title and Content body are required to publish a notice.');
    }

    setLoading(true);
    setError('');
    setSuccessMsg('');

    // Create Form Data to support file uploads
    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('content', content.trim());
    formData.append('summary', summary.trim());
    formData.append('category_id', categoryId);
    formData.append('priority', priority);
    formData.append('status', status);
    formData.append('is_pinned', isPinned ? 1 : 0);
    formData.append('expires_at', expiresAt || 'null');
    
    // Suggest tags by scanning title keywords
    const keywords = title.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 4).join(', ');
    formData.append('tags', keywords);

    if (file) {
      formData.append('file', file);
    }

    if (isEditMode) {
      formData.append('delete_attachment', deleteAttachmentFlag ? 'true' : 'false');
    }

    try {
      if (isEditMode) {
        await axios.put(`/api/notices/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSuccessMsg('Notice updated successfully!');
      } else {
        await axios.post('/api/notices', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSuccessMsg('Notice published successfully!');
      }
      
      setTimeout(() => {
        navigate('/admin/notices');
      }, 1500);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Error occurred while saving announcement.');
    } finally {
      setLoading(false);
    }
  };

  // AI Helper Callbacks
  const applyAINotice = (notice) => {
    setTitle(notice.title);
    setContent(notice.content);
    setSummary(notice.summary);
    setPriority(notice.priority);
    
    // Match category if exists
    const matchedCat = categories.find(c => c.name.toLowerCase() === notice.category.toLowerCase());
    if (matchedCat) {
      setCategoryId(matchedCat.id);
    }
  };

  const applyAIText = (text) => {
    setContent(text);
  };

  const applyAIMetadata = (metadata) => {
    setTitle(metadata.improvedTitle);
    setSummary(metadata.summary);
    setPriority(metadata.priority);

    const matchedCat = categories.find(c => c.name.toLowerCase() === metadata.category.toLowerCase());
    if (matchedCat) {
      setCategoryId(matchedCat.id);
    }
  };

  const getSelectedCategoryName = () => {
    const cat = categories.find(c => c.id === parseInt(categoryId));
    return cat ? cat.name : 'General';
  };

  return (
    <div className="container-fluid p-0 min-vh-100">
      <div className="row g-0">
        {/* Sidebar */}
        <div className="col-12 col-md-3 col-xl-2 min-vh-md-100">
          <Sidebar />
        </div>

        {/* Content Container */}
        <div className="col-12 col-md-9 col-xl-10 p-4 p-lg-5">
          {/* Header Navigation */}
          <div className="mb-4">
            <Link to="/admin/notices" className="text-decoration-none small text-secondary fw-semibold">
              <i className="bi bi-arrow-left"></i> Back to Notices
            </Link>
            <h2 className="fw-bold text-white mt-2" style={{ fontFamily: 'var(--font-display)' }}>
              {isEditMode ? 'Edit Announcement' : 'Publish Announcement'}
            </h2>
            <small className="text-secondary">{isEditMode ? 'Update board notice details' : 'Post a new circular to the student bulletin'}</small>
          </div>

          {error && <div className="alert alert-danger border-0 rounded-3 p-3 shadow" style={{ backgroundColor: 'var(--priority-high-bg)', color: 'var(--priority-high)' }}>{error}</div>}
          {successMsg && <div className="alert alert-success border-0 rounded-3 p-3 shadow" style={{ backgroundColor: 'var(--priority-low-bg)', color: 'var(--priority-low)' }}>{successMsg}</div>}

          {fetching ? (
            <div className="text-center py-5 mt-5">
              <div className="spinner-border text-info" role="status"></div>
              <p className="mt-2 text-secondary">Loading details...</p>
            </div>
          ) : (
            <div className="row g-4 animate-fade-in">
              {/* Write Form */}
              <div className="col-12 col-xl-7">
                <div className="glass-card p-4">
                  <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                    <h5 className="fw-bold m-0 text-white">Circular details</h5>
                    <button 
                      type="button" 
                      onClick={() => setShowAIHelper(true)}
                      className="btn btn-outline-info btn-sm rounded-pill px-3.5 fw-semibold shadow-sm d-flex align-items-center gap-1.5"
                    >
                      <span className="fs-6">✨</span> Open AI Assistant
                    </button>
                  </div>

                  <form onSubmit={handleSubmit}>
                    {/* Notice Title */}
                    <div className="form-group mb-3">
                      <label className="form-label small fw-semibold text-secondary">Title *</label>
                      <input 
                        type="text"
                        className="form-control"
                        placeholder="Enter notice title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>

                    {/* Notice Body Content with Voice Dictation */}
                    <div className="form-group mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <label className="form-label small fw-semibold text-secondary m-0">Content *</label>
                      </div>

                      {/* Voice Dictation Panel - Tamil & English */}
                      <div
                        className="d-flex align-items-center flex-wrap gap-2 mb-2 p-2 rounded-3"
                        style={{ background: 'rgba(20, 184, 166, 0.06)', border: '1px solid rgba(20, 184, 166, 0.2)' }}
                      >
                        <span className="small fw-semibold text-secondary d-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
                          <i className="bi bi-mic-fill text-info"></i> Voice Dictation:
                        </span>

                        <select
                          className="form-select form-select-sm py-0 px-2 rounded-pill bg-dark"
                          style={{ fontSize: '0.75rem', width: '130px', height: '26px' }}
                          value={dictationLang}
                          onChange={(e) => {
                            setDictationLang(e.target.value);
                            if (isListening && recognition) {
                              recognition.stop();
                            }
                          }}
                          disabled={loading || isListening}
                        >
                          <option value="en-US" style={{ background: 'var(--bg-app)', color: '#fff' }}>English</option>
                          <option value="ta-IN" style={{ background: 'var(--bg-app)', color: '#fff' }}>தமிழ் (Tamil)</option>
                        </select>

                        <button 
                          type="button" 
                          onClick={handleToggleDictation}
                          className={`btn btn-xs rounded-pill d-flex align-items-center gap-1.5 py-1 px-3 ${isListening ? 'animate-mic-pulse' : 'btn-outline-info'}`}
                          style={{ fontSize: '0.75rem' }}
                          title={isListening ? "Stop listening" : "Dictate via voice"}
                        >
                          <i className={`bi ${isListening ? 'bi-mic-mute-fill text-white' : 'bi-mic-fill text-info'}`}></i>
                          <span className="fw-semibold">
                            {isListening
                              ? `Listening in ${dictationLang === 'ta-IN' ? 'Tamil' : 'English'}... (Click to Stop)`
                              : `Dictate in ${dictationLang === 'ta-IN' ? 'Tamil' : 'English'}`}
                          </span>
                        </button>

                        {/* Voice Translation Toggle */}
                        <div className="form-check form-switch m-0 d-flex align-items-center gap-1.5" style={{ minHeight: 'auto' }}>
                          <input 
                            className="form-check-input mt-0" 
                            type="checkbox" 
                            id="translateVoiceCheck"
                            checked={translateVoice}
                            onChange={(e) => setTranslateVoice(e.target.checked)}
                            disabled={loading}
                            style={{ cursor: 'pointer', width: '1.8em', height: '0.9em' }}
                          />
                          <label className="form-check-label small text-secondary" htmlFor="translateVoiceCheck" style={{ fontSize: '0.75rem', cursor: 'pointer' }}>
                            {dictationLang === 'ta-IN' ? 'Auto-translate to English' : 'Auto-translate to Tamil'}
                          </label>
                        </div>

                        {isTranslatingVoice && (
                          <span className="spinner-border spinner-border-sm text-info" style={{ width: '0.8rem', height: '0.8rem' }} role="status" title="Translating voice input..."></span>
                        )}

                        {!recognition && (
                          <span className="small text-warning" style={{ fontSize: '0.7rem' }}>
                            Voice dictation isn't supported in this browser. Try Chrome or Edge.
                          </span>
                        )}
                      </div>

                      <textarea 
                        className="form-control"
                        rows="7"
                        placeholder="Enter detailed notice announcements here..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        required
                        disabled={loading}
                      ></textarea>
                    </div>

                    {/* Notice Summary */}
                    <div className="form-group mb-3">
                      <label className="form-label small fw-semibold text-secondary">Summary (Optional)</label>
                      <input 
                        type="text"
                        className="form-control"
                        placeholder="A brief 1-sentence highlight summary"
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        disabled={loading}
                      />
                    </div>

                    {/* Settings grids */}
                    <div className="row g-3 mb-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Category</label>
                        <select 
                          className="form-select"
                          value={categoryId}
                          onChange={(e) => setCategoryId(e.target.value)}
                          disabled={loading}
                        >
                          <option value="" style={{ background: 'var(--bg-app)', color: '#fff' }}>General</option>
                          {categories.map(c => <option key={c.id} value={c.id} style={{ background: 'var(--bg-app)', color: '#fff' }}>{c.name}</option>)}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Priority</label>
                        <select 
                          className="form-select"
                          value={priority}
                          onChange={(e) => setPriority(e.target.value)}
                          disabled={loading}
                        >
                          <option value="Low" style={{ background: 'var(--bg-app)', color: '#fff' }}>Low</option>
                          <option value="Medium" style={{ background: 'var(--bg-app)', color: '#fff' }}>Medium</option>
                          <option value="High" style={{ background: 'var(--bg-app)', color: '#fff' }}>High</option>
                        </select>
                      </div>
                    </div>

                    <div className="row g-3 mb-4">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Status</label>
                        <select 
                          className="form-select"
                          value={status}
                          onChange={(e) => setStatus(e.target.value)}
                          disabled={loading}
                        >
                          <option value="Published" style={{ background: 'var(--bg-app)', color: '#fff' }}>Published</option>
                          <option value="Draft" style={{ background: 'var(--bg-app)', color: '#fff' }}>Draft</option>
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Expiry Date & Time</label>
                        <input 
                          type="datetime-local"
                          className="form-control"
                          value={expiresAt}
                          onChange={(e) => setExpiresAt(e.target.value)}
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* Attachment Uploads */}
                    <div className="form-group mb-4 border border-secondary border-opacity-10 p-3 rounded-3 bg-surface">
                      <label className="form-label small fw-bold text-white d-block">Attachment File</label>
                      <small className="text-secondary d-block mb-2">Upload images (JPG, PNG) or document PDF/DOCX (Max 5MB)</small>
                      
                      {existingAttachment && (
                        <div className="d-flex align-items-center justify-content-between p-2 mb-2 bg-surface-elevated rounded border border-secondary border-opacity-10">
                          <span className="small text-truncate text-secondary">📎 {existingAttachment.file_name}</span>
                          <button type="button" className="btn btn-outline-danger btn-xs py-0 px-2 rounded" onClick={handleRemoveExistingAttachment}>
                            Remove
                          </button>
                        </div>
                      )}

                      <input 
                        type="file" 
                        className="form-control" 
                        onChange={handleFileChange}
                        disabled={loading}
                      />
                    </div>

                    {/* Pinned Checkbox */}
                    <div className="form-check mb-4">
                      <input 
                        type="checkbox" 
                        className="form-check-input"
                        id="pinCheck"
                        checked={isPinned}
                        onChange={(e) => setIsPinned(e.target.checked)}
                        disabled={loading}
                      />
                      <label className="form-check-label text-secondary fw-semibold" htmlFor="pinCheck">
                        📌 Pin this notice to the top of the Notice Board
                      </label>
                    </div>

                    {/* Actions */}
                    <div className="d-flex gap-3">
                      <button 
                        type="submit" 
                        className="btn btn-primary-gradient px-5 rounded-pill fw-semibold shadow-sm"
                        disabled={loading}
                      >
                        {loading ? <span className="spinner-border spinner-border-sm me-2"></span> : null}
                        {isEditMode ? 'Update Notice' : 'Publish Notice'}
                      </button>
                      <Link className="btn btn-secondary-custom px-4 rounded-pill fw-semibold" to="/admin/notices">Cancel</Link>
                    </div>
                  </form>
                </div>
              </div>

              {/* Notice Live Card Mockup Preview */}
              <div className="col-12 col-xl-5">
                <div className="sticky-md-top" style={{ top: '24px', zIndex: '10' }}>
                  <h5 className="fw-bold mb-3 text-white">Live Notice Board Preview</h5>
                  <p className="text-secondary small mb-3">Visualizing notice layout on the public homepage</p>
                  
                  <div className={`card notice-card ${isPinned ? 'pinned-notice' : ''} p-4`} style={{ opacity: title || content ? 1 : 0.6 }}>
                    <div className="card-body p-0 d-flex flex-column h-100">
                      <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                        <span className="category-badge">{getSelectedCategoryName()}</span>
                        <div className="d-flex align-items-center gap-2">
                          {isPinned && (
                            <span className="badge d-flex align-items-center gap-1 rounded-pill" style={{ fontSize: '0.72rem', padding: '5px 12px', background: 'rgba(99, 102, 241, 0.15)', color: '#a5b4fc', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
                              <i className="bi bi-pin-fill"></i> Pinned
                            </span>
                          )}
                          <span className={`badge rounded-pill ${priority === 'High' ? 'priority-badge-high' : priority === 'Medium' ? 'priority-badge-medium' : 'priority-badge-low'}`} style={{ fontSize: '0.72rem', padding: '5px 12px' }}>
                            {priority}
                          </span>
                        </div>
                      </div>
                      
                      <h5 className="card-title fw-bold text-white mb-2" style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)', letterSpacing: '-0.01em', lineHeight: '1.4' }}>
                        {title || 'Notice board announcement title placeholder'}
                      </h5>
                      
                      <p className="card-text text-secondary mb-4 small" style={{ minHeight: '80px', whiteSpace: 'pre-line', lineHeight: '1.6' }}>
                        {content || 'Enter announcement content body details in the form editor to generate live preview...'}
                      </p>

                      {summary && (
                        <div className="alert alert-info bg-primary bg-opacity-10 text-white border-0 rounded-3 p-3 mb-4 small" style={{ border: '1px solid rgba(99, 102, 241, 0.2) !important' }}>
                          <strong className="d-block mb-1 small text-info text-uppercase">Summary:</strong>
                          {summary}
                        </div>
                      )}

                      {file && (
                        <div className="d-flex align-items-center justify-content-between p-2 mb-4 bg-surface rounded border border-secondary border-opacity-10">
                          <span className="small text-truncate text-white">📎 {file.name}</span>
                          <span className="text-secondary small">({(file.size / (1024 * 1024)).toFixed(2)} MB)</span>
                        </div>
                      )}

                      <div className="d-flex align-items-center justify-content-between border-top border-secondary border-opacity-10 pt-3 text-muted" style={{ fontSize: '0.8rem' }}>
                        <span><i className="bi bi-calendar3"></i> Today</span>
                        <span><i className="bi bi-eye"></i> 0 views</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI Assistant Modal */}
      {showAIHelper && (
        <AIHelperModal 
          currentDraft={{ title, content }}
          onApplyNotice={applyAINotice}
          onApplyText={applyAIText}
          onApplyMetadata={applyAIMetadata}
          onClose={() => setShowAIHelper(false)}
        />
      )}
    </div>
  );
};

export default AdminNoticeForm;
