// Fills the icons, bars and wallpaper of the story screens.
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Globe, MessageCircle, BadgeCheck, BedDouble, ChartNoAxesColumn, Cloud, CreditCard, Database, House, KeyRound, ListFilter, PhoneCall, Settings, CalendarDays, Camera, Check, ChevronLeft, Clock, FileCheck2, FileText, FlaskConical, Grip, MapPin, Mic, MicOff, Phone, PhoneOff, Plus, Reply, Stethoscope, Sticker, User, Users, Video, Volume2 } from 'lucide-react'

const ARCH = '<path d="M30 212V120A98 98 0 0 1 226 120V212A22 22 0 0 1 182 212V120A54 54 0 0 0 74 120V212A22 22 0 0 1 30 212Z" fill="A"/><circle cx="128" cy="158" r="27" fill="B"/>'
const arch = (size, a, b) => `<svg width="${size}" height="${size}" viewBox="20 14 216 230">${ARCH.replace('"A"', `"${a}"`).replace('"B"', `"${b}"`)}</svg>`
const i = (icon, size = 24, stroke = 1.8, more = {}) => renderToStaticMarkup(h(icon, { size, strokeWidth: stroke, ...more }))
const solid = { fill: 'currentColor', strokeWidth: 0 }
const WA = 'M16 2.700A13.200 13.200 0 0 0 4.600 22.500L2.700 29.300l7-1.800A13.200 13.200 0 1 0 16 2.700Zm7.800 18.800c-.3.900-1.900 1.800-2.600 1.900-.7.100-1.500.2-4.900-1.100-4.100-1.600-6.700-5.900-6.900-6.200-.2-.3-1.600-2.200-1.600-4.200s1-3 1.400-3.400c.4-.4.800-.5 1.100-.5h.8c.2 0 .6-.1.9.7l1.300 3c.1.200.2.500 0 .8-.6 1.200-1.200 1.200-.9 1.800 1.200 2.100 2.500 2.900 4.300 3.800.3.200.5.1.7-.1l1.100-1.400c.3-.4.5-.3.900-.2l2.800 1.400c.4.200.7.300.8.500.100.200.100.900-.2 1.800Z'
const ICONS = {
  volume: i(Volume2, 32, 2), video: i(Video, 32, 2, { fill: 'currentColor' }), micoff: i(MicOff, 32, 2), plus: i(Plus, 34, 2), end: `<svg width="38" height="38" viewBox="0 0 24 24" fill="#fff"><path d="M12 8.300c-3.700 0-7 .9-8.900 2.600-1.100 1-1.300 2.300-1 3.900.2.900.9 1.200 1.700 1l2.900-.7c.6-.1 1-.6 1-1.200v-1.500c1.300-.5 2.800-.7 4.300-.7s3 .2 4.300.7v1.500c0 .6.4 1.100 1 1.200l2.900.7c.8.2 1.500-.1 1.700-1 .3-1.600.1-2.900-1-3.900C19 9.200 15.700 8.300 12 8.300Z"/></svg>`,
  keypad: i(Grip, 30, 2.6), wa: `<svg width="30" height="30" viewBox="0 0 32 32" fill="#fff"><path fill-rule="evenodd" d="M16 .9A15.100 15.100 0 0 0 3 23.700L.9 31.100l7.600-2A15.100 15.100 0 1 0 16 .9Zm0 2.700a12.400 12.400 0 1 1-6.400 23l-.5-.3-4.400 1.200 1.200-4.300-.3-.5A12.400 12.400 0 0 1 16 3.600Z"/><path d="M22.900 18.700c-.4-.2-2.200-1.100-2.500-1.200-.4-.1-.6-.2-.9.2l-1.100 1.400c-.2.300-.4.300-.8.100-1.800-.9-3-1.600-4.200-3.700-.3-.5.300-.5.900-1.700.1-.200 0-.5 0-.6l-1.200-2.800c-.3-.7-.6-.6-.9-.6h-.7c-.200 0-.6.100-1 .5-.300.4-1.300 1.300-1.300 3.100s1.400 3.600 1.500 3.900c.200.200 2.600 4 6.400 5.600 2.400 1 3.300 1.100 4.500 1 .7-.100 2.200-.9 2.500-1.800.300-.8.300-1.600.200-1.700-.1-.200-.300-.300-.7-.5Z"/></svg>`,
  back: i(ChevronLeft, 31, 2.1), arch: arch(25, '#fff', '#d3f04a'), arch2: arch(40, '#fff', '#d3f04a'),
  tick: '<svg width="17" height="17" viewBox="0 0 24 24"><path fill="#0a7cff" d="m12 1.300 2.900 2.200 3.600-.3 1.100 3.500 3.100 1.900-1.200 3.400 1.200 3.400-3.100 1.900-1.100 3.500-3.600-.3L12 22.700l-2.900-2.200-3.600.3-1.100-3.500-3.100-1.900 1.200-3.400-1.200-3.400 3.100-1.900 1.100-3.500 3.600.3Z"/><path d="m7.600 12.200 3 3 5.800-6.100" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  video2: i(Video, 25, 1.7), phone2: i(Phone, 22, 1.7), doc: i(User, 18, 1.8, { color: '#54656f' }), cal: i(CalendarDays, 18, 1.8, { color: '#54656f' }), clk: i(Clock, 18, 1.8, { color: '#54656f' }), pin: i(MapPin, 18, 1.9), reply: i(Reply, 19, 1.9),
  read: '<svg width="17" height="11" viewBox="0 0 17 11" fill="none" stroke="#53bdeb" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><path d="m1 6 3.300 3.300L11 1.500M8 9l.4.3 6.700-7.800"/></svg>',
  pdf: '<svg width="30" height="36" viewBox="0 0 30 36"><path d="M4 0h15l11 11v21a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Z" fill="#e5484d"/><path d="M19 0l11 11H22a3 3 0 0 1-3-3Z" fill="#f7a9ab"/><text x="15" y="27" font-size="9.500" font-weight="700" fill="#fff" text-anchor="middle" font-family="system-ui">PDF</text></svg>',
  plus2: i(Plus, 26, 1.9), sticker: i(Sticker, 21, 1.6, { color: '#54656f' }), cam: i(Camera, 25, 1.7), mic2: i(Mic, 24, 1.7),
  'n-list': i(ListFilter), 'n-call': i(PhoneCall), 'n-home': i(House), 'n-chart': i(ChartNoAxesColumn), 'n-set': i(Settings), 'n-chat': i(MessageCircle), 'n-web': i(Globe), 'n-check': i(Check, 24, 2.600), 'n-badge': i(BadgeCheck, 26, 1.900),
  'p-pay': i(CreditCard, 46, 1.700), 'p-lock': i(KeyRound, 46, 1.700), 'p-data': i(Database, 46, 1.700), 'p-cloud': i(Cloud, 46, 1.700),
  'a-cal': i(CalendarDays), 'a-users': i(Users), 'a-steth': i(Stethoscope), 'a-flask': i(FlaskConical), 'a-bed': i(BedDouble), 'a-file': i(FileCheck2), 'a-check': i(Check, 20, 2.600), 'a-page': i(FileText, 22, 1.700, { color: '#636b60' }),
}
document.querySelectorAll('[data-i]').forEach((el) => { if (!ICONS[el.dataset.i]) throw new Error(el.dataset.i); el.innerHTML = ICONS[el.dataset.i] })

