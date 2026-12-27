// AUVIA's listed prices in rupees a month: catalogue.json in the EMR, 26 Dec 2026. A clinic has one plan, plus add-ons its plan does not include.
export const PLANS = [
  { id: 'basic', name: 'Clinic', price: 1500, setup: 0, about: 'Records, appointments, consultations and billing. 5 staff.', has: [] },
  { id: 'standard', name: 'Clinic Plus', price: 2499, setup: 4999, about: 'The same, with laboratory and pharmacy. 15 staff.', has: ['lab', 'pharmacy'] },
  { id: 'premium', name: 'Hospital', price: 5999, setup: 14999, about: 'All of that, with wards and beds. 40 staff.', has: ['lab', 'pharmacy', 'ipd'] },
  { id: 'reception', name: 'Receptionist only', price: 3500, setup: 0, about: 'The 24/7 AI receptionist and its appointment book, without the EMR.', has: ['calls'], only: ['chat'] },
]
export const ADDONS = [
  { id: 'calls', name: '24/7 AI receptionist', price: 3500, about: 'Answers every call and books visits.' },
  { id: 'scribe', name: 'AI scribe', price: 1000, about: 'For each doctor, with 100 minutes added every month. In beta.' },
  { id: 'chat', name: 'AI WhatsApp agent', price: 999, about: '300 patients included every month.' },
  { id: 'lab', name: 'Laboratory', price: 999, about: 'Orders, samples, results and reports.' },
  { id: 'pharmacy', name: 'Pharmacy', price: 999, about: 'Stock, batches, purchases and dispensing.' },
  { id: 'ipd', name: 'Inpatients', price: 1999, about: 'Wards, beds, admissions and discharge.' },
]
export const MINUTE = 5

export const offered = (plan) => ADDONS.filter((a) => !plan.has.includes(a.id) && (!plan.only || plan.only.includes(a.id)))
export const answers = (plan, chosen) => plan.has.includes('calls') || chosen.includes('calls')

export function monthly({ plan, chosen, minutes, doctors }) {
  const extras = offered(plan).filter((a) => chosen.includes(a.id)).reduce((sum, a) => sum + a.price * (a.id === 'scribe' ? doctors : 1), 0)
  return plan.price + extras + (answers(plan, chosen) ? minutes * MINUTE : 0)
}
