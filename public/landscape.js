// Brings the photo to life: drifting clouds, mist, snow, and the light of the real hour.
// Without WebGL the plain photo underneath simply stays visible.
const fragment = `
precision highp float;
uniform sampler2D photo;
uniform vec2 size, sun, tilt;
uniform float time, pixel, night, gold, radius, snowing, lit, blow, phase;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  return .5 * noise(p) + .3 * noise(p * 2.1 + 7.) + .2 * noise(p * 4.3 + 3.);
}
float flakes(vec2 p, float cell, float r, float speed, float drift) {
  p.y -= time * speed;
  p.x += sin(time * .35 + drift) * 14. + drift * 90. - blow * speed * .03;
  vec2 id = floor(p / cell);
  vec2 at = fract(p / cell) - .5;
  float h = hash(id + drift);
  if (h < .45) return 0.;
  vec2 shift = (vec2(hash(id + 3.7), hash(id + 9.1)) - .5) * .7;
  shift.x += sin(time * .8 + h * 40.) * .08;
  float d = length(at - shift) * cell;
  float own = r * (.55 + h * .6);
  return (1. - smoothstep(own * .35, own, d)) * (.4 + .6 * h);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * pixel - gl_FragCoord.y) / pixel;
  // Same framing as object-fit: cover at 62% 100%, with a little room to move.
  float tall = max(size.x / 2.222, size.y) * 1.05;
  vec2 picture = vec2(tall * 2.222, tall);
  vec2 uv = (p - vec2((size.x - picture.x) * .62, size.y - picture.y)) / picture;
  float near = smoothstep(.55, 1., uv.y);
  uv += vec2(tilt.x * (.003 + .016 * near), tilt.y * .008 * near);
  uv = clamp(uv, .002, .998);

  // Only the open sky flows: the trees at both ends stay still.
  float sky = (1. - smoothstep(.48, .61, uv.y)) * smoothstep(.17, .25, uv.x) * (1. - smoothstep(.79, .85, uv.x));
  vec2 flow = vec2(.05, .006) * sky;
  float a = fract(time * .022), b = fract(a + .5);
  vec3 col = mix(texture2D(photo, uv - flow * (a - .5)).rgb,
                 texture2D(photo, uv - flow * (b - .5)).rgb, abs(a - .5) * 2.);
  float grey = dot(col, vec3(.3, .59, .11));
  col = mix(vec3(grey), col, 1.28) * 1.14;

  float horizon = exp(-pow((uv.y - .62) * 6.5, 2.));
  float clouds = fbm(vec2(uv.x * 5. - time * .03, uv.y * 8.));
  col = mix(col, col * vec3(1.1, .97, .86), gold);
  col += vec3(.5, .2, .06) * horizon * gold * (.45 + .6 * clouds);

  vec3 dark = vec3(grey) * vec3(.34, .46, .74) + vec3(.015, .03, .085);
  col = mix(col, dark, night * .9);

  // Deepen the top of the sky so that the title reads, behind everything that shines.
  float depth = 1. - smoothstep(.2, .78, p.y / size.y);
  col = mix(col, mix(vec3(.10, .17, .36), vec3(.03, .05, .15), night), depth * .68);

  // Stars between the clouds.
  vec2 grid = floor(p / 13.);
  float pick = hash(grid + 2.);
  vec2 spot = fract(p / 13.) - .5 - (vec2(hash(grid + 5.), hash(grid + 8.)) - .5) * .7;
  float twinkle = .55 + .45 * sin(time * (1. + pick * 2.) + pick * 60.);
  float star = step(.8, pick) * (1. - smoothstep(.3, 1.15, length(spot) * 13.)) * twinkle;
  col += vec3(.85, .92, 1.) * star * night * (1. - smoothstep(.36, .54, uv.y)) * (1.2 - grey);

  // Sun by day, moon by night.
  float d = length(p - sun) / radius;
  float veil = .75 + .5 * fbm(p / 70. + vec2(time * .04, 0.));
  vec3 warm = mix(vec3(1., .93, .76), vec3(1., .74, .42), gold);
  vec3 day = col + warm * exp(-d * 1.15) * veil * .6;
  day = mix(day, warm * 1.02, (1. - smoothstep(.8, 1.15, d)) * .97);

  float full = .5 - .5 * cos(phase * 6.28318);
  vec3 dark2 = col + vec3(.62, .74, 1.) * (exp(-d * .55) * .42 + exp(-d * d * .55) * .34) * veil * (.3 + .7 * full);
  if (d < 1.06) {
    vec2 q = (p - sun) / radius;
    // Seen from France, the moon leans a little.
    q = mat2(.94, -.34, .34, .94) * q;
    float z = sqrt(max(0., 1. - dot(q, q)));
    vec3 n = vec3(q, z);
    vec3 from2 = vec3(sin(phase * 6.28318), 0., -cos(phase * 6.28318));
    // Seas, craters with a bright rim, and fine dust.
    vec2 ground = q * (1. + .35 * dot(q, q));
    // Large soft seas, mostly on the upper left, as on the real one.
    float wobble = fbm(ground * 3.2 + 5.) - .5;
    float seas = 0.;
    seas = max(seas, smoothstep(.46, .16, length(ground - vec2(-.34, -.36)) + wobble * .28));
    seas = max(seas, smoothstep(.34, .1, length(ground - vec2(.2, -.36)) + wobble * .26) * .9);
    seas = max(seas, smoothstep(.36, .1, length(ground - vec2(.36, -.06)) + wobble * .26) * .85);
    seas = max(seas, smoothstep(.5, .16, length((ground - vec2(-.56, .1)) * vec2(1., .8)) + wobble * .34) * .75);
    seas = max(seas, smoothstep(.3, .08, length(ground - vec2(-.2, .34)) + wobble * .3) * .55);
    float rough = fbm(ground * 8. + 20.);
    // One bright young crater and its rays, low down.
    vec2 tycho = ground - vec2(-.1, .66);
    float ray = pow(max(0., noise(vec2(atan(tycho.y, tycho.x) * 4.5, 2.)) - .35), 1.2) * exp(-length(tycho) * 2.3);
    float spot = smoothstep(.1, .02, length(tycho));
    float tone = .97 - seas * .27 + (rough - .5) * .13 + ray * .32 + spot * .1;
    float lit2 = smoothstep(-.1, .42, dot(n, from2) + (rough - .5) * .1);
    vec3 face = vec3(.99, .965, .9) * tone * (.8 + .2 * z) * 1.05;
    vec3 shade = mix(col, vec3(.15, .2, .34) * tone, .78);
    vec3 moon = mix(shade, face, lit2);
    dark2 = mix(dark2, moon, 1. - smoothstep(.985, 1.015, d));
  }
  // Thin clouds drift in front of it.
  float wisp = smoothstep(.56, .82, fbm(vec2(p.x / 120. - time * .035, p.y / 34.)));
  dark2 = mix(dark2, vec3(.2, .27, .46), wisp * .34 * (1. - smoothstep(.9, 2.4, d)));
  col = mix(day, dark2, night);

  // One more is lit for every few dishes found, so the valley wakes up with the list.
  float lamps = 0.;
  for (int i = 0; i < 18; i++) {
    float n = float(i);
    // Spread over the stretch that a narrow phone shows as well.
    vec2 spot2 = vec2(.355 + .43 * fract(n * .618034 + .12), .69 + .06 * hash(vec2(n, 4.)));
    float gap = length((uv - spot2) * vec2(2.222, 1.)) * tall;
    float flicker = .85 + .15 * sin(time * 2.3 + n * 4.);
    lamps += (1.3 * exp(-gap * gap / 4.) + .5 * exp(-gap / 7.)) * flicker * clamp(lit - n, 0., 1.);
  }
  col += vec3(1., .68, .28) * lamps * clamp(.12 + night + gold * .6, 0., 1.);

  // Now and then, a shooting star.
  float turn = floor(time / 11.), since = fract(time / 11.) * 11.;
  vec2 from = vec2(.15 + .6 * hash(vec2(turn, 1.)), .06 + .16 * hash(vec2(turn, 2.))) * size;
  vec2 way = normalize(vec2(1., .42));
  vec2 to = p - (from + way * since * 420.);
  float along = -dot(to, way), off = abs(dot(to, vec2(-way.y, way.x)));
  col += vec3(.9, .95, 1.) * night * step(since, .9) * (1. - since / .9) * step(0., along)
    * exp(-along / 42.) * exp(-off * off * 1.4) * (1. - smoothstep(.4, .55, uv.y));

  // Mist sliding over the fields.
  float band = smoothstep(.66, .78, uv.y) * (1. - smoothstep(.9, 1., uv.y) * .4);
  float mist = smoothstep(.4, .8, fbm(vec2(uv.x * 4.5 - time * .025, uv.y * 11. + time * .01)));
  col = mix(col, mix(vec3(.93, .95, .98), vec3(.2, .27, .45), night), band * mist * .42);

  float snow = flakes(p, 34., 1.5, 20., 1.) * .6
             + flakes(p + tilt * 6., 58., 2.4, 34., 2.) * .85
             + flakes(p + tilt * 16., 120., 5., 58., 3.) * .5;
  col = mix(col, vec3(1.), clamp(snow * snowing, 0., 1.) * .9);
  gl_FragColor = vec4(col, 1.);
}`;

