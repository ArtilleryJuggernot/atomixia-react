/*
 * Real projects only. A field left `null` is not published; fill it when the information exists.
 * See docs/informations-manquantes.md for what is still missing.
 */
export type ProjectStatus = 'product' | 'lab';

export type Project = {
  id: string;
  name: string;
  kind: string;
  status: ProjectStatus;
  statusLabel: string;
  tone: 'tone-automation' | 'tone-software' | 'tone-cyber';
  line: string;
  context: string | null;
  problem: string | null;
  solution: string | null;
  result: string | null;
  stack: string[];
  serviceHref: string;
  url: string | null;
};

export const projects: Project[] = [
  {
    id: 'artemisia',
    name: 'Artemisia',
    kind: 'SaaS · BTP',
    status: 'product',
    statusLabel: 'Produit commercialisé',
    tone: 'tone-software',
    line: 'Le logiciel de gestion conçu et commercialisé par Atomixia pour le bâtiment et les travaux publics.',
    context: 'Entreprises du bâtiment et des travaux publics, avec plusieurs chantiers et plusieurs agences.',
    problem: 'Suivre chantiers, agences et dépenses dans un même outil, à plusieurs, avec des droits précis pour chacun.',
    solution: 'Une application collaborative : chantiers, agences, dépenses personnalisables et permissions fines.',
    result: 'Un produit commercialisé, entre les mains d’utilisateurs. Ce n’est pas un agent IA : c’est la preuve qu’Atomixia livre un logiciel réel, tenu par un métier.',
    stack: ['Laravel', 'Livewire', 'Alpine.js', 'Tailwind', 'MariaDB'],
    serviceHref: '/services/software-engineering',
    url: null,
  },
  {
    id: 'entreprise-agents',
    name: 'Entreprise multi-agents',
    kind: 'IA · Orchestration',
    status: 'lab',
    statusLabel: 'Laboratoire Atomixia',
    tone: 'tone-automation',
    line: 'Une équipe d’agents IA spécialisés, orchestrés autour du fonctionnement d’une entreprise.',
    context: 'Projet de recherche interne, mené par le fondateur.',
    problem: 'Faire travailler ensemble des agents spécialisés sans perdre la traçabilité ni la décision humaine.',
    solution: 'Des agents dédiés (développement, infrastructure, veille cyber et IA, comptabilité, prospection, marketing) reliés par une orchestration commune.',
    result: null,
    stack: ['Agents IA', 'Orchestration'],
    serviceHref: '/services/intelligence-automation',
    url: null,
  },
  {
    id: 'journal-prive',
    name: 'Journal privé augmenté',
    kind: 'IA · Confidentialité',
    status: 'lab',
    statusLabel: 'Laboratoire Atomixia',
    tone: 'tone-cyber',
    line: 'Un journal chiffré et auto-hébergé, dont rien ne sort, sur lequel une IA s’appuie.',
    context: 'Projet de recherche interne sur l’IA privée.',
    problem: 'Profiter de l’IA sur des données personnelles sans les confier à un service extérieur.',
    solution: 'Des données chiffrées et auto-hébergées. L’IA lit localement ce qu’on lui autorise à lire.',
    result: null,
    stack: ['Auto-hébergement', 'Chiffrement', 'IA privée'],
    serviceHref: '/services/cybersecurity',
    url: null,
  },
];
