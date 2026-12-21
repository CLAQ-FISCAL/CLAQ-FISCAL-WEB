import type { ObligationTemplate } from './obligations';

// Synthetic examples for the investor import walkthrough. These never enter the rule catalogue.
export const IMPORT_DEMO_MARKER = 'CLAQ_IMPORT_V1';
export const IMPORT_DEMO_VERSION = 'demo-import-fixture-v1';

export const IMPORT_DEMO_TEMPLATES: ReadonlyArray<{ code: string; template: ObligationTemplate }> = [
  { code: 'DEMO_OBL_IVA', template: { title: 'IVA — Declaração e Pagamento', category: 'TAX', periodicity: 'MONTHLY', dueDay: 15 } },
  { code: 'DEMO_OBL_INSS', template: { title: 'INSS — Contribuição Mensal', category: 'CONTRIBUTION', periodicity: 'MONTHLY', dueDay: 10 } },
  { code: 'DEMO_OBL_IRPC', template: { title: 'IRPC — 1º Pagamento por Conta', category: 'TAX', periodicity: 'MONTHLY', dueDay: 15 } },
  { code: 'DEMO_OBL_TAE', template: { title: 'TAE — Taxa de Actividade Económica', category: 'MUNICIPAL', periodicity: 'ANNUAL', month: 3, dueDay: 31 } },
  { code: 'DEMO_OBL_ALVARA', template: { title: 'Alvará Comercial — Renovação Anual', category: 'MUNICIPAL', periodicity: 'ANNUAL', month: 2, dueDay: 28 } },
];

export function importDemoEnabled(): boolean {
  return process.env.APP_ENV === 'demo';
}
