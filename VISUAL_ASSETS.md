# Visuels à produire avec Fable 5

**Aucun de ces visuels n’a été généré.** Ce sont des briefs. Le site fonctionne sans eux : toutes les scènes sont procédurales (three.js et GLSL) et chaque scène a déjà une affiche CSS de repli. Ces visuels serviront d’affiches plus riches (appareils sans GPU, mouvement réduit), d’image de partage et de boucles vidéo légères.

Règles communes à tous les prompts :

- Palette stricte : encre #080B14, nuit #111B2B, bleu #255BFF, ion #63C8FF, lilas #B6A1FF, glace #E8F0FF. Aurora #7CF2C9 seulement pour la cybersécurité.
- Pas de texte, pas de logo, pas de personnage, pas d’interface inventée, pas de puce électronique ni de cerveau en néon, pas de robot.
- Lumière émise par la matière elle-même (particules, verre), fond presque noir, grain fin.
- Composition qui laisse le tiers gauche calme pour le texte HTML.

## Structure des fichiers

```
public/visuals/
  hero/          signature-poster.{avif,webp}   signature-loop.webm
  universes/     intelligence.{avif,webp}  software.{avif,webp}  cyber.{avif,webp}
  liquid/        dark-loop.webm  dark-poster.{avif,webp}  light-poster.{avif,webp}
  heads/         tide.{avif,webp}  network.{avif,webp}
  share/         og.png (1200×630)
```

AVIF en premier, WebP en repli ; WebM VP9 sans audio, 6 à 10 s en boucle parfaite, moins de 1,5 Mo. Les affiches s’insèrent dans `.visual-poster` (`src/components/visual/Visual.astro`) et ne remplacent jamais la scène quand le GPU est disponible.

## 1. Affiche du hero — atome Atomixia

- **Rôle** : affiche de la scène `signature` (accueil, 404).
- **Format** : 16:9, 2560×1440 ; recadrage 9:16 (1080×1920) pour mobile.
- **Interaction prévue** : aucune sur l’image ; la scène réelle réagit au pointeur et se disperse au défilement.
- **Prompt** : « A luminous atom made of tens of thousands of fine particles, three elliptical orbits crossing around a dense spherical nucleus, particles in ion blue #63C8FF and soft lilac #B6A1FF with a few ice white #E8F0FF highlights, deep ink background #080B14, slight depth of field, particles thinning into dust at the edges as if beginning to disperse, placed on the right two thirds of the frame, calm negative space on the left, cinematic, photographic grain, no text, no logo. »

## 2. Trois univers

- **Rôle** : affiches de la scène `universes` et des en-têtes de service.
- **Format** : 4:5, 1600×2000 (panneau collant), plus 16:9 pour les pages de service.
- **Interaction prévue** : fondu enchaîné entre les trois affiches quand l’univers actif change, si la scène est indisponible.

**Intelligence & Automation** : « A sparse three-dimensional network of glowing nodes connected by thin filaments, some links brighter as if carrying a signal, ion blue #63C8FF on deep ink #080B14, electric blue #255BFF depth, particles drifting, quiet and precise, no text. »

**Software Engineering** : « A softly deformed holographic sphere made of points, surrounded by two thin orbital rings at different tilts, lilac #B6A1FF and ion blue #63C8FF on ink #080B14, sense of an engineered structure, clean, no text. »

**Cybersecurity** : « A faceted crystal core suspended inside a translucent geodesic shield, a horizontal scanning band of mint aurora light #7CF2C9 crossing it, cold, precise, ink background #080B14, no text, no padlock icon. »

## 3. Liquide sombre — contact

- **Rôle** : boucle et affiche de `liquid-dark`.
- **Format** : 16:9, 1920×1080 ; vidéo WebM 8 s.
- **Interaction prévue** : la scène réelle se déforme légèrement sous le pointeur ; la vidéo n’en est que le repli.
- **Prompt** : « Slow dark liquid glass, large soft metaballs of electric blue #255BFF and ion #63C8FF merging under a deep ink surface #080B14, faint lilac #B6A1FF rim light, heavy vignette, very slow motion, seamless loop, no text. »

## 4. Liquide clair — studio

- **Rôle** : affiche de `liquid-light` (en-tête de `/about`).
- **Format** : 16:9, 2560×1440.
- **Prompt** : « Pale ice-blue background #E8F0FF with a few soft translucent drops of periwinkle #B4CBFF and sky #86B6FF floating and slightly merging, airy, iridescent edge highlights, generous empty space on the left, no text. »

## 5. En-têtes secondaires

**Marée (`tide`)** : 21:9, 2560×1100. « A wide undulating field of tiny points forming a slow wave, electric blue #255BFF to ion #63C8FF with lilac accents, viewed at a low angle, horizon fading into ink #080B14, no text. »

**Réseau (`network`)** : 16:9, 2560×1440. « Constellation-like mesh of thin blue lines and bright nodes, irregular, clustered on the right side, ink background #080B14, no text. »

## 6. Image de partage

- **Rôle** : `public/og.png` (Open Graph, X, LinkedIn).
- **Format** : 1200×630, PNG.
- **Consigne** : générer seulement le fond (atome de particules à droite, espace calme à gauche) ; le titre « We turn ideas into intelligent systems. » et le logo officiel sont composés ensuite, pas générés, pour respecter la marque.

## Ce qui ne doit pas être généré

- Le logo, le monogramme A, le mot-marque : seuls les fichiers officiels de `public/brand/` sont utilisés.
- Des captures d’Artemisia ou d’un autre produit : uniquement de vraies captures.
- Des portraits, clients, logos de clients, chiffres, graphiques de résultats.
