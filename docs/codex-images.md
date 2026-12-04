# Mission pour Codex : redessiner les images des plats

## Contexte

« Noël à Monnac » est une petite application web familiale. Chacun y indique quel plat il apporte pour les repas de Noël. Elle est en ligne sur https://monnac.up.railway.app.

- **Serveur :** Node 22, sans aucune dépendance (`server.mjs`).
- **Client :** modules ES natifs dans `public/`, sans framework ni étape de build.
- **Thème :** l'app est **toujours de nuit**. Fond bleu nuit (`#0f1830` à `#1d2a4d`), cartes `#1d2a4d`, texte clair.

Les images des plats sont aujourd'hui des petits SVG dessinés à la main, en code, dans **`public/food.js`**. Elles sont jugées trop simples. **Ta mission est de les refaire, plus belles, plus appétissantes et plus cohérentes entre elles.**

## Ce que tu dois modifier

**Un seul fichier : `public/food.js`**, et seulement l'objet `food` (avec ses petites fonctions utilitaires : `line`, `shape`, `wineGlass`, `bottle`, `mug`…).

Ne touche pas à :
- l'export `picture(id)` : sa signature et son `viewBox` (`-1 -1 50 50`) restent identiques ;
- `moments`, `moment(id)` et `drift`, qui sont les décors des en-têtes ;
- `app.js`, `style.css`, `menus.js` et le serveur.

```js
export const picture = (id) =>
  `<svg viewBox="-1 -1 50 50" aria-hidden="true">${food[id] || food.autre}</svg>`;
```

Chaque entrée de `food` est **une chaîne de balises SVG**, dessinée dans un carré de 48 × 48 unités. L'image est insérée telle quelle dans la page.

## Les images à faire (33)

Les identifiants sont enregistrés dans la base de données : **ne les renomme pas.**

| id | Libellé affiché | Indications |
|---|---|---|
| `huitres` | Huîtres | 1 ou 2 huîtres ouvertes, nacre, citron possible |
| `escargots` | Escargots persillés | coquille + beurre persillé vert |
| `foie-gras` | Foie gras et toasts | tranche de foie gras rosé sur un toast doré |
| `saumon` | **Truite fumée et blinis** | ⚠️ l'id reste `saumon`, mais on dessine de la **truite fumée** (tranches rose-orangé marbrées) et des blinis |
| `charcuterie` | Saucisson et charcuterie | saucisson tranché, rondelles |
| `feuilletes` | Feuilletés apéritifs | petits feuilletés dorés |
| `plateau-fromages` | Plateau de fromages | planche en bois + 2 ou 3 fromages |
| `chapon` | Chapon rôti au jus | volaille rôtie dorée, brillante |
| `dauphines` | Pommes dauphines | petites boules dorées |
| `fromages` | Fromages | une part de fromage à pâte + une croûte fleurie |
| `glace` | Glaces pomme de pin et mascarpone, mangue, passion | coupe avec 3 boules : crème pâle, orange (mangue), jaune à graines noires (passion) |
| `veloute` | Velouté de légumes | bol de soupe orange ou verte, vapeur |
| `quiche` | Quiche lorraine | part de quiche, pâte dorée, lardons |
| `salade` | Salade verte | saladier, feuilles bien vertes |
| `roti` | Rôti de bœuf | rôti ficelé, tranche rosée |
| `puree` | Purée maison | bol de purée, noisette de beurre |
| `haricots` | Haricots verts | fagot ou petit plat de haricots |
| `champagne` | Champagne | flûte ou bouteille, bulles dorées |
| `vin-rouge` | Vin rouge | verre de vin rouge |
| `vin-blanc` | Vin blanc | verre de vin blanc |
| `bieres` | Bières | chope ou bouteilles, mousse |
| `eau-plate` | Eau plate | bouteille d'eau bleue |
| `eau-petillante` | Eau pétillante | bouteille + bulles, différente de l'eau plate |
| `jus-fruits` | Jus de fruits | verre de jus orange + tranche d'orange |
| `pain-frais` | Pain frais | baguette ou boule de pain |
| `viennoiseries` | Viennoiseries | croissant |
| `brioche` | Brioche | brioche à tête |
| `confitures` | Confitures | pot avec tissu à carreaux sur le couvercle |
| `beurre` | Beurre | plaquette de beurre |
| `cafe` | Café | tasse de café fumante |
| `the` | Thé | tasse ou théière, étiquette du sachet |
| `chocolat-chaud` | Chocolat chaud | grand mug + chantilly ou guimauves |
| `autre` | (tout plat ajouté par la famille) | **paquet cadeau**, image par défaut |

