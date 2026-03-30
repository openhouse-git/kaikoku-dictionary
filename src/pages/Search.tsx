import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { searchWord, recordSearch, db, type DictEntry, type CountryProgress } from '../db';
import { getTheoComment, getCountryComment, getDiplomacyLabel } from '../personas';

export function SearchPage() {
  const { query: urlQuery } = useParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState(urlQuery || '');
  const [results, setResults] = useState<DictEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<DictEntry | null>(null);
  const [theoComment, setTheoComment] = useState('');
  const [countryComment, setCountryComment] = useState('');
  const [usProgress, setUsProgress] = useState<CountryProgress | null>(null);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSelectedEntry(null);
      setSearched(false);
      return;
    }
    const r = await searchWord(q);
    setResults(r);
    setSearched(true);
    
    // Auto-select first result
    if (r.length > 0) {
      selectEntry(r[0]);
    } else {
      setSelectedEntry(null);
    }
  }, []);

  useEffect(() => {
    if (urlQuery) {
      setSearchQuery(urlQuery);
      doSearch(urlQuery);
    }
  }, [urlQuery, doSearch]);

  const selectEntry = async (entry: DictEntry) => {
    setSelectedEntry(entry);
    
    // Record search
    await recordSearch(entry);
    
    // Generate persona comments
    setTheoComment(getTheoComment(entry.word));
    
    // Get US progress for country comment
    const us = await db.countryProgress.get('US');
    if (us) {
      setUsProgress(us);
      setCountryComment(getCountryComment(entry.word, us.countryName, us.diplomacyMeter));
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search/${encodeURIComponent(searchQuery.trim())}`, { replace: true });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    // Live search with debounce-like behavior
    if (val.length >= 2) {
      doSearch(val);
    } else if (val.length === 0) {
      setResults([]);
      setSelectedEntry(null);
      setSearched(false);
    }
  };

  return (
    <div className="page">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="search-container">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="英単語を検索..."
          value={searchQuery}
          onChange={handleInputChange}
          autoFocus
        />
      </form>

      {/* Selected Entry Detail */}
      {selectedEntry && (
        <div className="card animate-in" style={{ marginBottom: '16px' }}>
          <div className="result-word" style={{ fontSize: '1.4rem', marginBottom: '8px' }}>
            {selectedEntry.word}
          </div>
          <div style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.9rem' }}>
            {selectedEntry.definition}
          </div>

          {/* Multi-language hints (MVP: placeholder) */}
          <div style={{ 
            marginTop: '16px', 
            padding: '12px',
            background: 'rgba(255,255,255,0.03)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}>
            <div style={{ marginBottom: '4px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              🌐 多言語
            </div>
            <div>🇺🇸 {selectedEntry.word}</div>
            <div style={{ opacity: 0.5 }}>🇫🇷 🇩🇪 🇰🇷 🇨🇳 🇪🇸 🇮🇹 — coming soon</div>
          </div>

          {/* Persona Comments */}
          <div style={{ marginTop: '16px' }}>
            {/* セオ（常に表示） */}
            <div className="persona-comment theo">
              <div className="persona-name theo">🧠 セオ</div>
              {theoComment}
            </div>

            {/* 相手国コメント */}
            {usProgress && (
              <div className="persona-comment country">
                <div className="persona-name country">{usProgress.flag} {usProgress.countryName}</div>
                {countryComment}
              </div>
            )}
          </div>

          {/* Diplomacy Meter */}
          {usProgress && (
            <div style={{ marginTop: '16px' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                外交状態: {getDiplomacyLabel(usProgress.diplomacyMeter)}
              </div>
              <div className="diplomacy-meter">
                <div className="diplomacy-label">フォウ</div>
                <div className="diplomacy-track">
                  <div
                    className="diplomacy-thumb"
                    style={{ left: `${usProgress.diplomacyMeter * 100}%` }}
                  />
                </div>
                <div className="diplomacy-label">リリィ</div>
              </div>
            </div>
          )}

          {/* Country progress update */}
          <div style={{ 
            marginTop: '12px',
            fontSize: '0.75rem',
            color: 'var(--gold)',
            textAlign: 'center',
          }}>
            🇺🇸 +1語 → {usProgress?.wordCount}語
          </div>
        </div>
      )}

      {/* Result List */}
      {searched && results.length === 0 && (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>
          該当する単語が見つかりません
        </div>
      )}

      {results.length > 1 && (
        <div className="card" style={{ padding: 0 }}>
          {results.map((entry, i) => (
            <div
              key={entry.id}
              className={`result-item animate-in ${selectedEntry?.id === entry.id ? 'selected' : ''}`}
              style={{ 
                animationDelay: `${i * 0.03}s`,
                background: selectedEntry?.id === entry.id ? 'rgba(212, 168, 71, 0.08)' : 'transparent',
              }}
              onClick={() => selectEntry(entry)}
            >
              <div className="result-word">{entry.word}</div>
              <div className="result-definition">{entry.definition}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
