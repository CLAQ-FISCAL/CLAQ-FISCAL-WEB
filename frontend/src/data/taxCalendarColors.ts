import type { ObligationCategory } from '../types';

export const TAX_CALENDAR_COLORS: Record<ObligationCategory, string> = {
  IVA: '#2563EB',
  INSS: '#D97706',
  TAE: '#059669',
  IRPS: '#9333EA',
  IRPC: '#DB2777',
  IS: '#DC2626',
  IPM: '#0891B2',
  IPP: '#4F46E5',
  ISPC: '#A16207',
  Alvara: '#7C3AED',
  Outros: '#64748B',
};

export function calendarTaxTypes(types: ObligationCategory[]): ObligationCategory[] {
  return [...new Set(types)];
}
