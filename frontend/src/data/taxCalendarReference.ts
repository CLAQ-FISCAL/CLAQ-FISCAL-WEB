import type { ObligationCategory } from '../types';

type Tax = Extract<ObligationCategory, 'IVA' | 'INSS' | 'IRPS' | 'IRPC' | 'IS' | 'IPM' | 'IPP' | 'ISPC' | 'TAE'>;
type Translation = { en: string; pt: string };

export const TAX_TYPES: Record<Tax, Translation> = {
  IVA: { en: 'Value added tax', pt: 'Imposto sobre o Valor Acrescentado' },
  INSS: { en: 'Social security', pt: 'Segurança Social' },
  IRPS: { en: 'Personal income tax', pt: 'Imposto sobre o Rendimento das Pessoas Singulares' },
  IRPC: { en: 'Corporate income tax', pt: 'Imposto sobre o Rendimento das Pessoas Colectivas' },
  IS: { en: 'Stamp duty', pt: 'Imposto do Selo' },
  IPM: { en: 'Mining production tax', pt: 'Imposto sobre a Produção Mineira' },
  IPP: { en: 'Petroleum production tax', pt: 'Imposto sobre a Produção de Petróleo' },
  ISPC: { en: 'Simplified tax for small taxpayers', pt: 'Imposto Simplificado para Pequenos Contribuintes' },
  TAE: { en: 'Economic activity fee', pt: 'Taxa de Actividade Económica' },
};

export const TAX_DESCRIPTIONS: Record<Tax, Translation> = {
  IVA: { en: 'VAT applies to taxable supplies and imports. Filing and payment dates depend on the return and the nature of the transaction.', pt: 'O IVA incide sobre operações tributáveis e importações. Os prazos dependem da declaração e da natureza da operação.' },
  INSS: { en: 'Employers report covered remuneration and pay mandatory social security contributions for workers.', pt: 'As entidades empregadoras declaram as remunerações abrangidas e pagam as contribuições para a segurança social obrigatória.' },
  IRPS: { en: 'Personal income tax covers income earned by individuals, including employment and certain independent income.', pt: 'O IRPS incide sobre rendimentos das pessoas singulares, incluindo trabalho dependente e determinados rendimentos independentes.' },
  IRPC: { en: 'Corporate income tax covers taxable income of companies and other entities within the regime.', pt: 'O IRPC incide sobre o rendimento tributável das sociedades e outras entidades abrangidas.' },
  IS: { en: 'Stamp duty applies to specified acts, contracts and transactions under the stamp duty schedule.', pt: 'O Imposto do Selo aplica-se aos actos, contratos e operações previstos na respectiva tabela.' },
  IPM: { en: 'Mining production tax applies to qualifying mineral production under the mining tax regime.', pt: 'O IPM incide sobre a produção de produtos minerais abrangidos pelo regime fiscal mineiro.' },
  IPP: { en: 'Petroleum production tax applies to qualifying oil and gas production under the petroleum tax regime.', pt: 'O IPP incide sobre a produção de petróleo e gás abrangida pelo regime fiscal petrolífero.' },
  ISPC: { en: 'The simplified regime applies to eligible small taxpayers who have opted into it, subject to statutory conditions.', pt: 'O regime simplificado aplica-se aos pequenos contribuintes elegíveis que optaram por ele, nas condições legais.' },
  TAE: { en: 'The economic activity fee is a municipal charge connected with qualifying business activities. Local rules apply.', pt: 'A TAE é uma taxa municipal associada às actividades económicas abrangidas. Aplicam-se as regras locais.' },
};

type Rule = {
  id: string;
  taxes: Tax[];
  day: number | 'last';
  months?: number[];
  title: Translation;
  description: Translation;
  source: string;
};

const taxAuthority = 'https://www.at.gov.mz/legislacao/fiscal';
const socialSecurity = 'https://www.inss.gov.mz/direitos-e-obrigacoes-do-contribuinte/';
const mining = 'https://mireme.gov.mz/wp-content/uploads/2022/03/Decreto-28.2015-Regulamento-do-Regime-Especifico-de-Tributacao-e-de-Beneficios-Fiscais-para-a-Actividade-Mineira.pdf';
const petroleum = 'https://inp.gov.mz/politicas-e-quadro-legal/';

