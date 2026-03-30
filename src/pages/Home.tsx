import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, type CountryProgress, STAGE_LABELS } from '../db';
import { WorldMap } from '../components/WorldMap';
import { getDiplomacyLabel } from '../personas';

export function HomePage() {
  const [countries, setCountries] = useState<CountryProgress[]>([]);
  const [totalWords, setTotalWords] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryProgress | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const progress = await db.countryProgress.toArray();
    setCountries(progress);
    setTotalWords(progress.reduce((sum, c) => sum + c.wordCount, 0));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search/${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleCountryClick = (code: string) => {
    const country = countries.find(c => c.countryCode === code);
    if (country) {
      setSelectedCountry(country);
    }
  };

  const openCount = countries.filter(c => c.stage === 'open').length;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">🌏 開国辞書</h1>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="search-container">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="言葉を調べて世界を開く..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          autoFocus
        />
      </form>

      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{totalWords}</div>
          <div className="stat-label">総語数</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{openCount}/{countries.length}</div>
          <div className="stat-label">開国済み</div>
        </div>
      </div>

      {/* World Map */}
      <WorldMap
        countries={countries}
        onCountryClick={handleCountryClick}
      />

      {/* Country Grid (below map) */}
      <div className="country-grid">
        {countries.map((country, i) => (
          <div
            key={country.countryCode}
            className={`country-card ${country.stage === 'locked' ? 'locked' : ''} animate-in`}
            style={{ animationDelay: `${i * 0.05}s` }}
            onClick={() => setSelectedCountry(country)}
          >
            <div className="country-flag">{country.flag}</div>
            <div className="country-name">{country.countryName}</div>
            <span className={`stage-badge ${country.stage}`}>
              {STAGE_LABELS[country.stage]}
            </span>
            <div className="country-count">{country.wordCount}語</div>
            
            {country.stage !== 'locked' && (
              <div className="progress-bar" style={{ marginTop: '8px' }}>
                <div
                  className="progress-fill"
                  style={{ width: `${Math.min(100, (country.wordCount / 100) * 100)}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Country Detail Sheet */}
      {selectedCountry && (
        <div className="country-detail-overlay" onClick={() => setSelectedCountry(null)}>
          <div className="country-detail-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="country-detail-header">
              <div className="country-detail-flag">{selectedCountry.flag}</div>
              <div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>{selectedCountry.countryName}</h2>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  {selectedCountry.languageName}
                </span>
              </div>
            </div>

            {/* Stage */}
            <div style={{ marginBottom: '16px' }}>
              <span className={`stage-badge ${selectedCountry.stage}`} style={{ fontSize: '0.9rem', padding: '6px 12px' }}>
                {STAGE_LABELS[selectedCountry.stage]}
              </span>
              <span style={{ marginLeft: '12px', color: 'var(--text-secondary)' }}>
                {selectedCountry.wordCount}語
              </span>
            </div>

            {/* Progress */}
            <div className="progress-bar" style={{ height: '8px', marginBottom: '4px' }}>
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, (selectedCountry.wordCount / 100) * 100)}%` }}
              />
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              次のステージまで: {Math.max(0, getNextThreshold(selectedCountry.wordCount) - selectedCountry.wordCount)}語
            </div>

            {/* Diplomacy Meter */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                外交状態: {getDiplomacyLabel(selectedCountry.diplomacyMeter)}
              </div>
              <div className="diplomacy-meter">
                <div className="diplomacy-label">フォウ</div>
                <div className="diplomacy-track">
                  <div
                    className="diplomacy-thumb"
                    style={{ left: `${selectedCountry.diplomacyMeter * 100}%` }}
                  />
                </div>
                <div className="diplomacy-label">リリィ</div>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedCountry(null);
                navigate('/search');
              }}
              style={{
                width: '100%',
                padding: '12px',
                background: 'var(--gold)',
                color: 'var(--bg-deep)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              🔍 この国の言葉を調べる
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function getNextThreshold(count: number): number {
  if (count < 1) return 1;
  if (count < 10) return 10;
  if (count < 30) return 30;
  if (count < 100) return 100;
  return 200; // 同盟 (v2)
}
