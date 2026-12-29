interface AdminSection {
  label: string
  path: `/admin/${string}`
  description: string
}

// The admin navigation and hub both render from this list.
export const adminSections: AdminSection[] = [
  { label: 'Users', path: '/admin/users', description: 'Find people and see their profile, availability and contact details.' },
  { label: 'Proposals', path: '/admin/proposals', description: 'Read every draft and submitted proposal.' },
]