let wantedLit = 0;
let litNow = 0;
let repaint = () => {};
export function setProgress(share) {
  wantedLit = share > 0 ? Math.max(1, share * 18) : 0;
  repaint();
}

// 0 is the new moon, 0.5 the full one. ?lune=0.5 previews a phase.
function moonPhase() {
  const asked = new URLSearchParams(location.search).get("lune");
  if (asked !== null && Number(asked) >= 0 && Number(asked) <= 1) return Number(asked);
  const days = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return (days / 29.530588853) % 1;
}

const bump = (x, centre, width) => Math.exp(-(((x - centre) / width) ** 2));
const ramp = (x, from, to) => Math.min(1, Math.max(0, (x - from) / (to - from)));

// ?heure=22 previews another time of day.
function lightNow() {
  const asked = new URLSearchParams(location.search).get("heure");
  const now = new Date();
  const hour = asked !== null && Number(asked) >= 0 && Number(asked) < 24
    ? Number(asked)
    : now.getHours() + now.getMinutes() / 60;
  return {
    night: Math.max(ramp(hour, 17.4, 19), 1 - ramp(hour, 6.8, 8.3)),
    gold: Math.min(1, bump(hour, 16.9, 1.1) + bump(hour, 8.4, 0.9)),
  };
}

let afterTint = () => {};
function tintPage() {
  const dark = lightNow().night > 0.5;
  document.body.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]').content = dark ? "#0f1a38" : "#3c5078";
  afterTint();
}
tintPage();
setInterval(tintPage, 60000);

