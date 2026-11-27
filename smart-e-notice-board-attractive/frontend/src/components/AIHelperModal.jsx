import React, { useState } from 'react';
import axios from 'axios';

const AIHelperModal = ({ currentDraft, onApplyNotice, onApplyText, onApplyMetadata, onClose }) => {
  const [activeTab, setActiveTab] = useState('generator');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 1. Notice Generator State
  const [genPrompt, setGenPrompt] = useState('');
  const [generatedNotice, setGeneratedNotice] = useState(null);

  // 2. Enhancer State
  const [enhanceMode, setEnhanceMode] = useState('professional');
  const [enhancedText, setEnhancedText] = useState('');

  // 3. Draft Analysis State
  const [analyzedMetadata, setAnalyzedMetadata] = useState(null);

  // 4. Duplicate Check State
  const [duplicateResult, setDuplicateResult] = useState(null);

  // Handlers
  const handleGenerateNotice = async () => {
    if (!genPrompt.trim()) return setError('Please enter a description prompt.');
    setLoading(true);
    setError('');
    setGeneratedNotice(null);
    try {
      const res = await axios.post('/api/ai/generate', { prompt: genPrompt });
      setGeneratedNotice(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to generate notice. Ensure backend and AI modules are active.');
    } finally {
      setLoading(false);
    }
  };

  const handleEnhanceText = async () => {
    if (!currentDraft.content.trim()) return setError('Notice content editor is empty. Please enter draft content first.');
    setLoading(true);
    setError('');
    setEnhancedText('');
    try {
      const res = await axios.post('/api/ai/enhance', { 
        content: currentDraft.content, 
        mode: enhanceMode 
      });
      setEnhancedText(res.data.enhanced);
    } catch (err) {
      console.error(err);
      setError('Enhancing notice text failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeDraft = async () => {
    if (!currentDraft.title.trim() || !currentDraft.content.trim()) {
      return setError('Title and Content are required in the editor to run analysis.');
    }
    setLoading(true);
    setError('');
    setAnalyzedMetadata(null);
    try {
      const res = await axios.post('/api/ai/analyze-draft', {
        title: currentDraft.title,
        content: currentDraft.content
      });
      setAnalyzedMetadata(res.data);
    } catch (err) {
      console.error(err);
      setError('AI Draft analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckDuplicates = async () => {
    if (!currentDraft.title.trim() || !currentDraft.content.trim()) {
      return setError('Title and Content are required in the editor to run check.');
    }
    setLoading(true);
    setError('');
    setDuplicateResult(null);
    try {
      const res = await axios.post('/api/ai/detect-duplicates', {
        title: currentDraft.title,
        content: currentDraft.content
      });
      setDuplicateResult(res.data);
    } catch (err) {
      console.error(err);
      setError('AI Duplicate notice detection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal show d-block animate-fade-in" tabIndex="-1" style={{ backgroundColor: 'rgba(8,7,16,0.75)', backdropFilter: 'blur(10px)', zIndex: 1060 }}>
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content modal-content-glass overflow-hidden">
          {/* Header */}
          <div className="modal-header modal-header-custom p-4">
            <h5 className="modal-title fw-bold d-flex align-items-center gap-2 text-white">
              <span className="fs-5" style={{ filter: 'drop-shadow(0 0 8px var(--primary-glow))' }}>✨</span> AI Notice Board Assistant
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          {/* Navigation Tabs */}
          <div className="bg-surface border-bottom border-secondary border-opacity-10">
            <nav className="nav nav-tabs nav-tabs-custom nav-fill px-3">
              <button 
                className={`nav-link py-3 border-0 rounded-0 fw-semibold ${activeTab === 'generator' ? 'active' : ''}`}
                onClick={() => { setActiveTab('generator'); setError(''); }}
              >
                Notice Generator
              </button>
              <button 
                className={`nav-link py-3 border-0 rounded-0 fw-semibold ${activeTab === 'enhancer' ? 'active' : ''}`}
                onClick={() => { setActiveTab('enhancer'); setError(''); }}
              >
                Writing Enhancer
              </button>
              <button 
                className={`nav-link py-3 border-0 rounded-0 fw-semibold ${activeTab === 'analyzer' ? 'active' : ''}`}
                onClick={() => { setActiveTab('analyzer'); setError(''); }}
              >
                Metadata Recommender
              </button>
              <button 
                className={`nav-link py-3 border-0 rounded-0 fw-semibold ${activeTab === 'duplicate' ? 'active' : ''}`}
                onClick={() => { setActiveTab('duplicate'); setError(''); }}
              >
                Duplicate Checker
              </button>
            </nav>
          </div>

          {/* Modal Body */}
          <div className="modal-body p-4" style={{ minHeight: '300px', maxHeight: '550px', overflowY: 'auto' }}>
            {error && <div className="alert alert-danger border-0 rounded-3 py-2 px-3 small" style={{ backgroundColor: 'var(--priority-high-bg)', color: 'var(--priority-high)' }}>{error}</div>}

            {/* TAB 1: GENERATOR */}
            {activeTab === 'generator' && (
              <div>
                <p className="text-secondary small mb-3">Provide a short sentence outlining the notice (e.g. "semester exams holiday on july 10th"). The AI will generate a complete college-grade announcement.</p>
                <div className="input-group mb-3 shadow-sm">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Describe your notice details here..."
                    value={genPrompt}
                    onChange={(e) => setGenPrompt(e.target.value)}
                    disabled={loading}
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerateNotice()}
                  />
                  <button className="btn btn-primary-gradient px-4" onClick={handleGenerateNotice} disabled={loading}>
                    {loading ? <span className="spinner-border spinner-border-sm me-1.5"></span> : <i className="bi bi-magic me-1.5"></i>}
                    Generate Notice
                  </button>
                </div>

                {generatedNotice && (
                  <div className="bg-surface p-3 rounded border border-secondary border-opacity-10 animate-fade-in">
                    <h6 className="fw-bold text-white border-bottom border-secondary border-opacity-10 pb-2 mb-3">Generated Notice Preview</h6>
                    <div className="mb-2 text-white-50"><strong className="text-white">Title:</strong> {generatedNotice.title}</div>
                    <div className="mb-2"><strong className="text-white">Category:</strong> <span className="category-badge ms-1.5">{generatedNotice.category}</span></div>
                    <div className="mb-2"><strong className="text-white">Priority:</strong> <span className="badge bg-secondary ms-1.5 text-white">{generatedNotice.priority}</span></div>
                    <div className="mb-3">
                      <strong className="text-white">Content:</strong>
                      <div className="p-3 bg-surface-elevated border border-secondary border-opacity-10 rounded text-secondary mt-1.5 small" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                        {generatedNotice.content}
                      </div>
                    </div>
                    {generatedNotice.tags && (
                      <div className="mb-3">
                        <strong className="text-white">Tags: </strong>
                        {generatedNotice.tags.map((t, i) => <span key={i} className="badge bg-dark rounded-pill me-1 text-secondary border border-secondary border-opacity-25 small">#{t}</span>)}
                      </div>
                    )}
                    <button 
                      className="btn btn-primary-gradient w-100 rounded-pill py-2.5 fw-semibold"
                      onClick={() => {
                        onApplyNotice(generatedNotice);
                        onClose();
                      }}
                    >
                      <i className="bi bi-check2-circle me-1.5"></i> Apply and Fill Editor Fields
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: WRITING ENHANCER */}
            {activeTab === 'enhancer' && (
              <div>
                <p className="text-secondary small mb-3">Upgrades your current notice draft text. Correct spelling, fix punctuation, or rewrite the body into an academic, formal writing tone.</p>
                <div className="d-flex align-items-center gap-4 mb-3">
                  <div className="form-check form-switch d-flex align-items-center gap-1.5" style={{ minHeight: 'auto' }}>
                    <input 
                      className="form-check-input mt-0" 
                      type="radio" 
                      name="enhanceRadio" 
                      id="radioGrammar" 
                      checked={enhanceMode === 'grammar'}
                      onChange={() => setEnhanceMode('grammar')}
                    />
                    <label className="form-check-label fw-semibold text-secondary small" htmlFor="radioGrammar" style={{ cursor: 'pointer' }}>Grammar & Spell Check</label>
                  </div>
                  <div className="form-check form-switch d-flex align-items-center gap-1.5" style={{ minHeight: 'auto' }}>
                    <input 
                      className="form-check-input mt-0" 
                      type="radio" 
                      name="enhanceRadio" 
                      id="radioProf" 
                      checked={enhanceMode === 'professional'}
                      onChange={() => setEnhanceMode('professional')}
                    />
                    <label className="form-check-label fw-semibold text-secondary small" htmlFor="radioProf" style={{ cursor: 'pointer' }}>Professional Upgrade</label>
                  </div>
                </div>

                <button className="btn btn-primary-gradient mb-4 px-4 fw-semibold" onClick={handleEnhanceText} disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm me-1.5"></span> : <i className="bi bi-lightning-fill me-1.5"></i>}
                  Enhance Notice Text
                </button>

                {enhancedText && (
                  <div className="row g-3 animate-fade-in">
                    <div className="col-12 col-md-6">
                      <div className="border border-secondary border-opacity-10 p-3 rounded h-100 bg-surface">
                        <strong className="d-block mb-2 text-secondary small text-uppercase">Original Draft</strong>
                        <div className="text-secondary small" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{currentDraft.content}</div>
                      </div>
                    </div>
                    <div className="col-12 col-md-6">
                      <div className="border p-3 rounded h-100 bg-surface-elevated border-info">
                        <strong className="d-block mb-2 text-info small text-uppercase">AI Suggested Enhancement</strong>
                        <div className="text-white small mb-3" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{enhancedText}</div>
                        <button 
                          className="btn btn-primary-gradient btn-sm w-100 rounded-pill py-2.5 fw-semibold"
                          onClick={() => {
                            onApplyText(enhancedText);
                            onClose();
                          }}
                        >
                          Apply Text Enhancement
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: ANALYZER / METADATA */}
            {activeTab === 'analyzer' && (
              <div>
                <p className="text-secondary small mb-3">Analyzes the draft notice in your editor to recommend matching categories, priority levels, keywords/tags, and an improved headline title.</p>
                <button className="btn btn-primary-gradient mb-4 px-4 fw-semibold" onClick={handleAnalyzeDraft} disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm me-1.5"></span> : <i className="bi bi-search me-1.5"></i>}
                  Analyze notice text
                </button>

                {analyzedMetadata && (
                  <div className="bg-surface p-3 rounded border border-secondary border-opacity-10 animate-fade-in">
                    <h6 className="fw-bold border-bottom border-secondary border-opacity-10 pb-2 mb-3 text-white">AI Metadata Recommendations</h6>
                    <div className="mb-2 text-white-50"><strong className="text-white">Improved Title:</strong> {analyzedMetadata.improvedTitle}</div>
                    <div className="mb-2"><strong className="text-white">Recommended Category:</strong> <span className="category-badge ms-1.5">{analyzedMetadata.category}</span></div>
                    <div className="mb-2"><strong className="text-white">Urgency Level:</strong> <span className="badge bg-secondary ms-1.5 text-white">{analyzedMetadata.priority}</span></div>
                    {analyzedMetadata.tags && (
                      <div className="mb-3">
                        <strong className="text-white">Generated Tags: </strong>
                        {analyzedMetadata.tags.map((t, i) => <span key={i} className="badge bg-dark rounded-pill me-1 text-secondary border border-secondary border-opacity-25 small">#{t}</span>)}
                      </div>
                    )}
                    <button 
                      className="btn btn-primary-gradient w-100 rounded-pill py-2.5 fw-semibold"
                      onClick={() => {
                        onApplyMetadata(analyzedMetadata);
                        onClose();
                      }}
                    >
                      <i className="bi bi-check2-circle me-1.5"></i> Accept and Fill Editor Metadata
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: DUPLICATE CHECKER */}
            {activeTab === 'duplicate' && (
              <div>
                <p className="text-secondary small mb-3">Queries active notices in the system and computes a word similarity score to warn you if a notice regarding the same announcement already exists.</p>
                <button className="btn btn-primary-gradient mb-4 px-4 fw-semibold" onClick={handleCheckDuplicates} disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm me-1.5"></span> : <i className="bi bi-shield-check me-1.5"></i>}
                  Scan For Duplicates
                </button>

                {duplicateResult && (
                  <div className="animate-fade-in">
                    {duplicateResult.isDuplicate ? (
                      <div className="alert border border-warning rounded-3 p-3" style={{ backgroundColor: 'var(--priority-medium-bg)', color: 'var(--priority-medium)' }}>
                        <h6 className="fw-bold d-flex align-items-center gap-2 mb-2">
                          <i className="bi bi-exclamation-triangle-fill text-warning fs-5"></i>
                          Duplicate Notice Warning! (Overlap: {(duplicateResult.similarityScore * 100).toFixed(0)}%)
                        </h6>
                        <p className="small text-white-50 mb-3">{duplicateResult.duplicateReason}</p>
                        <div className="p-2.5 border border-secondary border-opacity-10 bg-surface rounded text-truncate text-white">
                          <strong>Active Match:</strong> [Notice #{duplicateResult.matchedNotice.id}] {duplicateResult.matchedNotice.title}
                        </div>
                      </div>
                    ) : (
                      <div className="alert border-0 rounded-3 p-3 d-flex align-items-center gap-2" style={{ backgroundColor: 'var(--priority-low-bg)', color: 'var(--priority-low)' }}>
                        <i className="bi bi-check-circle-fill text-success fs-5"></i>
                        <div>
                          <strong className="d-block text-white">No Duplicates Found</strong>
                          <span className="small text-white-50">Your notice draft appears unique (word similarity: {(duplicateResult.similarityScore * 100).toFixed(0)}%). Safe to publish.</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="modal-footer modal-footer-custom bg-surface border-top">
            <button type="button" className="btn btn-secondary-custom px-4 rounded-pill btn-sm" onClick={onClose} disabled={loading}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIHelperModal;
