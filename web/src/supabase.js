import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — copy .env.example to .env.local')

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing')

export const ROLE_LABEL = { exporter: 'Exporter', importer: 'Importer', agent: 'Agent / broker', financier: 'Financial institution', partner: 'Institutional partner' }
export const TIER_LABEL = { self_declared: 'Self-declared', documents_checked: 'Documents checked', registry_checked: 'Registry checked', field_verified: 'Field verified' }
export const DOC_LABEL = {
  business_registration: 'Business registration', export_licence: 'Export licence', tax_certificate: 'Tax compliance certificate',
  quality_certificate: 'Quality certificate', phytosanitary_certificate: 'Phytosanitary certificate', invoice: 'Past invoice',
  national_id: 'National ID', driving_licence: 'Driving licence', broker_licence: 'Broker licence', code_of_conduct: 'Signed OXL code of conduct',
  member_list: 'Member / farmer list', representative_id: 'ID of a director or representative', other: 'Other',
}
// Identity documents: never shown to lenders; stored under '<org id>/identity/…'
export const IDENTITY_TYPES = ['national_id', 'driving_licence', 'representative_id']
// Which document types each kind of organisation is asked for
export const DOC_TYPES_FOR = {
  agent: ['national_id', 'driving_licence', 'broker_licence', 'code_of_conduct', 'other'],
  default: ['business_registration', 'representative_id', 'national_id', 'driving_licence', 'export_licence', 'tax_certificate', 'quality_certificate', 'phytosanitary_certificate', 'invoice', 'other'],
  // by how a seller or buyer trades (organisations.entity_type)
  individual: ['national_id', 'export_licence', 'quality_certificate', 'phytosanitary_certificate', 'invoice', 'other'],
  enterprise: ['business_registration', 'representative_id', 'export_licence', 'tax_certificate', 'quality_certificate', 'phytosanitary_certificate', 'invoice', 'other'],
  cooperative: ['business_registration', 'representative_id', 'member_list', 'export_licence', 'quality_certificate', 'phytosanitary_certificate', 'invoice', 'other'],
  trader: ['national_id', 'business_registration', 'broker_licence', 'export_licence', 'tax_certificate', 'phytosanitary_certificate', 'invoice', 'other'],
}
export const docTypesFor = (org) => DOC_TYPES_FOR[org?.role === 'agent' ? 'agent' : org?.entity_type]
  ?? (['financier', 'partner'].includes(org?.role) ? ['business_registration', 'representative_id', 'tax_certificate', 'other'] : DOC_TYPES_FOR.default)

// Pinned business location: automatic check, then OXL review (Richmond, 13 Nov 2026)
export const GEO_LABEL = {
  none: 'Not pinned', auto_ok: 'Pinned · automatic check passed', auto_flagged: 'Pinned · needs a look',
  verified: 'Location confirmed by OXL', rejected: 'Location rejected by OXL',
}
export const GEO_STYLE = {
  none: 'bg-gray-100 text-navy/60', auto_ok: 'bg-sky-100 text-sky-800', auto_flagged: 'bg-amber-100 text-amber-800',
  verified: 'bg-leaf/10 text-leaf', rejected: 'bg-red-100 text-red-800',
}
export const mapsLink = (lat, lon) => `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
export const earthLink = (lat, lon) => `https://earth.google.com/web/@${lat},${lon},300a,800d,35y,0h,0t,0r`

