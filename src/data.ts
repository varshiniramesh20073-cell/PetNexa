export const vaccines = [
  { pet: 'Bruno (Labrador)', vaccine: 'Rabies', due: '2027-01-12', status: 'Upcoming' },
  { pet: 'Bruno (Labrador)', vaccine: 'DHPP Booster', due: '2026-11-02', status: 'Done' },
  { pet: 'Misty (Persian Cat)', vaccine: 'FVRCP', due: '2026-12-20', status: 'Due soon' },
  { pet: 'Misty (Persian Cat)', vaccine: 'Rabies', due: '2027-03-05', status: 'Upcoming' },
]

export const posts = [
  { user: 'Priya', type: 'Care tip', text: 'Brush your dog’s teeth twice a week to avoid tartar build-up.', likes: 24 },
  { user: 'Arun', type: 'Newborn alert', text: '6 golden retriever puppies born today! Adoption enquiries open.', likes: 58 },
  { user: 'Divya', type: 'Lost / Found', text: 'Found a brown beagle near Anna Nagar park. Collar has no tag.', likes: 12 },
]

export const products = [
  { id: 1, name: 'Premium Dog Food 3kg', category: 'Food', price: 899, stock: true },
  { id: 2, name: 'Chicken Training Treats', category: 'Treats', price: 249, stock: true },
  { id: 3, name: 'Adjustable Collar', category: 'Accessories', price: 399, stock: true },
  { id: 4, name: 'Custom QR Keychain', category: 'QR Tags', price: 199, stock: false },
]

export const stack = [
  ['Frontend Framework', 'React + TypeScript + Vite', 'Fast build, clean components, mobile-first UI'],
  ['UI & Styling', 'Tailwind CSS + Lucide Icons', 'Fast loading on mobile when scanning QR tags'],
  ['Offline', 'Vite PWA Plugin + Dexie.js (IndexedDB)', 'Local pet & vaccine storage, syncs when online'],
  ['Local Notifications', 'Web Notifications API + Service Workers', 'Vaccination reminders without internet'],
  ['QR Code Engine', 'qrcode.react + html5-qrcode', 'Printable collar QR codes with SOS details'],
  ['Maps & Location', 'Leaflet.js + OpenStreetMap', 'Owner address pin, lost-pet alerts'],
  ['Pet Store Module', 'React Cart + Supabase Storage', 'List and browse pet products'],
  ['AI Video Analysis', 'Google AI Studio API Key', 'Detect pet emotions and behavior from videos'],
  ['Testing Database', 'MongoDB (Local / Atlas Free)', 'Rapid prototyping of feeds, items, QR payloads'],
  ['Production Database', 'Supabase (PostgreSQL + Auth + Storage)', 'Relational tables, RLS, auth, media storage'],
  ['Backend & API', 'Node.js + Express', 'REST APIs, DB operations, video endpoints'],
  ['Hosting', 'Vercel (Frontend)', 'Free hosting with Git auto-deploy'],
]
