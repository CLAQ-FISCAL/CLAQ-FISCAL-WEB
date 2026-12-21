import React from 'react';
import { calendarTaxTypes, TAX_CALENDAR_COLORS } from '../data/taxCalendarColors';
import type { ObligationCategory } from '../types';

export function TaxCalendarDots({ types }: { types: ObligationCategory[] }) {
  const unique = calendarTaxTypes(types);
  if (!unique.length) return null;
  return (
    <span role="img" aria-label={unique.join(', ')} title={unique.join(', ')}
      style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
      {unique.map(type => <span key={type} aria-hidden="true" style={{
        width: '8px', height: '8px', borderRadius: '50%', backgroundColor: TAX_CALENDAR_COLORS[type],
        flexShrink: 0,
      }} />)}
    </span>
  );
}