// phone status bar
document.querySelectorAll('.ios').forEach((el) => { el.append(document.querySelector('#status').content.cloneNode(true)); el.querySelector('.clock').textContent = el.dataset.clock })

// chat wallpaper: small line drawings, scattered the same way every time
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const DOODLES = ['M0 6a6 6 0 1 0 12 0a6 6 0 1 0-12 0M3 6l2 2 4-4', 'M0 3a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7l-4 3v-3a3 3 0 0 1-3-3Z', 'M7 13C-4 6 2-3 7 3c5-6 11 3 0 10Z', 'M0 12 6 0l6 12ZM3 8h6', 'M0 2h14v10H0Zl7 6 7-6', 'M4 0v9a3 3 0 1 1-2-2.800M4 0l8-1v8a3 3 0 1 1-2-2.800', 'M6 0v12M0 6h12', 'M0 8c3-9 12-9 15 0M7.500 8v5a2 2 0 0 0 4 0', 'M1 1h8v13H1ZM4 12h2', 'M0 5h11v5a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4ZM11 6h2a2 2 0 0 1 0 5h-2']
document.querySelectorAll('.paper').forEach((svg) => {
  const r = random(41); let out = ''
  for (let y = 0; y < 26; y++) for (let x = 0; x < 12; x++) out += `<path transform="translate(${x * 35 + (y % 2) * 17 + r() * 9 - 8} ${y * 34 + r() * 9}) rotate(${r() * 60 - 30}) scale(${0.95 + r() * 0.35})" d="${DOODLES[Math.floor(r() * DOODLES.length)]}"/>`
  svg.innerHTML = `<g fill="none" stroke="#dcd2c3" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round">${out}</g>`
})

// barcodes
document.querySelectorAll('.bars').forEach((svg) => {
  const r = random(+svg.dataset.seed * 991); let x = 0, out = ''
  while (x < 298) { const w = 1 + Math.floor(r() * 3) * 1.1; out += `<rect x="${x}" width="${w}" height="50"/>`; x += w + 1.2 + Math.floor(r() * 3) * 1.1 }
  svg.setAttribute('viewBox', '0 0 300 50'); svg.setAttribute('preserveAspectRatio', 'none'); svg.innerHTML = out
})
document.querySelector('#foil').innerHTML = '<span>Paracetamol<small>650 mg tablets</small></span>'.repeat(14)
document.body.dataset.ready = 1
