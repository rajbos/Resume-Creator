import { Cake, Car, House, Link, Mail, Phone, User } from 'lucide-react'
import type { ContactIcon } from './model'

const Linkedin = () => (
  <svg viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="currentColor" aria-hidden="true">
    <path d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4c0-1.100.9-2 2-2Zm1.500 7.500v9h2.800v-9H5.500ZM6.900 5.200a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200Zm3.400 4.300v9h2.800v-4.700c0-1.300.5-2.100 1.600-2.100s1.500.8 1.500 2.100v4.700H19v-5.200c0-2.600-1.300-4-3.200-4-1.300 0-2.200.7-2.700 1.500V9.500h-2.800Z" />
  </svg>
)

const icons = { person: User, email: Mail, phone: Phone, home: House, birthday: Cake, car: Car, link: Link }

export function ContactGlyph({ icon }: { icon: ContactIcon }) {
  if (icon === 'linkedin') return <Linkedin />
  const Icon = icons[icon]
  return <Icon size="1.25em" aria-hidden="true" />
}
