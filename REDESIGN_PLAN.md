# Refonte Atomixia — Digital Intelligence in Motion

Ce document trace l’audit de départ, les références étudiées, les décisions prises et ce qui reste à faire.

## 1. Audit du site existant

Pile technique conservée : Astro 5 (sortie statique, adaptateur Node pour `/api/contact`), îlots React 19, Tailwind 4, three.js, GSAP, polices auto-hébergées (fontsource), CSP stricte (`experimental.csp`), déploiement Cloudflare (`public/_headers`, `public/_redirects`).

Constats sur la version précédente (direction « système stellaire », or champagne) :

| Problème | Effet |
| --- | --- |
| Identité or et planètes, éloignée du logo argent et cyan | Marque incohérente entre le logo, le portfolio et le site |
| Navigation mobile qui passait à la ligne | Menu illisible sous 400 px |
| `font-display: optional` sur les polices de texte | Repli sur une police système au premier chargement |
| Accueil chargé de démonstrations successives | Récit dilué, pas de hiérarchie entre les expertises |
| Routes éclatées (`/solutions/*`, `/expertises/*`, `/realisations`, `/a-propos`) | Arborescence difficile à lire, liens internes incohérents |
| Îlot React du curseur sur toutes les pages | React (≈ 210 Ko non compressés) téléchargé même sans formulaire |
| Ticker GSAP actif en permanence | Temps de blocage élevé sur mobile (Lighthouse) |

Fonctions à préserver et vérifiées après refonte : formulaire de contact (validation, API, stockage JSONL, envoi Resend facultatif), mentions légales, politique de confidentialité, cookies, pages ressources (`/agents`, `/usages`, `/sites`, `/methode`), collections de contenu, plan du site, JSON-LD, redirections.

## 2. Références

**Syndao** (`syndao.systems`). Pile observée dans les fichiers servis, pas supposée : bundle Vite, React, OGL (un seul canvas WebGL), aucune trace de three.js ni de GSAP dans le bundle principal. Effets observés : préchargeur à jauge, vidéo floutée dans le hero, section épinglée au défilement où un nuage de particules se transforme en octaèdre au rythme d’une liste d’étapes, navigation en pilule de verre, Space Grotesk avec une italique à empattements, tore liquide chromé en vidéo de clôture.

Ce qui a été retenu : le principe d’un corps de particules qui change de forme selon la section active, l’alternance grotesque et italique éditoriale, la pilule de navigation. Ce qui n’a pas été copié : le préchargeur (il retarde le contenu), la vidéo de hero (poids), la liste épinglée identique, la pile OGL (three.js est déjà là et suffit).

**Portfolio** (`hugo-jacquel.atomixia.fr`). Pile observée : React, Lenis, GSAP ScrollTrigger, three.js. Identité : fond encre, bleu électrique, cyan, typographie technique. La palette de la refonte en dérive directement, avec le lilas en troisième accent.

## 3. Direction

