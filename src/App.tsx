import { useState, useEffect, Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, NavLink } from 'react-router-dom';
import { initializeDB } from './db';
import './index.css';

// Lazy load pages for better error isolation
const HomePage = lazy(() => import('./pages/Home').then(m => ({ default: m.HomePage })));
const SearchPage = lazy(() => import('./pages/Search').then(m => ({ default: m.SearchPage })));
const DashboardPage = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.DashboardPage })));

function App() {
  const [loading, setLoading] = useState(true);
  const [loadingText, setLoadingText] = useState('辞書データを準備中...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        setLoadingText('辞書データを読み込み中...');
        await initializeDB();
        setLoadingText('準備完了！');
        await new Promise(r => setTimeout(r, 500));
        setLoading(false);
      } catch (e) {
        console.error('Failed to initialize:', e);
        const msg = e instanceof Error ? e.message : String(e);
        setError(`初期化エラー: ${msg}`);
        setLoadingText(`エラー: ${msg}`);
        // Try to continue anyway
        setTimeout(() => {
          setLoading(false);
          setError(null);
        }, 2000);
      }
    };
    init();
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-title">開国辞書</div>
        <div className="loading-spinner" />
        <div className="loading-text">{loadingText}</div>
        {error && (
          <div style={{ color: 'var(--crimson)', fontSize: '0.8rem', maxWidth: '300px', textAlign: 'center' }}>
            {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <HashRouter>
      <div className="app-container">
        <ErrorBoundary>
          <Suspense fallback={
            <div className="loading-screen">
              <div className="loading-spinner" />
              <div className="loading-text">ページを読み込み中...</div>
            </div>
          }>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/search/:query" element={<SearchPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>

        <nav className="nav-bar">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
            <span className="nav-icon">🗺️</span>
            <span>世界地図</span>
          </NavLink>
          <NavLink to="/search" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">🔍</span>
            <span>辞書</span>
          </NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">📊</span>
            <span>マイページ</span>
          </NavLink>
        </nav>
      </div>
    </HashRouter>
  );
}

// Error Boundary Component
import { Component, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page" style={{ textAlign: 'center', paddingTop: '60px' }}>
          <h2 style={{ color: 'var(--crimson)', marginBottom: '16px' }}>⚠️ エラーが発生しました</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>{this.state.errorMsg}</p>
          <button
            onClick={() => {
              this.setState({ hasError: false, errorMsg: '' });
              window.location.reload();
            }}
            style={{
              padding: '8px 24px',
              background: 'var(--gold)',
              color: 'var(--bg-deep)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontWeight: 600,
            }}
          >
            再読み込み
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default App;
