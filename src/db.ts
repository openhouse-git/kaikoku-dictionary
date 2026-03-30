import Dexie, { type Table } from 'dexie';

// --- Types ---

export interface DictEntry {
  id?: number;
  word: string;
  definition: string;
  // Multi-language translations (populated later)
  translations?: Record<string, string>;
}

export interface SearchHistory {
  id?: number;
  word: string;
  definition: string;
  searchedAt: Date;
  // Which country codes were affected
  countryCodes: string[];
}

export interface CountryProgress {
  countryCode: string; // ISO 3166-1 alpha-2
  countryName: string;
  languageName: string;
  flag: string;
  wordCount: number;
  stage: 'locked' | 'visit' | 'letter' | 'trade' | 'open';
  diplomacyMeter: number; // 0.0 (hostile) to 1.0 (friendly)
  lastSearchedAt: Date | null;
  unlockedTrivia: string[];
}

// --- Stage thresholds ---
export const STAGE_THRESHOLDS = {
  locked: 0,
  visit: 1,    // 来訪
  letter: 10,  // 書簡
  trade: 30,   // 通商
  open: 100,   // 開国
} as const;

export function getStageForCount(count: number): CountryProgress['stage'] {
  if (count >= STAGE_THRESHOLDS.open) return 'open';
  if (count >= STAGE_THRESHOLDS.trade) return 'trade';
  if (count >= STAGE_THRESHOLDS.letter) return 'letter';
  if (count >= STAGE_THRESHOLDS.visit) return 'visit';
  return 'locked';
}

export const STAGE_LABELS: Record<CountryProgress['stage'], string> = {
  locked: '🔒 鎖国',
  visit: '📨 来訪',
  letter: '📜 書簡',
  trade: '🤝 通商',
  open: '🏯 開国',
};

// --- Initial country data ---
export const INITIAL_COUNTRIES: Omit<CountryProgress, 'wordCount' | 'stage' | 'diplomacyMeter' | 'lastSearchedAt' | 'unlockedTrivia'>[] = [
  { countryCode: 'US', countryName: 'アメリカ', languageName: '英語', flag: '🇺🇸' },
  { countryCode: 'FR', countryName: 'フランス', languageName: 'フランス語', flag: '🇫🇷' },
  { countryCode: 'DE', countryName: 'ドイツ', languageName: 'ドイツ語', flag: '🇩🇪' },
  { countryCode: 'KR', countryName: '韓国', languageName: '韓国語', flag: '🇰🇷' },
  { countryCode: 'CN', countryName: '中国', languageName: '中国語', flag: '🇨🇳' },
  { countryCode: 'ES', countryName: 'スペイン', languageName: 'スペイン語', flag: '🇪🇸' },
  { countryCode: 'IT', countryName: 'イタリア', languageName: 'イタリア語', flag: '🇮🇹' },
];

// --- Database ---
class KaikokuDB extends Dexie {
  dictEntries!: Table<DictEntry>;
  searchHistory!: Table<SearchHistory>;
  countryProgress!: Table<CountryProgress>;

  constructor() {
    super('KaikokuDictionary');
    this.version(1).stores({
      dictEntries: '++id, word',
      searchHistory: '++id, word, searchedAt',
      countryProgress: 'countryCode',
    });
  }
}

export const db = new KaikokuDB();

// --- DB initialization ---
export async function initializeDB() {
  // Initialize country progress if empty
  const count = await db.countryProgress.count();
  if (count === 0) {
    const countries: CountryProgress[] = INITIAL_COUNTRIES.map(c => ({
      ...c,
      wordCount: 0,
      stage: 'locked' as const,
      diplomacyMeter: 0.5, // neutral start
      lastSearchedAt: null,
      unlockedTrivia: [],
    }));
    await db.countryProgress.bulkAdd(countries);
  }

  // Load dictionary data if empty
  const dictCount = await db.dictEntries.count();
  if (dictCount === 0) {
    console.log('Loading dictionary data...');
    const res = await fetch('/data/ejdict.json');
    const entries: { word: string; definition: string }[] = await res.json();
    
    // Batch insert for performance
    const batchSize = 5000;
    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      await db.dictEntries.bulkAdd(batch);
      console.log(`Loaded ${Math.min(i + batchSize, entries.length)}/${entries.length} entries`);
    }
    console.log('Dictionary loaded!');
  }
}

// --- Search function ---
export async function searchWord(query: string): Promise<DictEntry[]> {
  if (!query.trim()) return [];
  
  const q = query.trim().toLowerCase();
  
  // Exact match first
  const exact = await db.dictEntries
    .where('word')
    .equalsIgnoreCase(q)
    .toArray();
  
  // Prefix match
  const prefix = await db.dictEntries
    .where('word')
    .startsWithIgnoreCase(q)
    .limit(20)
    .toArray();
  
  // Deduplicate
  const seen = new Set<number>();
  const results: DictEntry[] = [];
  for (const entry of [...exact, ...prefix]) {
    if (entry.id && !seen.has(entry.id)) {
      seen.add(entry.id);
      results.push(entry);
    }
  }
  
  return results.slice(0, 20);
}

// --- Record search ---
export async function recordSearch(entry: DictEntry) {
  // Get all countries
  const allCountries = await db.countryProgress.toArray();
  const countryCodes = allCountries.map(c => c.countryCode);
  
  // Add to history
  await db.searchHistory.add({
    word: entry.word,
    definition: entry.definition,
    searchedAt: new Date(),
    countryCodes,
  });
  
  // Update ALL countries' progress
  // (MVP: every English word search counts toward all countries)
  for (const country of allCountries) {
    const newCount = country.wordCount + 1;
    const newStage = getStageForCount(newCount);
    
    // Diplomacy meter moves toward friendly with more words
    const newMeter = Math.min(1.0, country.diplomacyMeter + 0.005);
    
    await db.countryProgress.update(country.countryCode, {
      wordCount: newCount,
      stage: newStage,
      diplomacyMeter: newMeter,
      lastSearchedAt: new Date(),
    });
  }
}
