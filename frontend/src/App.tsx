import React, { useState } from 'react';
import './App.css';

const API_BASE_URL = 'http://localhost:3000/api/images'; // adjust if needed

function App() {
  const [pageUrl, setPageUrl] = useState('');
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setData(null);

    const trimmed = pageUrl.trim();
    if (!trimmed) {
      setError('Please enter a URL.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ url: trimmed }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || errBody.details || `Request failed with status ${res.status}`);
      }

      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Image Extractor</h1>
        <p>Paste a web page URL to extract and inspect all its images.</p>
      </header>

      <main className="app-main">
        <form className="url-form" onSubmit={handleSubmit}>
          <input
            type="url"
            placeholder="https://example.com"
            value={pageUrl}
            onChange={(e) => setPageUrl(e.target.value)}
            className="url-input"
          />
          <button type="submit" className="submit-button" disabled={isLoading}>
            {isLoading ? 'Fetching…' : 'Extract Images'}
          </button>
        </form>

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        )}

        {isLoading && (
          <div className="loader-wrapper">
            <div className="spinner" />
            <span>Analyzing page…</span>
          </div>
        )}

        {data && (
          <section className="results-section">
            <div className="results-header">
              <div>
                <h2>Results</h2>
                <p className="results-subtitle">
                  <a href={data.pageUrl} target="_blank" rel="noreferrer">
                    {data.pageUrl}
                  </a>
                </p>
              </div>
              <div className="pill">
                {data.imageCount} {data.imageCount === 1 ? 'image' : 'images'}
              </div>
            </div>

            {data.images.length === 0 ? (
              <p>No images found on this page.</p>
            ) : (
              <div className="image-grid">
                {data.images.map((img) => (
                  <ImageCard key={img.index + (img.src || img.originalSrc || '')} image={img} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="app-footer">
        <span>Powered by your image extraction API</span>
      </footer>
    </div>
  );
}

function ImageCard({ image }) {
  const {
    src,
    originalSrc,
    alt,
    width,
    height,
    title,
    loading,
    srcset,
    index,
  } = image;

  return (
    <article className="image-card">
      <div className="image-thumb-wrapper">
        {src ? (
          <img
            src={src}
            alt={alt || ''}
            className="image-thumb"
            loading="lazy"
          />
        ) : (
          <div className="image-placeholder">
            <span>No preview</span>
          </div>
        )}
      </div>

      <div className="image-meta">
        <div className="image-meta-row">
          <span className="label">#</span>
          <span className="value">{index}</span>
        </div>

        {alt && (
          <div className="image-meta-row">
            <span className="label">Alt</span>
            <span className="value">{alt}</span>
          </div>
        )}

        {title && (
          <div className="image-meta-row">
            <span className="label">Title</span>
            <span className="value">{title}</span>
          </div>
        )}

        {(width || height) && (
          <div className="image-meta-row">
            <span className="label">Dimensions</span>
            <span className="value">
              {width || '?'} × {height || '?'}
            </span>
          </div>
        )}

        {loading && (
          <div className="image-meta-row">
            <span className="label">Loading</span>
            <span className="value">{loading}</span>
          </div>
        )}

        {(src || originalSrc) && (
          <div className="image-meta-row">
            <span className="label">Source</span>
            <span className="value value-mono">
              <a href={src || originalSrc} target="_blank" rel="noreferrer">
                {src || originalSrc}
              </a>
            </span>
          </div>
        )}

        {srcset && srcset.length > 0 && (
          <details className="srcset-details">
            <summary>srcset ({srcset.length})</summary>
            <ul>
              {srcset.map((entry, i) => (
                <li key={i}>
                  <a href={entry.src} target="_blank" rel="noreferrer">
                    {entry.src}
                  </a>{' '}
                  {entry.descriptor && <span>({entry.descriptor})</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </article>
  );
}

export default App;