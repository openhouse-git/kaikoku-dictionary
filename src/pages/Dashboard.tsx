import { useState, useEffect } from 'react';
import { db, type CountryProgress, type SearchHistory, STAGE_LABELS } from '../db';
import { getDiplomacyLabel } from '../personas';

export function DashboardPage() {
  const [countries, setCountries] = useState<CountryProgress[]>([]);
  const [recentHistory, setRecentHistory] = useState<SearchHistory[]>([]);
  const [totalWords, setTotalWords] = useState(0);
  const [totalSearches, setTotalSearches] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const progress = await db.countryProgress.toArray();
    setCountries(progress);
    setTotalWords(progress.reduce((sum, c) => sum + c.wordCount, 0));
    
    const historyCount = await db.searchHistory.count();
    setTotalSearches(historyCount);

    const recent = await db.searchHistory
      .orderBy('searchedAt')
      .reverse()
      .limit(10)
      .toArray();
    setRecentHistory(recent);
  };

  const openCount = countries.filter(c => c.stage === 'open').length;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">📊 マイページ</h1>
      </div>

      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{totalWords}</div>
          <div className="stat-label">総語数</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalSearches}</div>
          <div className="stat-label">検索回数</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{openCount}/{countries.length}</div>
          <div className="stat-label">開国済み</div>
        </div>
      </div>

      {/* Country Progress */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '0.9rem', marginBottom: '16px', color: 'var(--gold)' }}>
          🗺️ 各国の状況
        </h3>
        {countries.map(country => (
          <div key={country.countryCode} style={{ 
            marginBottom: '16px', 
            paddingBottom: '16px',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span>
                {country.flag} {country.countryName}
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                  {country.languageName}
                </span>
              </span>
              <span className={`stage-badge ${country.stage}`}>
                {STAGE_LABELS[country.stage]}
              </span>
            </div>
            
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, (country.wordCount / 100) * 100)}%` }}
              />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              <span>{country.wordCount}/100語</span>
              <span>外交: {getDiplomacyLabel(country.diplomacyMeter)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Recent History */}
      <div className="card">
        <h3 style={{ fontSize: '0.9rem', marginBottom: '16px', color: 'var(--gold)' }}>
          📚 最近調べた言葉
        </h3>
        {recentHistory.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '16px' }}>
            まだ言葉を調べていません。<br/>検索して世界を開きましょう！
          </div>
        ) : (
          recentHistory.map((h, i) => (
            <div key={h.id} className="result-item">
              <div className="result-word">{h.word}</div>
              <div className="result-definition">{h.definition}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                {new Date(h.searchedAt).toLocaleDateString('ja-JP')}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
