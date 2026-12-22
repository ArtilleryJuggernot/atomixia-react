# Système de design — Atomixia, Digital Intelligence in Motion

Les jetons vivent dans `src/styles/system.css` (`:root`) et les paramètres des scènes dans `src/config/scenes.ts`. Ce document décrit leur usage ; le code fait foi.

## Couleurs

| Jeton | Valeur | Rôle |
| --- | --- | --- |
| `--ink` | `#080B14` | Fond principal, texte sur fond clair |
| `--ink-2` | `#111B2B` | Panneaux, surfaces élevées |
| `--ink-3` | `#1B2740` | Survols de surfaces |
| `--blue` | `#255BFF` | Bleu d’action, profondeur des scènes |
| `--ion` | `#63C8FF` | Donnée, liens, état actif, focus |
| `--lilac` | `#B6A1FF` | Accent éditorial, univers logiciel |
| `--ice` | `#E8F0FF` | Sections claires, bouton principal |
| `--aurora` | `#7CF2C9` | Univers cybersécurité uniquement |
| `--text` | `#EEF3FF` | Texte principal |
| `--text-dim` | `#9EABC2` | Texte secondaire |
| `--text-faint` | `#7E8BA3` | Annotations (contraste AA vérifié sur `--ink`) |
| `--rule` / `--rule-strong` | glace à 12 % / 24 % | Filets |

Les dégradés ne sont jamais décoratifs. Le seul dégradé de texte (`.prism`) porte le mot qui compte dans un titre. Chaque univers pose son ton avec une classe : `tone-automation` (ion), `tone-software` (lilas), `tone-cyber` (aurora), `tone-systems` (bleu) ; les composants lisent `--tone` et `--tone-2`.

## Typographie

| Famille | Usage | Chargement |
| --- | --- | --- |
| Space Grotesk 300–500 | Titres, boutons, navigation | Préchargée, `swap` |
| Instrument Serif, italique | Un fragment éditorial par titre (`.serif`) | Préchargée, `swap` |
| Inter 400 | Texte courant | Préchargée, `swap` |
| JetBrains Mono 400 | Index, repères, métadonnées, en capitales espacées | `swap` |

Échelle fluide : `--step-hero` (2.9 → 9.6 rem), `--step-1`, `--step-2`, `--step-3`, `--step-lede`. Classes : `.t-hero`, `.t-1`, `.t-2`, `.lede`, `.mono`.

Les titres principaux sont en anglais (`lang="en"`), le reste du site en français.

## Espace et grille

`--gutter` (1.25 → 3.5 rem), `--shell` (92 rem), espacements `--space-1` à `--space-7`. Les sections (`.section`) respirent avec `--space-6` ou `--space-7`. Pas de grille de cartes : les contenus sont des listes, des rangées et des panneaux uniques.

## Mouvement

