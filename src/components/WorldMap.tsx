import { memo, useMemo } from 'react';
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from 'react-simple-maps';
import type { CountryProgress } from '../db';

const GEO_URL = '/data/world-110m.json';

// ISO 3166-1 numeric → alpha-2 mapping for our 7 target countries
const NUMERIC_TO_ALPHA2: Record<string, string> = {
  '840': 'US', // United States
  '250': 'FR', // France
  '276': 'DE', // Germany
  '410': 'KR', // South Korea
  '156': 'CN', // China
  '724': 'ES', // Spain
  '380': 'IT', // Italy
};

// Stage to color mapping
const STAGE_COLORS: Record<string, string> = {
  locked: '#1a1a3e',
  visit: '#6b3fa0',
  letter: '#2070a0',
  trade: '#1e8050',
  open: '#d4a847',
};

interface WorldMapProps {
  countries: CountryProgress[];
  onCountryClick?: (countryCode: string) => void;
}

export const WorldMap = memo(function WorldMap({ countries, onCountryClick }: WorldMapProps) {
  const countryMap = useMemo(() => {
    const map: Record<string, CountryProgress> = {};
    for (const c of countries) {
      map[c.countryCode] = c;
    }
    return map;
  }, [countries]);

  const getCountryColor = (geoId: string): string => {
    const alpha2 = NUMERIC_TO_ALPHA2[geoId];
    if (!alpha2) return '#111128'; // Non-target country: dark background
    const progress = countryMap[alpha2];
    if (!progress) return '#111128';
    return STAGE_COLORS[progress.stage] || STAGE_COLORS.locked;
  };

  const isTargetCountry = (geoId: string): boolean => {
    return geoId in NUMERIC_TO_ALPHA2;
  };

  return (
    <div className="world-map-container">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{
          scale: 120,
          center: [20, 20],
        }}
        width={460}
        height={260}
        style={{ width: '100%', height: 'auto' }}
      >
        <ZoomableGroup>
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const geoId = geo.id;
                const isTarget = isTargetCountry(geoId);
                const alpha2 = NUMERIC_TO_ALPHA2[geoId];
                
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={getCountryColor(geoId)}
                    stroke={isTarget ? 'rgba(212, 168, 71, 0.4)' : 'rgba(255,255,255,0.05)'}
                    strokeWidth={isTarget ? 1 : 0.3}
                    style={{
                      default: {
                        outline: 'none',
                        transition: 'fill 0.3s ease',
                      },
                      hover: {
                        fill: isTarget ? '#3a3a7e' : '#1a1a3e',
                        outline: 'none',
                        cursor: isTarget ? 'pointer' : 'default',
                      },
                      pressed: {
                        fill: isTarget ? '#4a4a8e' : '#1a1a3e',
                        outline: 'none',
                      },
                    }}
                    onClick={() => {
                      if (isTarget && alpha2 && onCountryClick) {
                        onCountryClick(alpha2);
                      }
                    }}
                  />
                );
              })
            }
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>
      
      {/* Legend */}
      <div className="map-legend">
        <span className="legend-item">
          <span className="legend-dot" style={{ background: STAGE_COLORS.locked }} />鎖国
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: STAGE_COLORS.visit }} />来訪
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: STAGE_COLORS.letter }} />書簡
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: STAGE_COLORS.trade }} />通商
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: STAGE_COLORS.open }} />開国
        </span>
      </div>
    </div>
  );
});