export function startLandscape(hero, image, sun) {
  const canvas = document.createElement("canvas");
  canvas.className = "landscape";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return false;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }"));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Paysage animé indisponible.", gl.getProgramInfoLog(program));
    return false;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "at"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  const uniforms = Object.fromEntries(
    ["size", "sun", "tilt", "time", "pixel", "night", "gold", "radius", "snowing", "lit", "blow", "phase"].map((name) => [name, at(name)]),
  );
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let pixel = Math.min(devicePixelRatio || 1, 1.5);
  let gust = 0;
  let blow = 0;
  let before = 0;
  let slow = 0;
  let wanted = [0, 0];
  let tilt = [0, 0];
  let visible = true;
  let frame = 0;
  let last = 0;
  let sunAt = [0, 0, 60];

  function paint(now) {
    const { night, gold } = lightNow();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.size, canvas.width / pixel, canvas.height / pixel);
    gl.uniform2f(uniforms.sun, sunAt[0], sunAt[1]);
    gl.uniform1f(uniforms.radius, sunAt[2]);
    gl.uniform2f(uniforms.tilt, tilt[0], tilt[1]);
    gl.uniform1f(uniforms.time, (now / 1000) % 3000);
    gl.uniform1f(uniforms.pixel, pixel);
    gl.uniform1f(uniforms.night, night);
    gl.uniform1f(uniforms.gold, gold);
    litNow = calm.matches ? wantedLit : litNow + (wantedLit - litNow) * 0.05;
    gl.uniform1f(uniforms.lit, litNow);
    gl.uniform1f(uniforms.snowing, calm.matches ? 0 : 1);
    gl.uniform1f(uniforms.blow, blow);
    gl.uniform1f(uniforms.phase, moonPhase());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    frame = requestAnimationFrame(loop);
    // Phones that struggle get fewer pixels rather than a jerky picture.
    const gap = now - before;
    before = now;
    if (gap < 400) slow = slow * 0.97 + (gap > 45 ? 0.03 : 0);
    if (slow > 0.6 && pixel > 0.6) {
      pixel = Math.max(0.6, pixel * 0.75);
      slow = 0;
      resize();
    }
    if (now - last < 32) return;
    const step = Math.min(now - last, 100) / 1000;
    gust *= Math.exp(-step * 0.9);
    blow += gust * step * 60;
    last = now;
    tilt = tilt.map((value, i) => value + (wanted[i] - value) * 0.07);
    paint(now);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (calm.matches) paint(20000);
    else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
  }
  function resize() {
    canvas.width = Math.max(1, Math.round(hero.clientWidth * pixel));
    canvas.height = Math.max(1, Math.round(hero.clientHeight * pixel));
    const frameBox = hero.getBoundingClientRect();
    const box = sun.getBoundingClientRect();
    // By night the count sits under the moon, which moves up to make room.
    const night = document.body.classList.contains("dark");
    sunAt = [
      box.left - frameBox.left + box.width / 2,
      box.top - frameBox.top + box.height * (night ? 0.39 : 0.5),
      box.width * (night ? 0.27 : 0.31),
    ];
    // Resizing clears the canvas: never leave it black until the next frame.
    paint(calm.matches ? 20000 : performance.now());
  }

  repaint = () => {
    if (calm.matches && canvas.width > 1) paint(20000);
  };
  // A touch on the sun or the moon raises a gust of wind.
  sun.addEventListener("click", () => (gust = 4));
  image.after(canvas);
  hero.classList.add("alive");
  afterTint = resize;
  new ResizeObserver(resize).observe(hero);
  resize();
  new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;
    update();
  }).observe(hero);
  document.addEventListener("visibilitychange", update);
  calm.addEventListener("change", update);
  hero.addEventListener("pointermove", (event) => {
    wanted = [(event.clientX / innerWidth - 0.5) * 2, (event.clientY / hero.clientHeight - 0.5) * 2];
  });
  addEventListener("deviceorientation", (event) => {
    if (event.gamma === null) return;
    const limit = (value) => Math.max(-1, Math.min(1, value));
    wanted = [limit(event.gamma / 25), limit((event.beta - 45) / 35)];
  });
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    hero.classList.remove("alive");
    canvas.remove();
  });
  return true;
}