| Jeton | Valeur |
| --- | --- |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--ease-io` | `cubic-bezier(0.65, 0, 0.35, 1)` |
| `--dur-fast` / `--dur` / `--dur-slow` | 0.2 s / 0.6 s / 1.1 s |

Comportements (`src/lib/animations/motion.ts`), chacun activé par un attribut :

| Attribut | Effet |
| --- | --- |
| `data-reveal` | Entrée en opacité et translation à l’entrée dans le viewport |
| `data-magnetic` | Le bouton suit légèrement le pointeur (souris uniquement) |
| `data-scroll-words` | Les mots du manifeste s’allument au défilement |
| `data-sheen` | Reflet qui suit le pointeur sur les réalisations |
| `data-universes` | Pilote la scène des univers et le rail de navigation |
| `data-approach` | Trace le chemin des quatre étapes au défilement |
| `data-cursor` | Libellé affiché dans l’anneau du curseur |

Le curseur (`cursor.ts`) n’existe qu’avec une souris fine, sans mouvement réduit. Sous `prefers-reduced-motion`, rien n’est masqué, rien ne boucle, les scènes restent sur leur affiche. Sans JavaScript, tout le contenu est lisible.

## Composants

| Composant | Fichier | Rôle |
| --- | --- | --- |
| En-tête, pilule, menu mobile | `Header.astro` | Navigation ; menu en `<dialog>` modal, focus piégé, Échap |
| Pied de page | `Footer.astro` | Expertises, studio, ressources, contact, mentions légales |
| Bouton | `.cta`, `.cta--ghost`, `.cta--ink`, `.cta--small` | Pilule, flèche qui glisse au survol |
| Hero | `sections/HeroSection.astro` | Titre en trois lignes, scène signature |
| Manifeste | `sections/ManifestoSection.astro` | Section claire, mots qui s’allument |
| Univers | `sections/ExpertiseSection.astro` | Scène collante qui change de forme, rail et panneaux |
| Réalisations | `sections/ProjectList.astro` | Liste dépliable (`details`), faits, technologies |
| Approche | `sections/ApproachSection.astro` | Chemin SVG tracé au défilement, quatre étapes |
| Studio | `sections/AboutSection.astro` | Principes, logo reconstitué en particules |
| Contact | `sections/ContactSection.astro` | Liquide sombre, panneau de verre, formulaire |
| Page de service | `layouts/ServiceLayout.astro` | En-tête scindé, offres, démonstration, FAQ, JSON-LD |
| Visuel | `visual/Visual.astro` | Élément `<atomixia-visual>` : chargement, qualité, cycle de vie |

## Scènes génératives

Une scène par rôle, jamais deux scènes lourdes visibles ensemble.

| Nom | Moteur | Où | Ce qu’elle montre |
| --- | --- | --- | --- |
| `signature` | `ParticleMorph` | Hero | L’atome Atomixia qui se disperse au défilement |
| `universes` | `ParticleMorph` | Univers (accueil) | Nuage, réseau, treillis, bouclier selon l’univers actif |
| `tide` | `ParticleField` | En-têtes secondaires | Marée de points |
| `liquid-dark` | `LiquidShader` | Contact | Liquide sombre |
| `liquid-light` | `LiquidShader` | En-tête du studio | Liquide clair, iridescent |
| `network` | `NeuralNetwork` | IA et automatisation, réalisations | Liaisons qui apparaissent et portent des signaux |
| `orbital` | `AbstractGeometry` | Logiciel | Sphère déformée et anneaux |
| `crystal` | `AbstractGeometry` | Cybersécurité | Noyau à facettes dans un bouclier |
| `mark` | `ImageParticles` | Studio | Le logo officiel reconstitué à partir de ses pixels |

Paramètres communs (`SceneParams`) : `particleCount`, `particleSize`, `interactionStrength`, `noiseScale`, `noiseAmplitude`, `animationSpeed`, `glowIntensity`, `mouseInfluence`, `colorPalette`, `maxPixelRatio`, `renderScale`. Chaque préréglage a une base (HIGH) et des surcharges MEDIUM.

## Qualité et performance

`detectQuality()` (`src/lib/performance/quality.ts`) :

1. `?quality=high|medium|low` force le niveau (tests).
2. LOW si mouvement réduit, économie de données, pas de WebGL matériel (contexte refusé ou moteur logiciel détecté).
3. LOW si mémoire ≤ 2 Go ou ≤ 2 cœurs.
4. MEDIUM si pointeur grossier, petit écran, mémoire ≤ 4 Go ou ≤ 4 cœurs.
5. HIGH sinon.

LOW garde l’affiche CSS (`.visual-poster`). Chaque scène est un fragment chargé à la demande ; les scènes du hero démarrent après `load` et un temps libre, les autres à l’approche du viewport (marge 400 px). La boucle s’arrête hors écran et onglet caché, le ratio de pixels est plafonné, la perte de contexte WebGL rend l’affiche, et tout est libéré (`disposeObject`) au retrait de l’élément.

## Contraintes

- CSP stricte : aucun attribut `style` dans le HTML. Les valeurs dynamiques passent par le CSSOM (`element.style.transform`) ou par des classes.
- Les utilitaires Tailwind sont dans une couche ; les règles de `system.css` l’emportent. Utiliser le modificateur `!` pour forcer un utilitaire.
- Le logo officiel (`public/brand/mark.webp`, `public/favicon.png`) n’est ni redessiné ni recoloré.