// Reference dates assume a calendar tax year. Applicability depends on the taxpayer,
// the tax period and any official extensions. These entries never create client records.
const rules: Rule[] = [
  { id: 'vat-digital', taxes: ['IVA'], day: 10, title: { en: 'VAT on digital purchases from non-residents', pt: 'IVA sobre aquisições digitais a não residentes' }, description: { en: 'VAT taxpayers acquiring qualifying digital services or goods from non-residents should declare and assess the VAT for the preceding month.', pt: 'Os sujeitos passivos de IVA que adquiram bens ou serviços digitais abrangidos a não residentes devem declarar e liquidar o IVA relativo ao mês anterior.' }, source: taxAuthority },
  { id: 'inss-payroll', taxes: ['INSS'], day: 10, title: { en: 'Payroll declaration and social security contributions', pt: 'Declaração de remunerações e contribuições ao INSS' }, description: { en: 'Employers submit the payroll declaration and pay the employer and employee contributions for the preceding month. INSS provides for the next working day when the deadline falls on a weekend or public holiday.', pt: 'As entidades empregadoras entregam a declaração de remunerações e pagam as contribuições da entidade e dos trabalhadores relativas ao mês anterior. O INSS prevê a passagem para o dia útil seguinte quando o prazo termina em fim de semana ou feriado.' }, source: socialSecurity },
  { id: 'digital-withholding', taxes: ['IRPS', 'IRPC'], day: 10, title: { en: 'Withholding on digital income', pt: 'Retenção sobre rendimentos digitais' }, description: { en: 'Review qualifying payments for digital goods and services and electronic money agent commissions. Where withholding applies, remit the tax within the applicable deadline.', pt: 'Verifique os pagamentos abrangidos por bens e serviços digitais e comissões de agentes de moeda electrónica. Quando haja retenção, entregue o imposto no prazo aplicável.' }, source: taxAuthority },
  { id: 'vat-credit', taxes: ['IVA'], day: 15, title: { en: 'VAT return with no payment', pt: 'Declaração de IVA sem pagamento' }, description: { en: 'Submit the preceding month’s VAT return when it shows a credit or no activity. A return may still be required when no payment is due.', pt: 'Entregue a declaração de IVA do mês anterior quando houver crédito ou ausência de operações. A declaração pode ser obrigatória mesmo sem pagamento.' }, source: taxAuthority },
  { id: 'withholding', taxes: ['IRPS', 'IRPC'], day: 20, title: { en: 'Remittance of income tax withheld', pt: 'Entrega das retenções de IRPS e IRPC' }, description: { en: 'Pay over income tax withheld in the preceding month on applicable salaries, services, rents, interest or dividends. Check the relevant withholding rules for each payment.', pt: 'Entregue o imposto retido no mês anterior sobre salários, serviços, rendas, juros ou dividendos abrangidos. Consulte as regras de retenção de cada pagamento.' }, source: taxAuthority },
  { id: 'stamp', taxes: ['IS'], day: 20, title: { en: 'Payment of stamp duty', pt: 'Pagamento do Imposto do Selo' }, description: { en: 'Entities liable for stamp duty remit amounts assessed on taxable transactions in the preceding month, using the applicable payment form.', pt: 'As entidades responsáveis entregam o imposto do selo liquidado nas operações tributáveis do mês anterior, através da guia aplicável.' }, source: taxAuthority },
  { id: 'mining', taxes: ['IPM'], day: 20, title: { en: 'Mining production tax payment', pt: 'Pagamento do Imposto sobre a Produção Mineira' }, description: { en: 'Mining rights holders assess production for the preceding month and submit the applicable return and payment. Rates depend on the mineral and applicable regime.', pt: 'Os titulares de direitos mineiros apuram a produção do mês anterior e entregam a declaração e o pagamento aplicáveis. As taxas dependem do mineral e do regime.' }, source: mining },
  { id: 'petroleum', taxes: ['IPP'], day: 20, title: { en: 'Petroleum production tax payment', pt: 'Pagamento do Imposto sobre a Produção de Petróleo' }, description: { en: 'Petroleum operators review the preceding month’s production, assess the applicable tax and file the corresponding production declaration.', pt: 'Os operadores petrolíferos apuram a produção do mês anterior, liquidam o imposto aplicável e apresentam a declaração de produção.' }, source: petroleum },
  { id: 'vat-pay', taxes: ['IVA'], day: 'last', title: { en: 'VAT return with payment', pt: 'Declaração de IVA com pagamento' }, description: { en: 'When the preceding month’s VAT return shows an amount payable, submit the return and pay the tax by the applicable deadline.', pt: 'Quando a declaração de IVA do mês anterior apurar imposto a pagar, entregue a declaração e efectue o pagamento no prazo aplicável.' }, source: taxAuthority },
  { id: 'invoice-report', taxes: ['IVA'], day: 'last', title: { en: 'Monthly reporting of invoices', pt: 'Comunicação mensal das facturas' }, description: { en: 'Taxpayers covered by the invoice reporting requirement submit the month’s invoices and equivalent documents to the Tax Authority. Check the current reporting format and exemptions.', pt: 'Os contribuintes abrangidos pela comunicação de facturas remetem à Autoridade Tributária as facturas e documentos equivalentes do mês. Confirme o formato e as exclusões em vigor.' }, source: taxAuthority },
  { id: 'ispc', taxes: ['ISPC'], day: 'last', months: [1, 4, 7, 10], title: { en: 'Quarterly ISPC payment', pt: 'Pagamento trimestral do ISPC' }, description: { en: 'Taxpayers under the simplified regime review turnover for the preceding quarter and submit the applicable declaration and payment. Check the regime’s thresholds and exemptions.', pt: 'Os contribuintes enquadrados no regime simplificado apuram o volume de negócios do trimestre anterior e entregam a declaração e o pagamento aplicáveis. Consulte os limites e exclusões do regime.' }, source: taxAuthority },
  { id: 'irpc-return', taxes: ['IRPC'], day: 'last', months: [5], title: { en: 'Annual IRPC return (Form 22)', pt: 'Declaração anual de IRPC (Modelo 22)' }, description: { en: 'For a calendar financial year, file the corporate income tax return and settle any balance due. Other financial years use deadlines relative to year end.', pt: 'Para exercícios coincidentes com o ano civil, entregue a declaração de IRPC e liquide o saldo devido. Outros exercícios têm prazos contados a partir do seu encerramento.' }, source: taxAuthority },
  ...[5, 7, 9].map((month, index): Rule => ({ id: 'irpc-pc-' + month, taxes: ['IRPC'], day: 'last', months: [month], title: { en: ['1st', '2nd', '3rd'][index] + ' IRPC payment on account', pt: (index + 1) + 'º pagamento por conta de IRPC' }, description: { en: 'Applicable companies make an advance payment towards IRPC. These dates assume a calendar financial year. For other tax years, calculate the instalment from the start of the period.', pt: 'As entidades abrangidas efectuam um adiantamento de IRPC. As datas pressupõem um exercício coincidente com o ano civil. Nos restantes casos, conte a prestação desde o início do período.' }, source: taxAuthority })),
  ...[6, 8, 10].map((month, index): Rule => ({ id: 'irpc-pec-' + month, taxes: ['IRPC'], day: 'last', months: [month], title: { en: ['1st', '2nd', '3rd'][index] + ' IRPC special payment on account', pt: (index + 1) + 'º pagamento especial por conta de IRPC' }, description: { en: 'Businesses subject to the special payment calculate the instalment using the applicable rules. Dates shown assume a calendar financial year. Other year ends change the schedule.', pt: 'As entidades abrangidas calculam a prestação segundo as regras do pagamento especial por conta. As datas pressupõem o ano civil. Outros exercícios alteram o calendário.' }, source: taxAuthority })),
  { id: 'irpc-info', taxes: ['IRPC'], day: 'last', months: [6], title: { en: 'Annual accounting and tax information', pt: 'Informação contabilística e fiscal anual' }, description: { en: 'Submit the annual accounting and tax information and relevant annexes for the previous calendar financial year. Confirm the applicable form and period.', pt: 'Entregue a informação contabilística e fiscal anual e os respectivos anexos do exercício anterior. Confirme o modelo e o período aplicáveis.' }, source: taxAuthority },
  { id: 'inss-list', taxes: ['INSS'], day: 'last', months: [6], title: { en: 'Annual nominal employee list', pt: 'Entrega da lista nominal de trabalhadores' }, description: { en: 'Employers should review the annual nominal list obligation and submit the required employee information to INSS where applicable.', pt: 'As entidades empregadoras devem verificar a obrigação da lista nominal anual e entregar ao INSS os dados dos trabalhadores abrangidos.' }, source: socialSecurity },
  { id: 'tae', taxes: ['TAE'], day: 'last', months: [3], title: { en: 'Municipal economic activity fee', pt: 'Taxa de Actividade Económica municipal' }, description: { en: 'Check the municipal fee for the activity and location of the business. This date is a reference for the annual cycle. Municipal rules and exemptions can vary.', pt: 'Consulte a taxa municipal aplicável à actividade e localização da empresa. A data é uma referência para o ciclo anual. As regras e isenções podem variar por município.' }, source: 'https://cmmaputo.gov.mz/documentos/' },
];

export function referenceDeadlines(year: number, monthIndex: number) {
  const month = monthIndex + 1;
  const last = new Date(year, month, 0).getDate();
  return rules.filter(rule => !rule.months || rule.months.includes(month)).map(rule => ({
    ...rule,
    date: `${year}-${String(month).padStart(2, '0')}-${String(rule.day === 'last' ? last : rule.day).padStart(2, '0')}`,
  })).sort((a, b) => a.date.localeCompare(b.date));
}