// How an exporter or importer trades (Richmond, 11 Nov 2026)
export const ENTITY_LABEL = { individual: 'Individual', enterprise: 'Registered enterprise', cooperative: 'Cooperative / farmer group', trader: 'Trader / broker' }
export const ENTITY_HINT = {
  individual: 'I sell or buy for myself, not through a company',
  enterprise: 'A registered business trading its own goods',
  cooperative: 'A group selling its members\u2019 produce',
  trader: 'I trade produce that belongs to others, for a commission',
}
export const CONSENT_LABEL = { in_app: 'Given in the app', signed_form: 'Signed consent form', recorded_verbal: 'Recorded verbal consent' }
// Kinds of trade finance a trader can ask for and a lender can say it provides (Richmond, Dec 2026).
// The list is grouped so it stays easy to read; "other" is described in its own field, not in the purpose.
export const FINANCE_GROUPS = [
  { name: 'Before the goods ship', keys: ['working_capital', 'pre_export', 'pre_shipment_export', 'purchase_order', 'inventory_warehouse'] },
  { name: 'Letters of credit and guarantees', keys: ['letter_of_credit', 'sblc', 'bank_guarantee', 'documentary_collection'] },
  { name: 'After the goods ship, and supply chain', keys: ['invoice', 'post_shipment', 'supply_chain_finance', 'forfaiting'] },
  { name: 'Risk cover and equipment', keys: ['trade_credit_insurance', 'equipment'] },
  { name: 'Something else', keys: ['other'] },
]
export const FINANCE_TYPE_LABEL = {
  working_capital: { name: 'Working capital', hint: 'Money for running costs between buying, shipping and getting paid.' },
  pre_export: { name: 'Pre-export finance', hint: 'Money to buy, process and pack goods before they ship.' },
  pre_shipment_export: { name: 'Pre-shipment and export finance', hint: 'Money to produce and ship against an export order, until the buyer pays.' },
  purchase_order: { name: 'Purchase-order finance', hint: 'Money to fulfil a confirmed order from a buyer.' },
  inventory_warehouse: { name: 'Inventory and warehouse receipt financing', hint: 'A loan secured by goods stored in a warehouse, against the warehouse receipt.' },
  letter_of_credit: { name: 'Letter of credit', hint: 'A bank promises the seller payment once the shipping documents are in order.' },
  sblc: { name: 'Standby letter of credit (SBLC)', hint: 'A bank promise to pay if the buyer fails to pay. A back-up guarantee.' },
  bank_guarantee: { name: 'Bank guarantee', hint: 'A bank guarantees that you will deliver, or that a payment will be made.' },
  documentary_collection: { name: 'Documentary collections', hint: 'Banks pass the shipping documents to the buyer and collect payment, without a letter of credit.' },
  invoice: { name: 'Invoice finance', hint: 'Cash now against an invoice the buyer has not yet paid.' },
  post_shipment: { name: 'Post-shipment finance', hint: 'Cash after the goods ship, against the shipping documents, until the buyer pays.' },
  supply_chain_finance: { name: 'Supply chain finance (reverse factoring)', hint: 'A strong buyer approves your invoice and a lender pays you early. The buyer repays the lender later.' },
  forfaiting: { name: 'Forfaiting', hint: 'A lender buys the buyer\u2019s promise to pay for export goods, at a discount, without coming back to you.' },
  trade_credit_insurance: { name: 'Trade credit insurance', hint: 'Insurance that pays if a buyer does not pay, or cannot pay.' },
  equipment: { name: 'Equipment', hint: 'Machines, storage or vehicles for the business.' },
  other: { name: 'Other', hint: 'Something that is not in this list. You describe it yourself.' },
}
// The name to show for a request: what the trader wrote when they chose "other"
export const financeName = (r) => (r?.finance_type === 'other' && r.finance_type_other ? r.finance_type_other : FINANCE_TYPE_LABEL[r?.finance_type]?.name)
export const INCOTERMS = ['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DDP']

// Certificates sellers can hold and buyers can ask for (keys match destination_requirements.certificate)
export const CERT_LABEL = {
  phytosanitary: 'Phytosanitary', certificate_of_origin: 'Certificate of origin', organic: 'Organic', fairtrade: 'Fairtrade',
  rainforest_alliance: 'Rainforest Alliance', globalgap: 'GlobalG.A.P.', haccp: 'HACCP / food safety',
  // goods beyond farming (Richmond, 13 Nov 2026)
  conformity: 'Certificate of conformity (e.g. KEBS PVoC)', standards_mark: 'National standards mark (KEBS, GSA…)',
  product_registration: 'Product registration (e.g. FDA Ghana, PPB Kenya)', lab_test: 'Laboratory test report',
  iso_9001: 'ISO 9001 quality management', halal: 'Halal',
}
// Which certificates to offer for which kind of product (all stay available in the certificate rules)
const FARM_CERTS = ['phytosanitary', 'certificate_of_origin', 'organic', 'fairtrade', 'rainforest_alliance', 'globalgap', 'haccp', 'lab_test', 'halal']
const GOODS_CERTS = ['certificate_of_origin', 'conformity', 'standards_mark', 'product_registration', 'lab_test', 'iso_9001', 'halal']
export const certsFor = (category) => (category === 'farm' ? FARM_CERTS : category === 'processed' ? [...new Set([...FARM_CERTS, ...GOODS_CERTS])] : category ? GOODS_CERTS : Object.keys(CERT_LABEL))
// Unit of sale per product (commodities.unit)
export const UNIT_LABEL = { t: 'tonnes', kg: 'kg', pieces: 'pieces', cartons: 'cartons', bags: 'bags', litres: 'litres', m3: 'cubic metres', metres: 'metres' }
export const UNIT_SHORT = { t: 't', kg: 'kg', pieces: 'pcs', cartons: 'cartons', bags: 'bags', litres: 'L', m3: 'm³', metres: 'm' }
export const CATEGORY_LABEL = { farm: 'Farm produce', processed: 'Processed food and drinks', manufactured: 'Manufactured goods', mineral: 'Minerals and metals', other: 'Other' }
export const TRANSPORT_LABEL = { any: 'Any', sea: 'Sea', road: 'Road', air: 'Air' }
