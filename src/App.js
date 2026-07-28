import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [uploadMessage, setUploadMessage] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [aiAnswer, setAiAnswer] = useState('');
  const [documents, setDocuments] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [summarizingId, setSummarizingId] = useState(null);
  
  // New States for Cross-Document Comparison
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [comparisonTopic, setComparisonTopic] = useState('');
  const [comparisonResult, setComparisonResult] = useState('');
  const [comparing, setComparing] = useState(false);
  
  const [loading, setLoading] = useState(false);

  const fetchDocuments = async () => {
    try {
      const response = await axios.get('https://ai-assistant-backend-7.onrender.com/documents');
      setDocuments(response.data.documents);
    } catch (error) {
      console.error('Error fetching documents:', error);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setLoading(true);
      const response = await axios.post('https://ai-assistant-backend-7.onrender.com/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadMessage(response.data.message);
      setLoading(false);
      setFile(null);
      fetchDocuments();
    } catch (error) {
      console.error('Upload error:', error);
      setUploadMessage('Failed to upload document.');
      setLoading(false);
    }
  };

  const handleDelete = async (docId) => {
    try {
      await axios.delete(`https://ai-assistant-backend-7.onrender.com/documents/${docId}`);
      setSelectedDocs(prev => prev.filter(id => id !== docId));
      fetchDocuments();
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleSummarize = async (docId) => {
    try {
      setSummarizingId(docId);
      const response = await axios.post('https://ai-assistant-backend-7.onrender.com/summarize', {
        document_id: docId
      });
      setSummaries(prev => ({ ...prev, [docId]: response.data.summary }));
      setSummarizingId(null);
    } catch (error) {
      console.error('Summarization error:', error);
      setSummarizingId(null);
    }
  };

  const handleCheckboxChange = (docId) => {
    setSelectedDocs(prev => 
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId]
    );
  };

  const handleCompare = async () => {
    if (selectedDocs.length < 2) {
      alert("Please select at least 2 documents to compare.");
      return;
    }
    try {
      setComparing(true);
      const response = await axios.post('https://ai-assistant-backend-7.onrender.com/compare', {
        document_ids: selectedDocs,
        comparison_topic: comparisonTopic || "General comparison"
      });
      setComparisonResult(response.data.comparison);
      setComparing(false);
    } catch (error) {
      console.error('Comparison error:', error);
      setComparing(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query) return;

    try {
      setLoading(true);
      const response = await axios.post('https://ai-assistant-backend-7.onrender.com/search', {
        query: query,
        n_results: 3,
      });
      setResults(response.data.results);
      setAiAnswer(response.data.ai_answer);
      setLoading(false);
    } catch (error) {
      console.error('Search error:', error);
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>AI Research & Knowledge Assistant</h1>
        <p>Assignment: RAG Q&A, Summarization, Classification & Comparison</p>
      </header>

      <main className="main-content">
        {/* Document List Panel */}
        <section className="panel doc-list-panel">
          <h2>Loaded Documents ({documents.length})</h2>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '12px' }}>
            💡 Check boxes next to documents to compare them.
          </p>
          {documents.length === 0 ? (
            <p className="no-results">No documents in memory.</p>
          ) : (
            <ul className="doc-list">
              {documents.map((doc) => (
                <li key={doc.document_id} className="doc-item-container">
                  <div className="doc-item">
                    <div className="doc-info" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '12px' }}>
                      <input 
                        type="checkbox" 
                        checked={selectedDocs.includes(doc.document_id)}
                        onChange={() => handleCheckboxChange(doc.document_id)}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <div>
                        <strong>📄 {doc.document_name}</strong>
                        <small>Pages: {doc.total_pages} | Chunks: {doc.total_chunks}</small>
                        <span className="category-badge">🏷️ {doc.category || "General Research"}</span>
                      </div>
                    </div>
                    <div className="doc-actions">
                      <button 
                        className="summarize-btn" 
                        onClick={() => handleSummarize(doc.document_id)}
                        disabled={summarizingId === doc.document_id}
                      >
                        {summarizingId === doc.document_id ? 'Summarizing...' : 'Summarize'}
                      </button>
                      <button 
                        className="delete-btn" 
                        onClick={() => handleDelete(doc.document_id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  {summaries[doc.document_id] && (
                    <div className="summary-box">
                      <h4>📋 Summary for {doc.document_name}</h4>
                      <p style={{ whiteSpace: 'pre-line' }}>{summaries[doc.document_id]}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Cross-Document Comparison Panel */}
        <section className="panel compare-panel">
          <h2>Compare Selected Documents ({selectedDocs.length})</h2>
          <input 
            type="text"
            placeholder="Enter comparison focus (optional, e.g., 'Methodology differences')"
            value={comparisonTopic}
            onChange={(e) => setComparisonTopic(e.target.value)}
            className="search-input"
          />
          <button 
            className="btn primary-btn" 
            onClick={handleCompare}
            disabled={comparing || selectedDocs.length < 2}
          >
            {comparing ? 'Comparing Documents...' : 'Compare Selected Documents'}
          </button>

          {comparisonResult && (
            <div className="summary-box" style={{ marginTop: '16px' }}>
              <h4>⚖️ Cross-Document Comparison Analysis</h4>
              <p style={{ whiteSpace: 'pre-line' }}>{comparisonResult}</p>
            </div>
          )}
        </section>

        {/* Upload Panel */}
        <section className="panel upload-panel">
          <h2>Upload Document</h2>
          <form onSubmit={handleUpload} className="upload-form">
            <input type="file" accept=".pdf" onChange={handleFileChange} />
            <button type="submit" className="btn primary-btn" disabled={loading}>
              {loading ? 'Processing...' : 'Upload PDF'}
            </button>
          </form>
          {uploadMessage && <p className="success-msg">{uploadMessage}</p>}
        </section>

        {/* Search & RAG Q&A Panel */}
        <section className="panel search-panel">
          <h2>Ask Your Assistant</h2>
          <form onSubmit={handleSearch} className="search-form">
            <input 
              type="text" 
              placeholder="Ask a question about your documents..." 
              value={query} 
              onChange={(e) => setQuery(e.target.value)} 
              className="search-input"
            />
            <button type="submit" className="btn secondary-btn" disabled={loading}>
              {loading ? 'Analyzing...' : 'Ask AI'}
            </button>
          </form>

          <div className="results-container">
            {aiAnswer && (
              <div className="ai-answer-card">
                <h3>🤖 Assistant Answer</h3>
                <p style={{ whiteSpace: 'pre-line' }}>{aiAnswer}</p>
              </div>
            )}
            <h3>Retrieved Context Chunks</h3>
            {results.length === 0 ? (
              <p className="no-results">No search results yet.</p>
            ) : (
              results.map((res, index) => (
                <div key={index} className="result-card">
                  <div className="card-meta">
                    <span className="source-tag">Source: {res.source}</span>
                    <span className="score-tag">Relevance: {(res.score * 100).toFixed(1)}%</span>
                  </div>
                  <p className="card-text">{res.content}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;