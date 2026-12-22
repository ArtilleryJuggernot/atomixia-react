# Atomixia

Site du studio Atomixia (Lyon) : « We turn ideas into intelligent systems. » Site statique Astro, scènes génératives three.js, formulaire de contact rendu à la demande.

```bash
npm install
npm test
npm run dev      # http://localhost:4321
npm run build
npm run preview
```

Node.js 22 ou plus récent.

Vérification des types (outils non installés par défaut) :

```bash
npm i --no-save @astrojs/check@0.9.4 @astrojs/language-server@2.15.4 typescript@5.8
npx astro check
```

Variables facultatives :

- `LEADS_PATH` — fichier JSONL des demandes (`data/leads/contacts.jsonl` par défaut)
- `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO` — envoi d’e-mail

## Structure

| Dossier | Contenu |
| --- | --- |
| `src/pages` | Routes : `/`, `/services`, `/services/[slug]`, `/projects`, `/about`, `/contact`, pages légales et ressources |
| `src/components/sections` | Sections de l’accueil, réutilisées dans les pages |
| `src/components/visual` | `<atomixia-visual>` et les moteurs de scène (particules, morph, liquide, géométrie, réseau, image en particules) |
| `src/config/scenes.ts` | Tous les paramètres des scènes, par niveau de qualité |
| `src/lib/three` | Scène commune (`stage.ts`), formes (`shapes.ts`) |
| `src/lib/animations` | Révélations, menu, boutons magnétiques, curseur, défilement |
| `src/lib/performance` | Détection HIGH, MEDIUM, LOW |
| `src/lib` | Données : univers, réalisations, studio, site, contact |
| `src/components/islands` | Îlots React : formulaire et démonstrations |

## Tester les scènes

`?quality=high`, `?quality=medium` ou `?quality=low` force le niveau de rendu. Sans GPU (machine virtuelle, Chrome headless), le site choisit LOW et garde les affiches statiques : ajouter `?quality=high` pour voir les scènes.

## Documentation

- `REDESIGN_PLAN.md` — audit, références, choix, mesures, reste à faire
- `DESIGN_SYSTEM.md` — jetons, typographie, mouvement, composants, scènes
- `VISUAL_ASSETS.md` — briefs Fable 5 des visuels à produire (aucun n’est généré)
- `docs/informations-manquantes.md` — faits non publiés, volontairement non inventés
