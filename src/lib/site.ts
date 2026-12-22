export const site = {
  name: 'Atomixia',
  url: 'https://atomixia.fr',
  locale: 'fr_FR',
  email: 'hugo.jacquel@atomixia.fr',
  phoneDisplay: '07 81 22 31 71',
  phoneTel: '+33781223171',
  founder: 'Hugo Jacquel',
  city: 'Lyon',
  region: 'Auvergne-Rhône-Alpes',
  portfolio: 'https://hugo-jacquel.atomixia.fr',
  response: '24 à 48 h',
  promise: 'We turn ideas into intelligent systems.',
  signature: 'Digital intelligence in motion.',
  description:
    'Studio indépendant à Lyon. Atomixia conçoit des agents IA, des automatisations, des logiciels sur mesure et des audits de cybersécurité qui font gagner du temps aux entreprises d’Auvergne-Rhône-Alpes.',
} as const;

export const nav = [
  { href: '/services', label: 'Expertises' },
  { href: '/projects', label: 'Réalisations' },
  { href: '/#approche', label: 'Approche' },
  { href: '/about', label: 'Studio' },
  { href: '/contact', label: 'Contact' },
] as const;