`vin-rouge` et `cafe` servent aussi d'icônes dans la barre de navigation des repas (« boire » et « matin »).

## Où et à quelle taille elles s'affichent

L'image doit rester lisible **de 24 px à 120 px** :

| Endroit | Taille |
|---|---|
| Liste des plats (dans un rond « assiette ») | ~44 px (76 % d'un rond de 58 px) |
| Fiche « Qui apporte quoi » et historique | 32 à 40 px |
| Barre de navigation des repas | ~24 px |
| Fenêtre d'un plat (grand format, avec halo doré) | ~90 px (rond de 118 px) |

Le rond « assiette » derrière l'image est un dégradé bleu nuit (`#25335a` vers `#1d2a4d`) avec un fin bord clair. **L'image doit bien ressortir sur ce fond sombre.** Évite donc les contours noirs et les couleurs très sombres en grandes surfaces.

## Direction artistique

- **Style :** illustration « semi-flat » chaleureuse, comme des icônes de livre de cuisine pour enfants. Formes simples et arrondies, appétissantes, et **toutes du même style**.
- **Lumière :** elle vient **toujours d'en haut à gauche**. Utilise 2 ou 3 tons par matière (base, ombre, reflet), plus un petit reflet blanc semi-transparent.
- **Cadrage :** l'objet remplit environ 80 % du carré, est centré et posé (une ombre douce en ellipse sous l'objet est bienvenue). Il ne doit pas y avoir d'élément qui déborde du carré.
- **Palette :** couleurs chaudes et saturées mais pas criardes, en accord avec l'app :
  - orange `#c94b13` / `#ffab73` ;
  - or `#ffd27d` ;
  - vert sapin `#2d6b5a` / `#38a383`.
- **Pas de texte** dans les images, pas d'emoji, pas de photos.
- Chaque plat doit être **reconnaissable au premier coup d'œil** à 44 px. On doit pouvoir distinguer : vin rouge et vin blanc, eau plate et eau pétillante, `fromages` et `plateau-fromages`, café, thé et chocolat chaud.

## Contraintes techniques

1. **SVG pur, en ligne** : pas de fichiers image, pas de raster, pas de `<image>`, pas de police, pas de `<script>` ni `<foreignObject>`.
2. **Dégradés et filtres autorisés, mais attention aux identifiants.** La même image apparaît plusieurs fois sur la page. Si tu utilises `<defs>` (`linearGradient`, `radialGradient`, `clipPath`…), préfixe chaque id par l'id du plat, par exemple `id="g-chapon-1"`. Ainsi deux plats différents n'ont jamais le même id. Préfère les aplats et l'opacité quand c'est possible.
3. **Poids raisonnable** : `public/food.js` doit rester **sous ~60 Ko** (il fait 16 Ko aujourd'hui). Arrondis les coordonnées à 1 décimale.
4. Garde les petites fonctions utilitaires si elles t'aident : un même gabarit pour les verres, bouteilles et tasses garantit la cohérence.
5. JavaScript ES moderne, aucune dépendance, aucune étape de build.

## Comment vérifier

```powershell
node server.mjs
```

1. Ouvre http://localhost:3000. Les images s'affichent dans la liste des plats.
2. Touche un plat pour voir l'image en grand dans la fenêtre.
3. `http://localhost:3000/?jour=2026-12-24T19:00` simule le soir du réveillon.
4. **Pour tout voir d'un coup**, crée une page temporaire hors de `public/` (ne la commite pas) qui affiche `picture(id)` pour chaque id, sur le fond `#1d2a4d`, aux tailles 24, 44 et 96 px. Compare-les côte à côte.
5. La console du navigateur ne doit afficher aucune erreur.

⚠️ Le serveur lit les fichiers au démarrage : **redémarre `node server.mjs`** après chaque modification.

## Critères de réussite

- Les 33 ids ont une nouvelle image, dans un style homogène.
- Elles sont lisibles à 24 px et belles à 96 px, sur fond nuit.
- Seul `public/food.js` a changé, et `picture(id)` garde la même signature.
- Aucun id SVG n'est en double, aucune erreur dans la console.
- Un seul commit, avec un message en français, par exemple « Redessiner les images des plats ». **Ne pousse pas** : la mise en ligne est validée par le propriétaire.
