// Hand-drawn food pictures, 48 by 48, one per item id. Flat colours, light from the left.
const line = (d, color, width = 2) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, color) => `<path d="${d}" fill="${color}"/>`;
const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const oval = (x, y, rx, ry, color, turn = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ""}/>`;
const box = (x, y, w, h, r, color) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const turn = (angle, inner) => `<g transform="rotate(${angle} 24 24)">${inner}</g>`;

const wineGlass = (wine, light) =>
  box(22.8, 27, 2.4, 13, 0, "#a9bdd4") +
  oval(24, 40.5, 8.5, 2.3, "#a9bdd4") +
  shape("M14.5 6h19c2 12-1.500 22-9.500 22S12.500 18 14.500 6Z", "#dbe7f4") +
  shape("M13.700 14h20.600c.2 8-3.300 14-10.300 14s-10.500-6-10.300-14Z", wine) +
  oval(24, 14, 10.3, 2.1, light) +
  line("M17.500 18c.3 3 1.200 5 2.500 6.500", "#ffffff80", 1.8);

// A shared upper-left light and layered fills keep the icons free of SVG IDs.
const glint = (d, width = 1.7) => line(d, "#ffffff85", width);
const shade = (w = 16, y = 42) =>
  oval(24, y, w, 3.2, "#0b142b55") + oval(24, y + .3, w - 4, 1.7, "#0b142b55");
const plate = (y = 36) =>
  oval(24, y + 1.8, 20, 6, "#819bb8") + oval(24, y, 20, 5.2, "#e1ebee") +
  oval(24, y, 16, 3.5, "#a9bbcc");
const place = (x, y, content, scale = 1) =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' + content + "</g>";
const herb = (x, y) => place(x, y,
  shape("M0 5C-3 3-5 0-3-1c2-1 4 2 4 4 1-4 4-6 5-4s-1 5-6 6Z", "#38a383") +
  line("M0 3 3 0", "#a9d681", 1));
const blini = (x, y) => place(x, y,
  oval(0, 1.5, 8, 4.5, "#bd6a35") + oval(0, 0, 8, 4.2, "#ffd27d") +
  oval(-.6, -.6, 6.1, 2.8, "#eeb765") + glint("M-5-1c1-1 3-1 4-1") +
  dot(2.2, 1, .9, "#bc7c45"));
const pastry = (x, y) => place(x, y,
  box(-8, -3, 16, 12, 4, "#ba622f") + line("M-6 3H6M-5 6H5", "#f0ac55", 1.5) +
  shape("M0-8c3 0 8 4 8 7S3 4 0 4-8 2-8-1-3-8 0-8Z", "#ffc165") +
  oval(-1, -2, 3.7, 2, "#e79142", -20) + glint("M-5-2l3-3"));
const puff = (x, y, angle) => place(x, y,
  oval(0, 0, 7.8, 7.4, "#ce7835", angle) + oval(-.8, -.9, 6.8, 6.2, "#f7b653", angle) +
  shape("M-6 0c0-3 3-5 6-5 2 0 3 1 4 2-4-1-7 0-10 3Z", "#ffd987") +
  glint("M-4-2l1.5-1.2") + dot(2, 2, 1, "#c77b36"));
const cheeseWheel = (x, y, scale) => place(x, y,
  shape("M-10-2h20v5c0 3-4 5-10 5s-10-2-10-5Z", "#e0bc99") +
  oval(0, -2, 10, 5, "#fff3db") +
  shape("M0-2 9-5c2 2 1 4-2 6ZM0-2l7 1v5L0 3Z", "#f7d893") +
  glint("M-7-3c2-1 4-2 7-2") + dot(-4, 3, 1, "#fff2d6") + dot(-7, 2, .8, "#fff2d6"), scale);
const cheeseWedge = (x, y, scale) => place(x, y,
  shape("M-11 0 8-10l4 4V8c0 1-1 2-2 2l-19-3c-1 0-2-1-2-2Z", "#e69c40") +
  shape("M-11 0 8-10c2 1 3 2 4 4v3Z", "#ffe29a") +
  shape("M-11 0 12-3V7l-21-2c-1 0-2-1-2-2Z", "#ffc961") +
  oval(-4, 2, 1.9, 1.5, "#de983d") + oval(6, 2.3, 2.6, 1.9, "#de983d") +
  glint("M-5-2 6-7"), scale);
const bowl = (base, dark, lit, rim, upper) =>
  shade(17) + shape("M5 24h38c0 9-7 18-19 18S6 34 5 24Z", dark) +
  shape("M5 24h37c-1 8-8 15-19 15S7 33 5 24Z", base) +
  line("M9 29c1 3 4 5 7 6", lit, 2.2) + glint("M9 29l1.4 2") +
  oval(24, 24, 19, 5.5, rim) + upper;
const steamed = (d) => line(d, "#e3eef0b3", 1.8);

const wine = (surface, body, shadow) =>
  shade(9) + oval(24, 41, 9.5, 2.7, "#a1b6cf") +
  oval(23.5, 40, 8.6, 1.3, "#e3eef0") + box(22.7, 27, 2.6, 13, 1, "#dce9ec") +
  shape("M12 9c0-4 24-4 24 0 0 7 1 12-3 17-2 3-5 5-9 5s-7-2-9-5c-4-5-3-10-3-17Z", "#b3c9df") +
  shape("M13 16h22c0 8-4 13-11 13s-11-5-11-13Z", shadow) +
  shape("M13 16h20c-1 7-4 11-10 11-7 0-9-4-10-11Z", body) +
  oval(24, 16, 11, 3.1, surface) + oval(24, 8.5, 11, 2.8, "#2c4260") +
  glint("M14 8c3-2 11-2 16-1M15.5 12l.3 6c.2 2 1 4 2.2 5", 1.8);

const bottle = (glass, shadow, cap, label, sparkling = false) =>
  shade(12) +
  shape(sparkling
    ? "M20 8h8v6c0 5 7 6 7 12v11c0 4-2 6-5 6H18c-3 0-5-2-5-6V26c0-6 7-7 7-12Z"
    : "M19 8h10v5c0 4 4 5 4 10v16c0 2-1 4-4 4H19c-3 0-4-2-4-4V23c0-5 4-6 4-10Z", shadow) +
  shape(sparkling
    ? "M20 9h6v6c0 4 6 5 6 11v9c0 3-1 5-4 5H18c-3 0-5-2-5-5v-9c0-6 7-7 7-12Z"
    : "M19 9h8v5c0 4 3 5 3 9v15c0 2-1 3-3 3h-8c-3 0-4-2-4-4V23c0-5 4-6 4-10Z", glass) +
  box(18, 5, 12, 5, 1.6, cap) + glint("M20 6.5h5m-7 13c0-2 2-3 3-5", 1.4) +
  box(sparkling ? 13 : 15, 23, sparkling ? 22 : 18, 12, 2.2, label) +
  line("M17 38h9", "#ffffff60", 1.4);

const cup = (base, dark, light, drink, tall = false) => {
  const rim = tall ? 17 : 22;
  return line(tall ? "M35 21c12-2 11 14-1 14" : "M35 24c12-2 12 11-2 12", dark, 4) +
    line(tall ? "M36 21c7-1 9 5 5 9" : "M37 24c5-1 8 2 5 6", light, 2) +
    shape(tall
      ? "M9 17h27l-2 21c0 3-3 5-5 5H16c-3 0-5-2-5-5Z"
      : "M7 22h30c0 11-5 17-15 17S8 33 7 22Z", dark) +
    shape(tall
      ? "M9 17h23l-2 19c0 3-2 4-5 4H15c-2 0-4-1-4-4Z"
      : "M7 22h26c0 10-5 14-13 14-6 0-11-5-13-14Z", base) +
    oval(tall ? 22.5 : 22, rim, tall ? 13.5 : 15, 5.5, light) +
    oval(22, rim + .7, tall ? 11 : 12.5, 3.6, drink) +
    glint(tall ? "M13 25l.8 9" : "M12 27c.5 2 2 4 4 5", 2);
};


export const food = {
  huitres:
    shade(17, 40) +
    shape("M8 36C3 34 3 28 6 25c-2-5 1-8 5-9 0-4 5-8 10-7 4-4 10-4 13-1 6-1 10 5 9 10 3 4 1 8-3 10-1 5-5 7-10 7-4 5-10 5-14 3-3 2-7 0-8-2Z", "#a393ae") +
    shape("M8 33c-3-3 0-7 2-9-1-5 3-7 6-9 2-3 5-4 8-4 4-3 9-2 13 0 4 2 4 6 3 8 2 3 0 6-3 7-3 4-7 6-11 5-4 4-9 4-13 3-2 1-4 0-5-1Z", "#f5e8e2") +
    shape("M11 30c2-9 10-15 18-16 5-1 8 2 8 5-1 6-7 7-12 9-5 0-8 5-12 4Z", "#bfc7d7") +
    shape("M14 29c2-6 7-11 14-12 5-1 7 2 5 5-2 3-7 4-10 4-4 1-7 5-9 3Z", "#e7c4c0") +
    line("M7 30l3 2M17 36l2-2M34 30l3-2", "#786c8b", 1.5) +
    glint("M14 21c3-4 7-6 11-7M17 28c2-3 4-4 7-5") +
    shape("M27 37c5-7 11-9 17-5-2 7-9 11-17 5Z", "#f2ba3d") +
    shape("M30 36c4-5 8-6 12-4-2 5-7 7-12 4Z", "#fff1a1") +
    line("M35 36l1-4m-1 4 4 1", "#e9c355", 1.3),
  escargots:
    shade() + plate() +
    shape("M9 30c-1-8 3-15 9-19 7-5 18-3 22 5 5 8 0 17-9 20-10 4-21 1-22-6Z", "#a86b47") +
    shape("M10 28c-1-8 5-16 12-18 7-2 14 0 17 6 3 7-1 13-7 16-8 4-21 4-22-4Z", "#d49a61") +
    line("M29 24c3-1 3-6-1-6-6 0-8 8-3 11 6 3 12-3 12-9 0-7-8-10-14-7-4 2-6 4-7 7", "#a96a43", 2.3) +
    glint("M13 20c2-4 6-7 10-8") +
    shape("M5 30c0-4 4-7 9-8s9 2 9 6c0 6-6 9-12 9-5 0-7-4-6-7Z", "#2d6b5a") +
    oval(13, 29, 7.4, 4.8, "#69a956", -18) +
    line("M8 29l2-1m4 3 2-2m-3-3 2-.4", "#d8e58e", 1.8) + glint("M7 30c0-2 2-3 3-4"),
  "foie-gras":
    shade() + turn(-12,
      shape("M5 24c0-6 6-9 12-9h15c7 0 11 4 11 9 0 3-3 4-3 7v5c0 4-2 6-6 6H14c-4 0-6-2-6-6v-5c0-3-3-4-3-7Z", "#bc6d39") +
      shape("M7 23c0-5 5-8 10-8h15c6 0 9 3 9 7 0 2-3 4-3 7v6c0 2-1 4-4 4H14c-3 0-4-2-4-4v-6c0-3-3-4-3-6Z", "#f1b85f") +
      shape("M10 23c0-3 4-5 9-5h12c5 0 7 2 7 5 0 2-3 4-3 6v5c0 2-1 2-3 2H16c-2 0-3-1-3-3v-4c0-3-3-4-3-6Z", "#ffdb95") +
      dot(15, 26, 1, "#cf9252") + dot(34, 27, .9, "#cf9252") + dot(18, 33, .9, "#cf9252")) +
    shape("M12 23c0-5 6-10 15-11 8-1 12 2 12 7v5c-2 5-8 8-16 9-7 0-11-2-11-6Z", "#b97567") +
    oval(25.5, 21, 14, 8, "#efb6a0", -15) +
    shape("M15 22c1-4 7-7 13-8 3 0 6 0 7 2-6 0-13 2-17 6Z", "#ffd7be") +
    dot(21, 23, 1, "#a96b61") + dot(29, 20, 1.1, "#a96b61") + glint("M17 20c2-1 4-2 6-2") +
    herb(31, 12),
  saumon:
    shade() + plate(37) + blini(12, 32) + blini(20, 37) +
    shape("M6 22c4-9 12-10 18-12 5-2 7-5 13-3l1 5c-2 5-7 5-11 7-7 4-10 8-16 8-3 0-6-2-5-5Z", "#da6d57") +
    shape("M6 21c5-6 9-8 16-10 6-1 11-6 15-4 2 1 1 4-2 5-6 2-10 3-15 8-5 4-12 6-14 1Z", "#ffab83") +
    shape("M14 29c4-7 10-8 16-11 5-3 8-7 12-5 3 2 2 7-1 9-3 3-6 3-9 6-5 4-9 8-15 7-4 0-5-3-3-6Z", "#df755d") +
    shape("M14 29c5-6 11-7 17-11 4-2 8-5 11-5 2 2 0 5-3 7-5 2-8 4-12 8-5 5-12 5-13 1Z", "#ff997b") +
    line("M10 21c4-4 8-5 12-7s7-2 9-4M18 29c3-3 8-4 12-7s7-4 10-5M23 32c3-2 5-4 8-5", "#ffd3b4", 1.5) +
    glint("M13 17l3-1.4") + blini(35, 36) + herb(29, 32),
  charcuterie:
    shade() + place(3, 0, turn(-29,
      box(4, 12, 33, 17, 8, "#9d4c4a") + box(4, 12, 32, 13, 6.5, "#bf6661") +
      line("M7 20H4l-2-1m2 1-2 2", "#e5b180", 1.6) +
      line("M11 16c3-2 8-2 13-2m-9 6 2-1m3 4 2-1", "#ed9e8a", 1.7) + glint("M10 16l2-1"))) +
    oval(33, 20, 9, 10, "#9f494a", 19) + oval(33, 19, 7.5, 8.5, "#e27f74", 19) +
    dot(32, 17, 1.4, "#ffdcc3") + dot(36, 20, 1.3, "#ffdcc3") + dot(31, 23, 1.2, "#ffdcc3") +
    oval(19, 32, 10, 8, "#a8524d", -19) + oval(19, 30, 9, 7, "#e78b78", -19) +
    dot(15, 30, 1.2, "#ffdcc3") + dot(20, 27, 1.6, "#ffdcc3") + dot(22, 32, 1.2, "#ffdcc3") +
    oval(32, 36, 10, 7.6, "#a8524d", -15) + oval(32, 34, 8.7, 6.7, "#e78b78", -15) +
    dot(29, 34, 1.4, "#ffdcc3") + dot(33, 31, 1.1, "#ffdcc3") + dot(36, 35, 1.5, "#ffdcc3") +
    glint("M25 33c1-2 4-3 6-3"),
  feuilletes:
    shade() + pastry(24, 16) + pastry(14, 26) + pastry(34, 26) +
    pastry(24, 33) + dot(25, 30, 1, "#fff0bd"),
  "plateau-fromages":
    shade(19) +
    box(3, 29, 42, 12, 6, "#a36646") + box(3, 27, 42, 11, 5.5, "#d69b60") +
    line("M7 34c4 1 7 1 10 0m14 1c4 1 7 0 10-1", "#ba7e50", 1.4) +
    glint("M7 31l4-1") + cheeseWedge(16, 22) + cheeseWheel(34, 27) +
    dot(19, 33, 2.5, "#b34965") + dot(23, 35, 2.4, "#c55b78") + dot(23, 31.5, 2.4, "#df8192") +
    glint("M22 31l.6-.5"),
  chapon:
    shade(19) + plate(37) + oval(25, 36.5, 14, 3.3, "#bd8158") +
    shape("M7 28c0-10 8-18 19-18 9 0 15 7 15 15 0 9-8 13-18 13S7 34 7 28Z", "#af552a") +
    shape("M7 27c1-9 8-17 18-17 8 0 14 4 14 12 0 9-10 13-19 13-8 0-14-2-13-8Z", "#ec9a48") +
    shape("M10 25c2-7 8-12 15-12 3 0 5 0 7 2-8-1-15 4-21 12Z", "#ffc16b") +
    glint("M12 23c2-3 5-5 8-6", 2) +
    shape("M35 23l4-8c-1-3 1-5 3-3 3-1 4 2 2 4l-5 9Z", "#ffebce") +
    shape("M22 33c-4-4 0-10 6-12 5-2 9-3 12 0 3 3 0 7-4 10-5 4-11 6-14 2Z", "#c66b31") +
    shape("M23 31c-2-3 2-7 6-9 5-2 8-2 10 0-2 5-11 10-16 9Z", "#eea04f") +
    glint("M25 28c2-2 5-3 7-4") + herb(11, 34),
  dauphines:
    shade() + plate(37) + puff(17, 19, -20) + puff(31, 20, 23) +
    puff(12, 30, 26) + puff(36, 31, -15) + puff(24, 33, -16),
  fromages:
    shade() + cheeseWedge(17, 20, 1.2) + cheeseWheel(31, 30, 1.2),
  glace:
    shade(11) + box(21.5, 31, 5, 10, 2, "#97b8cf") +
    oval(24, 41, 10, 2.5, "#9dbbd1") + glint("M18 40.5c2-.7 5-.9 7-.9") +
    dot(24, 13.5, 9.3, "#cdae91") + dot(23.2, 12.4, 8.1, "#fff0d6") +
    glint("M18 12c.5-2.5 2-4 4-4") +
    dot(15, 20, 9.4, "#dd7e3b") + dot(14.3, 18.8, 8.2, "#ffad53") +
    glint("M9 18c.4-2 1.6-3 3-4") +
    dot(33, 20, 9.4, "#e3ae48") + dot(32.4, 18.9, 8.4, "#ffdb71") +
    glint("M27 18c.4-2 1.7-3 3-4") +
    oval(31, 15.7, 1, .7, "#49344a", -26) + oval(36, 17, 1.1, .8, "#49344a", 27) +
    oval(32.8, 20.5, 1.1, .8, "#49344a", -18) + oval(38, 21, .9, 1, "#49344a", 20) +
    shape("M5 23h38c-1 10-8 14-19 14S6 33 5 23Z", "#86a6c5") +
    shape("M5 23h33c-2 8-7 11-16 11-8 0-14-3-17-11Z", "#abcbdc") +
    line("M6 23h36", "#e5f1ef", 2.7) + glint("M10 27c1.7 2.5 3 3 5 4", 1.8),

  veloute:
    steamed("M18 15c3-3-3-5 0-9m9 8c3-4-3-5 0-10") +
    bowl("#6194aa", "#426782", "#a2c6d0", "#c3dbdb",
      oval(24, 23.8, 16.8, 4, "#f3a05a") +
      line("M13 24c3-4 10-2 11 0 1 2 7 2 11-1", "#ffd18b", 2) +
      line("M18 23c2-1 4-1 5 0", "#fff1cc", 1.4) +
      dot(28, 22, 1.1, "#2d6b5a") + dot(33, 24.5, .9, "#2d6b5a")),
  quiche:
    shade() +
    shape("M5 18c9-7 25-8 38 1l-1 8-14 15c-1 1-3 1-4 0L7 25Z", "#bd7440") +
    shape("M6 19c10-7 24-7 36 0L27 36c-.7 1-2 1-3 0Z", "#efb264") +
    shape("M9 20c9-5 22-6 30 0L26 35Z", "#ffe092") +
    line("M6 18c11-8 25-8 36 1", "#d48a47", 3.2) + glint("M9 16c3-2 7-3 11-3") +
    line("M15 19l3 1m5-2 4 1m2 4 3-.8m-11 2 3 1m.5 4 3-.8", "#bd6553", 2.8) +
    dot(30, 19, .9, "#5b9352") + dot(22, 28, .9, "#5b9352"),
  salade:
    bowl("#d99263", "#a95d4e", "#f1b486", "#f0b281",
      oval(24, 23, 17, 5.4, "#785d4a") +
      shape("M8 22C4 16 6 11 10 12c2-4 7-3 9 1-1-5 3-8 6-5 4-3 7 0 7 5 4-4 8-3 9 1 4 1 4 6 0 9-6 4-27 4-33-1Z", "#409166") +
      shape("M10 22c-2-3-3-8 1-8 2-3 6-3 8 1 1-4 3-6 6-4 4-2 6 3 5 7 4-4 9-5 11-1 1 4-3 7-7 8H13Z", "#91c669") +
      shape("M12 25c0-5 1-8 5-8 3-1 6 2 7 7 3-5 7-7 10-5 3 0 4 3 3 6-8 2-18 3-25 0Z", "#59ab72") +
      line("M13 16l4 7m7-11v8m13-3-3 5", "#cde59a", 1.4) +
      dot(12, 23, 2.4, "#ee8267") + dot(29, 23, 2.5, "#ed765d") +
      glint("M11 22l.6-.5M28 22l.7-.5") + line("M6 25c6 4 23 5 36 0", "#f0b281", 2.5)),
  roti:
    shade(18) + plate(37) +
    shape("M5 25c0-8 8-15 19-16 11-2 20 4 20 13 0 8-7 13-18 14C14 38 5 34 5 25Z", "#8e4b40") +
    shape("M5 24c0-7 9-14 19-15 8-1 13 1 16 5-3 9-15 14-27 16-5 0-8-2-8-6Z", "#c27a57") +
    glint("M9 21c3-5 8-7 13-8") +
    line("M13 13c-5 6-5 16-1 20m9-23c-5 6-5 17-1 24m9-25c-4 7-3 16 0 24M8 22c7-5 15-7 22-7", "#edca9e", 1.8) +
    oval(31.5, 24, 10.5, 11.6, "#a95b4a", 24) + oval(31.5, 24, 8.2, 9.2, "#e28c83", 24) +
    oval(33, 32.8, 11.3, 7, "#9b5345", -19) + oval(32.5, 31.3, 10.2, 5.8, "#e39185", -19) +
    oval(32.5, 31, 7.8, 3.8, "#f4b0a1", -19) + glint("M26 32c1-2 4-3 6-3"),
  puree:
    bowl("#ad83b0", "#795f94", "#d1aed0", "#e1bfda",
      shape("M7 24c1-4 4-5 8-6 0-4 5-5 9-4 2-3 8-2 10 1 1 1 1 3 3 4 3 1 4 3 4 5-7 5-27 5-34 0Z", "#ffdf9a") +
      shape("M10 24c3-4 8-4 13-5 6-2 10-1 15 3-7 3-21 4-28 2Z", "#fff0bd") +
      line("M13 24c3-2 7-1 10-2s6-1 10 0", "#e6b96b", 1.7) +
      shape("M19 14l7-3 5 3v3l-7 3-5-3Z", "#efa943") +
      shape("M19 14l7-3 5 3-7 3Z", "#ffed9d") +
      glint("M22 14l4-1.5M16 19c2-1 3-1 5-1", 1.2)),
  haricots:
    shade(16) +
    line("M6 28c12 5 23-5 32-19M9 38c10 2 24-6 33-19", "#2d6b5a", 5) +
    line("M7 27c12 3 22-6 30-18M10 37c11 1 24-7 31-18", "#62b37b", 3.5) +
    line("M10 22c10 2 21-4 25-12M13 42c12-2 23-8 30-17", "#91c671", 3.5) +
    line("M6 33c12 3 26-9 34-19", "#38a383", 5.2) +
    line("M8 32c8 2 19-5 24-10", "#a7db96", 1.4) + glint("M10 21.5c2 .5 5 .4 7 0") +
    line("M19 23c1 4 5 10 11 13", "#b7724c", 4) +
    line("M19 23c1 4 5 10 11 13m-8-8c-6 1-8-2-6-3 2-2 5 0 6 3 1-5 4-7 6-6 2 3-1 5-6 6Z", "#f1c891", 1.8),
  champagne:
    shade(11) + oval(24, 41, 9.5, 2.6, "#9cb3cc") + oval(23, 40, 8.5, 1.3, "#e3eef0") +
    box(22.7, 27, 2.6, 13, 1, "#dce9ec") +
    shape("M15 8c0-3 18-3 18 0l-2 16c-.5 4-3 7-7 7s-6.5-3-7-7Z", "#cadde4") +
    shape("M16.5 12h15l-1.8 12c-.5 3-2.7 5-5.7 5s-5-2-5.6-5Z", "#d89946") +
    shape("M16.5 12h12l-1 11c-.5 3-2 4.5-4 4.5-2.8 0-4.8-2-5.2-5Z", "#ffd27d") +
    oval(24, 12, 7.5, 2.1, "#ffe8a3") + glint("M17 7.5c3-1 8-1 11-.6M19 14l1.5 8") +
    dot(24, 23, 1.2, "#fff3c2") + dot(25.5, 18, 1.2, "#fff3c2") +
    dot(23, 14.5, .9, "#fff3c2") + dot(11, 12, 1.6, "#ffd27d") +
    dot(37, 10, 1.6, "#ffd27d") + dot(39, 5, 1, "#ffe8a3"),
  "vin-rouge": wine("#dc6b7b", "#ba425b", "#983555"),
  "vin-blanc": wine("#ffecad", "#f5cf72", "#d7a353"),
  bieres:
    shade(14) + line("M32 20c13-2 14 14 0 14", "#8caac2", 4.5) +
    line("M34 20c7-1 9 4.5 6 8", "#daeceb", 2.3) +
    box(7, 13, 28, 29, 5, "#a8bdcd") + box(8.5, 16, 25, 23, 3, "#d58838") +
    box(9, 15, 21, 22, 3, "#ffbd60") +
    line("M14 23v10m7-11v13m7-13v13", "#ffe09a", 2.1) +
    shape("M7 16c-2-3 0-7 4-7 2-5 9-6 13-3 4-2 8 0 9 3 5 0 6 4 3 7-2 3-6 1-9 2-3 0-4 5-7 4-2-1-1-4-4-4-3 0-6 1-9-2Z", "#fff0d9") +
    glint("M12 11c1-2 4-3 6-3M11 24v4") + dot(28, 11, 1.3, "#e5cbaa"),
  "eau-plate":
    bottle("#91cceb", "#4d83bd", "#3468a6", "#dcedf3") +
    shape("M24 24c2 2.7 4 4.5 4 6.7a4 4 0 0 1-8 0c0-2.2 2-4 4-6.7Z", "#5a9ecf") +
    glint("M22 30l.7-1.5", 1.2),
  "eau-petillante":
    bottle("#8bd2bc", "#429482", "#2d6b5a", "#d8f1d8", true) +
    line("M19 29a2 2 0 1 1 4 0 2 2 0 1 1-4 0Zm6 2a1.6 1.6 0 1 1 3.2 0 1.6 1.6 0 1 1-3.2 0Z", "#368575", 1.5) +
    dot(25, 25.5, 1.2, "#368575") + dot(36, 16, 2.6, "#86d9bf") +
    dot(39.5, 10, 1.5, "#c8f0d7") + dot(36, 5, 1, "#86d9bf"),
  "jus-fruits":
    shade(13) +
    shape("M9 14h27l-3 25c-.3 2-1 3-3 3H15c-2 0-3-1-3.3-3Z", "#abc4d4") +
    shape("M10 17h25l-2.8 20c-.2 2-1 2.5-3 2.5H16c-2 0-3-1-3.3-3Z", "#e68632") +
    shape("M10 17h21l-2 18c-.2 2-1 3-3 3H16c-2 0-3-1-3.3-3Z", "#ffab52") +
    oval(22.5, 17, 12.5, 3.2, "#ffd28c") + glint("M14 23l1.4 10", 2) +
    line("M22 17l-3-10-6-3", "#9d5a82", 2.6) + glint("M17 7l-4-2") +
    dot(35, 14, 9, "#eb893f") + dot(34.5, 13.5, 7.6, "#ffe5a7") +
    dot(34.5, 13.5, 6, "#ffaf59") +
    line("M34.5 8v11M29.5 11l10 5m-10 0 10-5", "#ffe9a8", 1.2) +
    glint("M29 11c1-2 2-3 4-3"),

  "pain-frais":
    shade(17) + turn(-37,
      shape("M10 15h28c5 0 8 4 8 9s-3 9-8 9H10c-5 0-8-4-8-9s3-9 8-9Z", "#bb713c") +
      shape("M10 15h28c5 0 8 3 8 7s-4 8-9 8H10c-5 0-8-3-8-7s3-8 8-8Z", "#eca855") +
      shape("M9 17c7-1 22-1 31 1 4 1 4 4 3 5-7-4-27-5-36-2-2 0-1-3 2-4Z", "#ffc974") +
      line("M11 18c0 3 1 6 4 8m5-9c0 3 1 6 4 8m5-8c0 3 1 6 4 8m5-7c0 2 1 4 3 5", "#ffe4a8", 2.8) +
      glint("M7 20l2-1")),
  viennoiseries:
    shade(18, 39) +
    shape("M4 35c-2-4 0-9 4-13 3-8 9-13 16-13s13 5 16 13c4 4 6 9 4 13-1 4-5 5-8 2l-5-6c-4 3-10 3-14 0l-5 6c-3 3-7 2-8-2Z", "#b86430") +
    shape("M5 32c0-4 3-8 6-10 3 0 6 3 7 6-4 0-7 8-10 8-2 0-3-2-3-4Zm38 0c0-4-3-8-6-10-3 0-6 3-7 6 4 0 7 8 10 8 2 0 3-2 3-4Z", "#e79a46") +
    shape("M8 24c0-5 4-11 9-12 3 4 4 12 2 17-3 0-4 0-6 2-1-3-3-5-5-7Zm32 0c0-5-4-11-9-12-3 4-4 12-2 17 3 0 4 0 6 2 1-3 3-5 5-7Z", "#f4b65f") +
    shape("M17 12c3-4 11-4 14 0 2 4 2 13 .5 17-2 4-13 4-15 0-1-4-1-13 .5-17Z", "#eda050") +
    shape("M17 13c3-3 9-4 13-1-1 4-3 6-5 9-3 4-6 5-9 4 0-4 0-9 1-12Z", "#ffcb75") +
    glint("M19 15c2-2 5-3 8-3M11 22c1-3 2-5 4-6M7 31l1-2") +
    line("M19 28c3 2 7 2 10 0", "#da8540", 1.6),
  brioche:
    shade() +
    shape("M8 26h32l-4 13c-.5 3-2 4-5 4H17c-3 0-4.5-1-5-4Z", "#bb713d") +
    shape("M9 26h29l-4 12c-.5 2-2 3-4 3H17c-3 0-4-1-4.5-3Z", "#efa957") +
    line("M14 30l3 9m3-8 1 9m5-9-1 9m7-10-2 9", "#d38a46", 2) +
    oval(24, 25, 17.5, 9.5, "#a85c35") + oval(22.5, 23.5, 15, 7.5, "#d68a4a") +
    shape("M8 24c1-5 7-8 15-8 4 0 7 1 9 2-8 0-16 5-24 6Z", "#f6b35c") +
    dot(24, 13, 9, "#b46a3c") + dot(22.8, 11.7, 7.6, "#e29c55") +
    shape("M17 13c0-5 4-8 9-7-2 3-5 5-9 7Z", "#ffc477") + glint("M18 10c1-1 2-2 4-2M11 23l3-2"),
  confitures:
    shade(15) +
    box(9, 12, 30, 30, 7, "#82465c") + box(10, 13, 26, 27, 6, "#bb586d") +
    box(12, 17, 4, 17, 2, "#dd8991") + glint("M13 21v5") +
    box(15, 22, 21, 14, 4, "#ffe8cd") +
    dot(23, 29, 3.2, "#ad4562") + dot(28.5, 29, 3.1, "#d26277") +
    line("M24 28c0-2 1-3 3-4m0 4c0-2-1-3-2-4", "#55956b", 1.4) +
    shape("M11 6h26c2 0 3 1 4 4l2 7c-3 2-5-1-7 0-3 2-5 0-8 0s-5 2-8 0c-2-1-5 2-7 0-2-1-4 2-8 0l2-7c1-3 2-4 4-4Z", "#fff1df") +
    line("M12 8l-1 8m7-8-.5 8M24 8v8m6-8 .5 8M36 8l1 8M8 10h32M7 14h34", "#d77883", 1.8) +
    line("M9 18c8-1 22-1 30 0", "#eda76d", 1.8),
  beurre:
    shade(18) + plate(36) +
    shape("M7 23l11-10h24v13L31 37H7Z", "#d69b45") +
    shape("M7 23h24v13H7c-1 0-2-1-2-2v-8c0-1 1-2 2-3Z", "#ffd675") +
    shape("M7 23l10-10h24c1 0 2 1 1 2L31 25H7c-1 0-1-1 0-2Z", "#ffedaa") +
    line("M19 14 9 24v10m6-10v9", "#edba61", 1.5) +
    shape("M31 25l10-9v9l-10 9Z", "#ecb654") + glint("M21 15h12m-13 11h7"),
  cafe:
    shade(15) + oval(23, 38, 19, 5, "#a7bdcb") + oval(22, 37, 18, 3.5, "#e4ece1") +
    steamed("M18 15c-4-4 4-6 0-10m8 10c-4-4 4-6 0-10") +
    cup("#db815a", "#ad5946", "#f2ae83", "#744334") +
    line("M14 23c3-3 8-2 12-1", "#d09862", 1.6) + glint("M16 21l3-.5", 1.2),
  the:
    shade(15) + steamed("M21 13c-3-3 2-5 0-8m8 8c-3-3 2-6 0-9") +
    cup("#5ba793", "#327966", "#b2d8be", "#c68343") +
    line("M15 22c3-1 7-2 11-1", "#ecc071", 1.4) +
    line("M28 22c4 2 4 6 3 9", "#fff0cd", 1.4) +
    box(26.5, 29, 8, 9, 1.8, "#fff0cd") +
    shape("M29 36c-1-3 1-5 4-5 0 3-1 5-4 5Z", "#569d6d"),
  "chocolat-chaud":
    shade(16) + steamed("M22 11c-2-2 1-4 0-6") +
    cup("#a986b0", "#755e95", "#dab7d7", "#835045", true) +
    shape("M12 17c0-2 3-3 5-3-1-2 1-4 4-4 0-3 4-4 5-4-1 2 0 3 3 4 2 1 2 3 1 4 4 0 5 3 2 4-5 3-16 3-20-1Z", "#fff2df") +
    line("M16 16c3 1 8 1 12-.5m-8-2c2 0 5 0 7-1", "#e4c4bf", 1.3) +
    glint("M22 11l2-1") + dot(29, 16, .9, "#995e53") + dot(19, 15, .9, "#995e53") +
    line("M24 28c-3-3-6 0-3 3l3 3 3-3c3-3 0-6-3-3Z", "#f5d6e0", 1.5),
  autre:
    shade(18) +
    shape("M24 16c-7 1-14-2-14-7 0-3 3-5 6-4 4 1 7 5 8 9 2-5 5-9 9-9 4 0 6 4 4 7-2 4-8 5-13 4Z", "#e8a546") +
    shape("M22 14c-4-5-9-7-9-4 0 2 4 4 9 4Zm4 0c4-5 8-7 9-4 0 2-4 4-9 4Z", "#674c57") +
    glint("M13 8c2-2 5 0 6 1M30 8l2-1") +
    box(7, 20, 34, 22, 4, "#9d4754") + box(7, 20, 29, 19, 3, "#cc5b65") +
    box(5, 15, 38, 10, 3, "#e07875") + box(6, 15, 33, 6.5, 2.5, "#f29b89") +
    box(20.3, 15, 7.4, 27, 1.2, "#f4ba56") + box(20.3, 15, 4.8, 24, 1, "#ffd27d") +
    glint("M9 18h7m6 0v5") + dot(34, 31, 1.5, "#ef8e83") + dot(12, 34, 1.4, "#ef8e83"),
};


export const picture = (id) =>
  `<svg viewBox="-1 -1 50 50" aria-hidden="true">${food[id] || food.autre}</svg>`;

// The moment of each section: night, midday, evening, drinks, morning.
const star = (x, y, r) =>
  shape(`M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28}-${r * 0.72} ${r * 0.28}-${r * 0.28} ${r * 0.72}-${r * 0.28}-${r * 0.72}-${r * 0.72}-${r * 0.28} ${r * 0.72}-${r * 0.28}Z`, "#f2b443");
const rays = [0, 45, 90, 135, 180, 225, 270, 315]
  .map((angle) => `<g transform="rotate(${angle} 40 40)">${line("M40 8v7", "#f5a94a", 4.5)}</g>`)
  .join("");
export const moments = {
  "24-soir":
    shape("M46 12a28 28 0 1 0 22 42A24 24 0 0 1 46 12Z", "#f7cf7a") + star(58, 22, 9) + star(70, 38, 6) + star(52, 40, 5) + star(16, 14, 6),
  "25-midi": rays + dot(40, 40, 19, "#f8bd5b") + dot(35, 35, 11, "#fbd48a"),
  "25-soir":
    dot(40, 44, 30, "#ffffff1c") + dot(40, 44, 22, "#ffd9a8") + star(34, -6, 6) + star(54, -16, 4) + star(78, 0, 5),
  "26-midi":
    dot(52, 28, 17, "#f8c562") + oval(26, 50, 17, 11, "#fff") + oval(44, 52, 20, 13, "#fff") + oval(34, 44, 13, 12, "#fff") + oval(58, 56, 13, 9, "#fff"),
  boissons:
    `<g transform="translate(3 14) rotate(-14 24 24)">${wineGlass("#e9b04c", "#f6d58e")}</g><g transform="translate(30 14) rotate(14 24 24)">${wineGlass("#c23a55", "#dd7387")}</g>` + star(40, 10, 8),
  matin:
    dot(40, 46, 32, "#ffffff26") + dot(40, 46, 22, "#fff0c8") + line("M40 4v8M11 17l6 6M69 17l-6 6M-2 46h8M74 46h8", "#ffe9bd", 4),
};
export const moment = (id) => `<svg class="moment${["25-soir", "matin"].includes(id) ? " low" : ""}" viewBox="0 0 80 80" aria-hidden="true">${moments[id]}</svg>`;
// The snow drift that closes each scene.
export const drift = `<svg class="drift" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26C60 4 130 2 205 16S340 34 400 12V46H0Z" fill="currentColor" opacity=".45"/><path d="M0 40C70 20 140 16 220 26S350 44 400 28V46H0Z" fill="currentColor"/></svg>`;
