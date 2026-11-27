import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { getFileUrl } from '../config/api';

const NoticeModal = ({ notice, onClose, onSpeak, onStopSpeak, isSpeaking, isPaused, onPauseSpeak }) => {
  const [activeLang, setActiveLang] = useState('English');
  const [translatedTitle, setTranslatedTitle] = useState(notice.title);
  const [translatedSummary, setTranslatedSummary] = useState(notice.summary || '');
  const [translatedContent, setTranslatedContent] = useState(notice.content);
  const [translating, setTranslating] = useState(false);
  const [speechRate, setSpeechRate] = useState(1);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [voices, setVoices] = useState([]);
  
  const shouldSpeakRef = useRef(false);

  // Fetch available Web Speech API voices
  useEffect(() => {
    const loadVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      // Filter for English and Tamil voices if possible
      const filtered = allVoices.filter(v => v.lang.includes('en') || v.lang.includes('ta'));
      setVoices(filtered.length > 0 ? filtered : allVoices);
      if (filtered.length > 0) {
        setSelectedVoice(filtered[0].name);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  // When language tab changes, load translated content (Title, Summary, and Content)
  useEffect(() => {
    if (activeLang === 'English') {
      setTranslatedTitle(notice.title);
      setTranslatedSummary(notice.summary || '');
      setTranslatedContent(notice.content);
      return;
    }

    const translate = async () => {
      setTranslating(true);
      try {
        const [titleRes, summaryRes, contentRes] = await Promise.all([
          axios.post('/api/ai/translate', {
            content: notice.title,
            language: activeLang
          }),
          notice.summary ? axios.post('/api/ai/translate', {
            content: notice.summary,
            language: activeLang
          }) : Promise.resolve({ data: { translated: '' } }),
          axios.post('/api/ai/translate', {
            content: notice.content,
            language: activeLang
          })
        ]);

        const tTitle = titleRes.data.translated;
        const tSummary = summaryRes.data.translated;
        const tContent = contentRes.data.translated;

        setTranslatedTitle(tTitle);
        setTranslatedSummary(tSummary);
        setTranslatedContent(tContent);

        if (shouldSpeakRef.current) {
          shouldSpeakRef.current = false;
          const textToRead = `${tTitle}. ${tSummary}. ${tContent}`;
          const targetLangCode = 'ta';
          const matchingVoice = voices.find(v => v.lang.toLowerCase().includes(targetLangCode));
          onSpeak(textToRead, matchingVoice ? matchingVoice.name : selectedVoice, speechRate);
        }
      } catch (err) {
        console.error('Translation failed', err);
        setTranslatedContent(`Error translating notice into ${activeLang}. Please check AI service connectivity.`);
        shouldSpeakRef.current = false;
      } finally {
        setTranslating(false);
      }
    };

    translate();
  }, [activeLang, notice, voices, selectedVoice, speechRate]);

  // Automatically update selected voice when language tab changes
  useEffect(() => {
    if (voices.length === 0) return;
    
    // Try to find a voice that matches activeLang
    const targetLangCode = activeLang === 'Tamil' ? 'ta' : 'en';
    const matchingVoice = voices.find(v => v.lang.toLowerCase().includes(targetLangCode));
    
    if (matchingVoice) {
      setSelectedVoice(matchingVoice.name);
    }
  }, [activeLang, voices]);

  const selectedVoiceObj = voices.find(v => v.name === selectedVoice);
  const isVoiceLangMismatch = activeLang === 'Tamil' && (!selectedVoiceObj || !selectedVoiceObj.lang.toLowerCase().includes('ta'));

  const handleSpeak = () => {
    // Speak translated title + summary + content
    const textToRead = `${translatedTitle}. ${translatedSummary}. ${translatedContent}`;
    onSpeak(textToRead, selectedVoice, speechRate);
  };

  const handleTranslateAndSpeakTamil = () => {
    if (activeLang === 'Tamil') {
      // Already in Tamil, just speak
      const textToRead = `${translatedTitle}. ${translatedSummary}. ${translatedContent}`;
      const targetLangCode = 'ta';
      const matchingVoice = voices.find(v => v.lang.toLowerCase().includes(targetLangCode));
      onSpeak(textToRead, matchingVoice ? matchingVoice.name : selectedVoice, speechRate);
    } else {
      // Set speaking flag and switch tab to trigger translation
      shouldSpeakRef.current = true;
      setActiveLang('Tamil');
    }
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'High': return 'priority-badge-high';
      case 'Medium': return 'priority-badge-medium';
      case 'Low': return 'priority-badge-low';
      default: return 'bg-light text-dark';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="modal show d-block animate-fade-in" tabIndex="-1" style={{ backgroundColor: 'rgba(8,7,16,0.75)', backdropFilter: 'blur(10px)', zIndex: 1050 }}>
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content modal-content-glass overflow-hidden">
          {/* Modal Header */}
          <div className="modal-header modal-header-custom p-4 text-white">
            <div>
              <span className="badge category-badge mb-2">{notice.category_name || 'General'}</span>
              <h4 className="modal-title fw-bold" id="noticeModalLabel" style={{ fontSize: '1.5rem', fontFamily: 'var(--font-display)' }}>{translatedTitle}</h4>
              <div className="d-flex align-items-center gap-3 text-secondary mt-2" style={{ fontSize: '0.8rem' }}>
                <span className="text-secondary"><i className="bi bi-calendar3 text-info"></i> {formatDate(notice.created_at)}</span>
                <span className="text-secondary"><i className="bi bi-eye text-info"></i> {notice.views_count} Views</span>
                {notice.expires_at && (
                  <span className="text-danger fw-semibold"><i className="bi bi-clock-history"></i> Expires: {new Date(notice.expires_at).toLocaleDateString()}</span>
                )}
              </div>
            </div>
            <button type="button" className="btn-close btn-close-white align-self-start" onClick={onClose}></button>
          </div>

          {/* Modal Body */}
          <div className="modal-body p-4">
            {/* AI Translate Tabs */}
            <div className="d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-10 pb-3 mb-3 flex-wrap gap-2">
              <span className="text-secondary small fw-medium">
                <span className="ai-pulse-glow"></span>AI-Powered translation:
              </span>
              <div className="nav nav-pills" id="langTabs" role="tablist">
                {['English', 'Tamil'].map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setActiveLang(lang)}
                    className={`nav-link py-1.5 px-3.5 rounded-pill btn-sm border-0 me-2 fw-semibold ${activeLang === lang ? 'active btn-primary-gradient text-white' : 'bg-surface text-secondary'}`}
                  >
                    {lang === 'Tamil' ? 'தமிழ் (Tamil)' : 'English'}
                  </button>
                ))}
              </div>
            </div>

            {/* Notice Summary */}
            {translatedSummary && !translating && (
              <div className="alert alert-info bg-primary bg-opacity-10 text-white border-0 rounded-3 p-3 mb-3 small" style={{ border: '1px solid rgba(99, 102, 241, 0.2) !important' }}>
                <strong className="d-block mb-1 small text-uppercase tracking-wide text-info">Summary:</strong>
                {translatedSummary}
              </div>
            )}

            {/* Notice Content (Translating loader / translated content) */}
            <div className="notice-detailed-content mb-4 bg-surface p-4 rounded-3 border" style={{ minHeight: '150px', whiteSpace: 'pre-line', borderColor: 'var(--border-color) !important' }}>
              {translating ? (
                <div className="text-center py-4">
                  <div className="spinner-border spinner-border-sm text-info" role="status"></div>
                  <span className="ms-2 text-secondary small">Translating notice...</span>
                </div>
              ) : (
                <p className="m-0 lead text-white" style={{ fontSize: '1rem', lineHeight: '1.7', opacity: 0.95 }}>{translatedContent}</p>
              )}
            </div>

            {/* Attachment display (if exists) */}
            {notice.attachments && notice.attachments.length > 0 && (
              <div className="attachment-section border border-secondary border-opacity-10 p-3 rounded-3 mb-4 bg-surface">
                <h6 className="fw-bold mb-3 d-flex align-items-center gap-2 text-white">
                  <i className="bi bi-paperclip text-info fs-5"></i> Attachment
                </h6>
                {notice.attachments.map((file, idx) => {
                  const isImage = file.file_type && file.file_type.startsWith('image/');
                  return (
                    <div key={idx}>
                      {isImage ? (
                        <div className="text-center mb-3">
                          <img 
                            src={getFileUrl(file.file_path)} 
                            alt={file.file_name} 
                            className="img-fluid rounded border shadow-sm max-height-300"
                            style={{ maxHeight: '350px', objectFit: 'contain', borderColor: 'var(--border-color)' }}
                          />
                        </div>
                      ) : null}
                      <div className="d-flex align-items-center justify-content-between p-2.5 bg-surface-elevated rounded border border-secondary border-opacity-10">
                        <div className="d-flex align-items-center gap-2 overflow-hidden">
                          <i className={`bi ${isImage ? 'bi-file-earmark-image' : 'bi-file-earmark-pdf'} text-info fs-5`}></i>
                          <span className="text-truncate small text-white">{file.file_name}</span>
                          <span className="text-secondary small">({(file.file_size / (1024 * 1024)).toFixed(2)} MB)</span>
                        </div>
                        <a 
                          href={getFileUrl(file.file_path)} 
                          download={file.file_name} 
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline-info btn-sm rounded-pill px-3.5 fw-semibold"
                        >
                          <i className="bi bi-download me-1"></i> Download
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Accessibility Speech Controls Toolbar */}
            <div className="bg-surface-elevated text-white rounded-4 p-3 d-flex flex-wrap align-items-center justify-content-between gap-3 shadow-sm border border-secondary border-opacity-10">
              <div className="d-flex align-items-center gap-2">
                {isSpeaking && !isPaused ? (
                  <div className="equalizer-wave me-2" title="Reading aloud...">
                    <span className="equalizer-wave-bar"></span>
                    <span className="equalizer-wave-bar"></span>
                    <span className="equalizer-wave-bar"></span>
                    <span className="equalizer-wave-bar"></span>
                    <span className="equalizer-wave-bar"></span>
                  </div>
                ) : (
                  <span className="fs-5 me-1">🎙️</span>
                )}
                <div>
                  <span className="fw-bold d-block small lh-1 text-white">Accessibility Voice Reader</span>
                  <small className="text-secondary" style={{ fontSize: '0.7rem' }}>Web Speech Synthesizer</small>
                </div>
              </div>

              {/* Controls */}
              <div className="d-flex align-items-center gap-2">
                {isSpeaking ? (
                  <>
                    <button 
                      className={`btn btn-sm btn-outline-warning rounded-circle d-flex align-items-center justify-content-center`} 
                      onClick={onPauseSpeak}
                      style={{ width: '34px', height: '34px', padding: 0 }}
                      title={isPaused ? "Resume Reading" : "Pause Reading"}
                    >
                      <i className={`bi ${isPaused ? 'bi-play-fill' : 'bi-pause-fill'}`}></i>
                    </button>
                    <button 
                      className="btn btn-sm btn-danger rounded-circle d-flex align-items-center justify-content-center" 
                      onClick={onStopSpeak}
                      style={{ width: '34px', height: '34px', padding: 0 }}
                      title="Stop Reading"
                    >
                      <i className="bi bi-stop-fill"></i>
                    </button>
                  </>
                ) : (
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <button 
                      className="btn btn-sm btn-primary-gradient rounded-pill px-3.5 d-flex align-items-center gap-1.5 fw-semibold" 
                      onClick={handleSpeak}
                      disabled={translating}
                      title="Read notice in active language"
                    >
                      <i className="bi bi-volume-up-fill"></i> Read Aloud
                    </button>
                    <button 
                      className="btn btn-sm btn-success rounded-pill px-3.5 d-flex align-items-center gap-1.5 fw-semibold" 
                      onClick={handleTranslateAndSpeakTamil}
                      disabled={translating}
                      title="Translate notice and hear in Tamil"
                    >
                      <i className="bi bi-translate text-white"></i> Tamil Voice (தமிழ் ஒலி)
                    </button>
                  </div>
                )}
              </div>

              {/* Speed & Voice select settings */}
              <div className="d-flex align-items-center gap-2 flex-grow-1 flex-md-grow-0" style={{ minWidth: '150px' }}>
                <div className="d-flex align-items-center gap-1.5 w-100">
                  <small className="text-secondary small" style={{ fontSize: '0.7rem' }}>Speed:</small>
                  <select 
                    className="form-select form-select-sm bg-dark text-white border-0 py-0 px-2 rounded-pill" 
                    style={{ fontSize: '0.7rem', width: '65px', height: '24px' }}
                    value={speechRate}
                    onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                  >
                    <option value="0.75">0.75x</option>
                    <option value="1">1.0x</option>
                    <option value="1.25">1.25x</option>
                    <option value="1.5">1.5x</option>
                    <option value="2">2.0x</option>
                  </select>
                </div>

                {voices.length > 0 && (
                  <select
                    className="form-select form-select-sm bg-dark text-white border-0 py-0 px-2 rounded-pill w-100"
                    style={{ fontSize: '0.7rem', maxWidth: '140px', height: '24px' }}
                    value={selectedVoice}
                    onChange={(e) => setSelectedVoice(e.target.value)}
                  >
                    {voices.map((v, i) => (
                      <option key={i} value={v.name}>{v.name} ({v.lang})</option>
                    ))}
                  </select>
                )}
              </div>

              {isVoiceLangMismatch && (
                <div className="w-100 border-top border-secondary border-opacity-25 pt-2 text-warning" style={{ fontSize: '0.75rem' }}>
                  <i className="bi bi-exclamation-triangle-fill me-1"></i>
                  Tamil voice engine not detected on your system. Speech synthesis will fallback to default system voice.
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="modal-footer modal-footer-custom border-0 p-3">
            <button type="button" className="btn btn-secondary-custom px-4 rounded-pill btn-sm" onClick={onClose}>Close Notice</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoticeModal;
