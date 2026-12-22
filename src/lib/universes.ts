import { services, type Service } from './services';
import type { VisualName } from '../components/visual/registry';

export type UniverseId = 'intelligence' | 'software' | 'cyber';

export type Universe = {
  id: UniverseId;
  index: string;
  slug: string;
  href: string;
  /* Short English label, part of the studio signature. */
  name: string;
  nameLang: 'en';
  title: string;
  tone: 'tone-automation' | 'tone-software' | 'tone-cyber';
  scene: VisualName;
  promise: string;
  summary: string;
  offers: string[];
  outcomes: { title: string; text: string }[];
  seo: { title: string; description: string };
  service: Service;
};

export const universes: Universe[] = [
  {
    id: 'intelligence',
    index: '01',
    slug: 'intelligence-automation',
    href: '/services/intelligence-automation',
    name: 'Intelligence & Automation',
    nameLang: 'en',
    title: 'Intelligence artificielle et automatisation',
    tone: 'tone-automation',
    scene: 'network',
    promise: 'Le répétitif se prépare seul. Vous gardez la décision.',
    summary:
      'Des agents IA reliés à vos outils trient, lisent, rapprochent et préparent. Une personne valide avant tout envoi.',
    offers: [
      'Agents IA',
      'Automatisation métier',
      'Intégration de systèmes',
      'Solutions IA privées',
      'Assistants intelligents',
      'Optimisation des processus',
    ],
    outcomes: [
      { title: 'Du temps rendu chaque semaine', text: 'Les e-mails, relances et pièces qui reviennent sont préparés avant que vous ouvriez la boîte.' },
      { title: 'Rien ne part sans vous', text: 'L’agent propose. L’envoi, la facture et l’engagement restent une décision humaine.' },
      { title: 'Vos outils, pas un de plus', text: 'Messagerie, dossiers, suivi, facturation : on relie ce qui existe au lieu de le remplacer.' },
    ],
    seo: {
      title: 'Agents IA et automatisation à Lyon — Atomixia',
      description:
        'Agents IA et automatisations reliés à vos outils : e-mails triés, documents lus, relances préparées. Validation humaine avant tout envoi. Lyon et Auvergne-Rhône-Alpes.',
    },
    service: services.automation,
  },
  {
    id: 'software',
    index: '02',
    slug: 'software-engineering',
    href: '/services/software-engineering',
    name: 'Software Engineering',
    nameLang: 'en',
    title: 'Logiciels sur mesure et SaaS',
    tone: 'tone-software',
    scene: 'orbital',
    promise: 'Quand le tableur ne suffit plus, l’outil se dessine autour de votre métier.',
    summary:
      'Applications web, plateformes SaaS et logiciels métier, construits autour de la personne qui s’en sert chaque semaine.',
    offers: [
      'Développement SaaS',
      'Applications web',
      'Logiciels métier',
      'Architecture logicielle',
      'API et intégrations',
      'Maintenance et évolution',
    ],
    outcomes: [
      { title: 'Un outil qui colle au travail réel', text: 'Les écrans utiles, les comptes et les droits, dessinés sur le parcours de vos équipes.' },
      { title: 'Une première version vite utilisable', text: 'Un périmètre limité, livré, mis entre les mains, puis amélioré sur ce qui coince vraiment.' },
      { title: 'Un socle qui dure', text: 'Sauvegardes, journalisation et architecture lisible dès la première version. Artemisia en est la preuve.' },
    ],
    seo: {
      title: 'Logiciels sur mesure, SaaS et applications web à Lyon — Atomixia',
      description:
        'Développement SaaS, applications web, logiciels métier, API et intégrations. Artemisia, logiciel BTP commercialisé, est conçu par Atomixia. Lyon et Auvergne-Rhône-Alpes.',
    },
    service: services.software,
  },
  {
    id: 'cyber',
    index: '03',
    slug: 'cybersecurity',
    href: '/services/cybersecurity',
    name: 'Cybersecurity',
    nameLang: 'en',
    title: 'Cybersécurité et test d’intrusion',
    tone: 'tone-cyber',
    scene: 'crystal',
    promise: 'Voir ce qu’un attaquant verrait, avant lui.',
    summary:
      'Audit, test d’intrusion autorisé et sécurisation applicative, dans un périmètre écrit. Des constats classés, des corrections concrètes.',
    offers: [
      'Audit de sécurité',
      'Pentest',
      'Sécurisation applicative',
      'Analyse de vulnérabilités',
      'Sensibilisation',
      'Conseil en cybersécurité',
    ],
    outcomes: [
      { title: 'Des risques nommés et classés', text: 'Chaque constat arrive avec son niveau de risque et une correction applicable.' },
      { title: 'Un cadre écrit, toujours', text: 'Aucun test sans autorisation écrite du responsable du système. Hors périmètre, on ne touche pas.' },
      { title: 'Des équipes plus attentives', text: 'La sensibilisation transforme les constats en réflexes, pas en peur.' },
    ],
    seo: {
      title: 'Cybersécurité, audit et pentest à Lyon — Atomixia',
      description:
        'Audit de sécurité, test d’intrusion autorisé, analyse de vulnérabilités, sécurisation applicative et sensibilisation. Rapport classé par risque. Lyon et Auvergne-Rhône-Alpes.',
    },
    service: services.cyber,
  },
];

export const universeById = Object.fromEntries(universes.map((universe) => [universe.id, universe])) as Record<UniverseId, Universe>;

export type ServiceView = Pick<
  Universe,
  'index' | 'name' | 'title' | 'scene' | 'promise' | 'offers' | 'outcomes' | 'seo' | 'href' | 'service'
> & { tone: Universe['tone'] | 'tone-systems' };