« Digital intelligence in motion ». Un fond encre (#080B14), un seul bleu d’action (#255BFF), le cyan ion (#63C8FF) pour la donnée, le lilas (#B6A1FF) pour l’éditorial, la glace (#E8F0FF) pour le texte et les sections claires. Chaque univers a sa propre scène et son propre rythme ; il n’y a jamais deux scènes lourdes à l’écran en même temps. Le détail est dans `DESIGN_SYSTEM.md`.

## 4. Architecture

| Route | Contenu |
| --- | --- |
| `/` | Hero, manifeste, trois univers, réalisations, approche, studio, contact |
| `/services` | Les trois univers et le conseil SI |
| `/services/intelligence-automation` | Univers IA et automatisation, démos système et tâches |
| `/services/software-engineering` | Univers logiciel, carte des briques |
| `/services/cybersecurity` | Univers sécurité, périmètre, verrou, fiches |
| `/expertises/conseil-systeme-information` | Conseil SI, conservé à son adresse |
| `/projects` | Artemisia, projets du laboratoire, formes de travail |
| `/about` | Le studio, ses principes, citations |
| `/contact` | Formulaire |

Redirections 301 (Astro et `public/_redirects`) : `/securite` et `/expertises/cybersecurite-pentest` vers `/services/cybersecurity`, `/solutions/automatisation-ia` vers `/services/intelligence-automation`, `/solutions/saas-logiciels` vers `/services/software-engineering`, `/realisations` vers `/projects`, `/a-propos` vers `/about`. Le plan du site exclut les adresses redirigées.

Données centralisées : `src/lib/universes.ts` (univers), `src/lib/projects.ts` (réalisations réelles uniquement), `src/lib/studio.ts` (principes), `src/lib/site.ts` (identité, navigation), `src/config/scenes.ts` (paramètres de toutes les scènes).

## 5. Choix techniques

| Choix | Raison |
| --- | --- |
| three.js et GLSL conservés, pas de React Three Fiber ni de Drei | Les scènes sont des éléments natifs (`<atomixia-visual>`), sans React. R3F imposerait React sur chaque page. |
| Pas de bibliothèque de post-traitement | Le halo est calculé dans les shaders de points ; un passage de bloom doublerait le coût GPU. |
| Pas de Lenis | Le défilement natif reste accessible (clavier, lecteurs d’écran, ancres) et ne coûte rien. |
| GSAP gardé pour les îlots existants seulement (`StageView`) | Le scrub de l’approche est désormais une interpolation native déclenchée par IntersectionObserver ; le ticker GSAP ne tourne plus sur l’accueil. |
| Curseur en script natif | React n’est plus téléchargé sur les pages sans formulaire ni démonstration. |
| Détection du rendu WebGL logiciel | SwiftShader ou llvmpipe font passer en qualité LOW : l’affiche CSS remplace la scène plutôt qu’un rendu saccadé sur le processeur. |
| Instrument Serif à la place de Cormorant Garamond | Italique plus contemporaine, cohérente avec Space Grotesk. |

## 6. Risques

- Les scènes sont dessinées par le GPU. Sur une machine sans accélération, elles sont remplacées par leur affiche statique : c’est voulu, mais la page est alors moins vivante.
- Le cache des polices et la compression dépendent de Cloudflare. Les mesures locales sur un serveur non compressé sont pessimistes.
- Les visuels décrits dans `VISUAL_ASSETS.md` ne sont pas produits. Le site n’en dépend pas : toutes les scènes sont procédurales.

## 7. Mesures Lighthouse

Lighthouse 12, Chrome headless sans GPU, build de production servi localement avec compression (`npx serve dist/client`), profil mobile par défaut sauf mention.

| Page | Performance | Accessibilité | Bonnes pratiques | SEO |
| --- | --- | --- | --- | --- |
| `/` (3 passages) | 98–99 | 100 | 100 | 100 |
| `/` bureau | 100 | 100 | 100 | 100 |
| `/` qualité MEDIUM forcée | 95 | 100 | 100 | 100 |
| `/services` | 98 | 100 | 100 | 100 |
| `/services/intelligence-automation` | 99 | 100 | 100 | 100 |
| `/services/software-engineering` | 98 | 100 | 100 | 100 |
| `/services/cybersecurity` | 98 | 100 | 100 | 100 |
| `/projects` | 98 | 100 | 100 | 100 |
| `/about` | 99 | 100 | 100 | 100 |
| `/contact` | 97 | 100 | 100 | 100 |

Limite de ces chiffres : sans GPU, la détection passe en qualité LOW et les scènes ne tournent pas. La ligne « qualité MEDIUM forcée » mesure le coût des scènes rendues sur le processeur (TBT 230 ms). Ils doivent être vérifiés en production sur un appareil réel.

## 8. Reste à faire

- Mesurer Lighthouse et les Web Vitals en production, sur un téléphone réel.
- Produire les visuels de `VISUAL_ASSETS.md` et les intégrer en affiche (poster) des scènes.
- Compléter les informations légales manquantes (`docs/informations-manquantes.md`).
- Ajouter une URL publique pour Artemisia quand elle existera.
- Remplacer `StageView` (seul îlot GSAP restant) par une version native si la page `/usages` est retravaillée.
