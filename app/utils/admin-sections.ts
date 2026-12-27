interface AdminSection {
  label: string
  path: `/admin/${string}`
  description: string
}

// The admin navigation and hub both render from this list.
export const adminSections: AdminSection[] = [
  { label: 'Users', path: '/admin/users', description: 'Find accounts and see how people log in.' },
]
