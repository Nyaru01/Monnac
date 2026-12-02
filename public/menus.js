// Every section of the page. Item ids are stored in the database: keep them stable.
export const sections = [
  {
    id: "24-soir",
    when: "Jeudi 24 au soir",
    short: "24 soir",
    title: "Le réveillon",
    items: [
      ["huitres", "🦪", "Huîtres"],
      ["escargots", "🐌", "Escargots persillés"],
      ["foie-gras", "🍞", "Foie gras et toasts"],
      ["saumon", "🐟", "Saumon fumé et blinis"],
      ["charcuterie", "🥓", "Saucisson et charcuterie"],
      ["feuilletes", "🥐", "Feuilletés apéritifs"],
      ["plateau-fromages", "🧀", "Plateau de fromages"],
    ],
  },
  {
    id: "25-midi",
    when: "Vendredi 25 à midi",
    short: "25 midi",
    title: "Le jour de Noël",
    items: [
      ["chapon", "🍗", "Chapon rôti au jus"],
      ["dauphines", "🥔", "Pommes dauphines"],
      ["fromages", "🧀", "Fromages"],
      ["glace", "🍨", "Glaces pomme de pin et mascarpone, mangue, passion"],
    ],
  },
  {
    id: "25-soir",
    when: "Vendredi 25 au soir",
    short: "25 soir",
    title: "Un dîner léger",
    items: [
      ["veloute", "🥣", "Velouté de légumes"],
      ["quiche", "🥧", "Quiche lorraine"],
      ["salade", "🥗", "Salade verte"],
    ],
  },
  {
    id: "26-midi",
    when: "Samedi 26 à midi",
    short: "26 midi",
    title: "On prolonge les fêtes",
    items: [
      ["roti", "🥩", "Rôti de bœuf"],
      ["puree", "🥔", "Purée maison"],
      ["haricots", "🌱", "Haricots verts"],
    ],
  },
  {
    id: "boissons",
    when: "Pour tout le séjour",
    short: "Boissons",
    title: "À boire",
    items: [
      ["champagne", "🍾", "Champagne"],
      ["vin-rouge", "🍷", "Vin rouge"],
      ["vin-blanc", "🥂", "Vin blanc"],
      ["bieres", "🍺", "Bières"],
      ["eau-plate", "💧", "Eau plate"],
      ["eau-petillante", "🥤", "Eau pétillante"],
      ["jus-fruits", "🍊", "Jus de fruits"],
    ],
  },
  {
    id: "matin",
    when: "Tous les matins",
    short: "Petit-déj",
    title: "Au petit-déjeuner",
    items: [
      ["pain-frais", "🥖", "Pain frais"],
      ["viennoiseries", "🥐", "Viennoiseries"],
      ["brioche", "🍞", "Brioche"],
      ["confitures", "🍓", "Confitures"],
      ["beurre", "🧈", "Beurre"],
      ["cafe", "☕", "Café"],
      ["the", "🍵", "Thé"],
      ["chocolat-chaud", "🍫", "Chocolat chaud"],
      ["danette", "🍮", "Danette extra noir pour Virgil"],
    ],
  },
];

// Already promised when the list was drawn up.
export const promised = [
  ["huitres", "Maryse"],
  ["glace", "Vero"],
];
