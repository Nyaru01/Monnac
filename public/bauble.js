// A real sphere: the drawing is wrapped around it and turns, the light and reflections stay put.
// Without WebGL the flat drawing underneath simply stays visible.
const fragment = `
precision highp float;
uniform sampler2D skin;
uniform vec2 size;
uniform float spin, lean, night;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
// What the glass mirrors: snow below, sky above, hills in between.
vec3 around(vec3 d) {
  vec3 sky = mix(mix(vec3(.62, .77, .95), vec3(.2, .36, .66), smoothstep(0., .8, d.y)),
                 mix(vec3(.2, .28, .5), vec3(.03, .06, .17), smoothstep(0., .8, d.y)), night);
  vec3 snow = mix(vec3(.93, .95, 1.), vec3(.2, .27, .48), night);
  float hills = .05 * sin(d.x * 7.) + .03 * sin(d.x * 15. + 1.);
  return mix(snow, sky, smoothstep(-.06, .06, d.y + hills));
}
void main() {
  vec2 p = (gl_FragCoord.xy / size * 2. - 1.) * 1.02;
  float r2 = dot(p, p);
  if (r2 > 1.03) discard;
  float z = sqrt(max(0., 1. - r2));
  vec3 n = vec3(p, z);

  // Turn the skin, not the light.
  float cx = cos(lean), sx = sin(lean);
  vec3 m = vec3(n.x, cx * n.y - sx * n.z, sx * n.y + cx * n.z);
  float cy = cos(spin), sy = sin(spin);
  m = vec3(cy * m.x + sy * m.z, m.y, -sy * m.x + cy * m.z);
  vec2 uv = vec2(atan(m.x, m.z) / 6.28318 + .5, .5 - asin(clamp(m.y, -1., 1.)) / 3.14159);
  vec3 paint = texture2D(skin, uv).rgb;
  float gold = smoothstep(.3, .52, paint.g);

  vec3 light = normalize(vec3(-.5, .62, .62));
  float lit = dot(n, light);
  vec3 view = vec3(0., 0., 1.);
  vec3 mirror = reflect(-view, n);
  float edge = pow(1. - z, 2.6);

  // Deep red lacquer, darker away from the light, warm light coming back from below.
  vec3 col = paint * (.3 + .8 * smoothstep(-.55, 1., lit));
  col += paint * vec3(1., .5, .4) * .34 * pow(max(0., dot(n, normalize(vec3(.6, -.7, .35)))), 2.2);
  vec2 grain = floor(uv * vec2(260., 130.));
  float glitter = step(.975, hash(grain)) * pow(max(0., sin(hash(grain + 3.) * 40. + spin * 9. + p.x * 8.)), 8.);
  col += vec3(1., .78, .6) * glitter * .5 * (1. - gold) * max(0., lit);
  col = mix(col, paint * (.5 + .75 * max(0., lit)) + vec3(.5, .4, .2) * pow(max(0., dot(mirror, light)), 5.), gold * .85);

  vec3 seen = around(mirror);
  col = mix(col, seen, edge * .62 + .07 * (1. - gold));
  // Window-like gleam, then the bulbs of the garland.
  float spec = dot(mirror, normalize(vec3(-.74, .72, .08)));
  col += vec3(1., .97, .92) * (smoothstep(.93, .985, spec) * .62 + pow(max(0., spec), 14.) * .26);
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    vec3 bulb = normalize(vec3(-.9 + k * .36, .95 + .08 * sin(k * 2.), -.12));
    vec3 tint = mod(k, 3.) < .5 ? vec3(1., .82, .45) : mod(k, 3.) < 1.5 ? vec3(1., .55, .3) : vec3(.5, .95, .75);
    col += tint * smoothstep(.988, .998, dot(mirror, bulb)) * (.35 + .5 * night);
  }
  col *= 1. - .45 * smoothstep(.72, 1., sqrt(r2)) * smoothstep(.2, -.8, lit);
  float alpha = 1. - smoothstep(.985, 1.005, sqrt(r2));
  gl_FragColor = vec4(col * alpha, alpha);
}`;

function drawSkin(big, small) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  c.fillStyle = "#c3203a";
  c.fillRect(0, 0, 1024, 512);
  const gold = "#f3c766";
  for (const [y, side] of [[158, -1], [366, 1]]) {
    c.fillStyle = gold;
    c.fillRect(0, y - 7, 1024, 14);
    c.fillStyle = "#8d1229";
    c.fillRect(0, y - 1, 1024, 2);
    c.fillStyle = gold;
    for (let x = 0; x < 1024; x += 32) {
      c.beginPath();
      c.moveTo(x, y + side * 7);
      c.lineTo(x + 16, y + side * 33);
      c.lineTo(x + 32, y + side * 7);
      c.fill();
      c.beginPath();
      c.arc(x + 16, y + side * 44, 5, 0, 6.29);
      c.fill();
    }
    c.fillStyle = "#c3203a";
    for (let x = 0; x < 1024; x += 32) {
      c.beginPath();
      c.arc(x + 16, y + side * 15, 4.5, 0, 6.29);
      c.fill();
    }
  }
  // Snowflakes between the two faces.
  c.strokeStyle = "#ffd9c2";
  c.lineCap = "round";
  c.lineWidth = 5;
  for (const x of [256, 768])
    for (let k = 0; k < 6; k++) {
      c.save();
      c.translate(x, 262);
      c.rotate((k * Math.PI) / 3);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(58, 0);
      c.moveTo(30, 0);
      c.lineTo(46, 17);
      c.moveTo(30, 0);
      c.lineTo(46, -17);
      c.stroke();
      c.restore();
    }
  // Two faces, so that a half turn still shows the count.
  c.textAlign = "center";
  for (const x of [0, 512, 1024]) {
    c.fillStyle = "#70091f";
    c.font = '800 150px "DM Sans", sans-serif';
    c.fillText(big, x + 2, 292);
    c.font = '700 52px "DM Sans", sans-serif';
    c.fillText(small, x + 2, 342);
    c.fillStyle = "#fff0cf";
    c.font = '800 150px "DM Sans", sans-serif';
    c.fillText(big, x, 287);
    c.font = '700 52px "DM Sans", sans-serif';
    c.fillText(small, x, 339);
  }
  return canvas;
}

export async function startBauble(globe, button) {
  const canvas = document.createElement("canvas");
  canvas.className = "sphere";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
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
    console.warn("Boule en relief indisponible.", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["size", "spin", "lean", "night"].map((name) => [name, gl.getUniformLocation(program, name)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let spin = 0;
  let speed = 0;
  let last = 0;
  let frame = 0;
  let visible = true;
  let grabbed = null;

  function paint(now) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.size, canvas.width, canvas.height);
    const idle = calm.matches || grabbed ? 0 : Math.sin(now / 1500) * 0.2;
    gl.uniform1f(u.spin, spin + idle);
    gl.uniform1f(u.lean, 0.1);
    gl.uniform1f(u.night, document.body.classList.contains("dark") ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    frame = requestAnimationFrame(loop);
    const step = Math.min(now - last, 60) / 1000;
    last = now;
    if (!grabbed) {
      speed *= Math.exp(-step * 1.1);
      // Once slow enough, settle with a face towards us.
      if (Math.abs(speed) < 3.2) {
        const face = Math.round(spin / Math.PI) * Math.PI;
        speed += (face - spin) * 9 * step;
        speed *= Math.exp(-step * 2.4);
      }
      spin += speed * step;
    }
    paint(now);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (calm.matches) paint(0);
    else if (visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }
  function resize() {
    const side = Math.round(globe.clientWidth * Math.min(devicePixelRatio || 1, 2));
    canvas.width = canvas.height = Math.max(1, side);
    paint(performance.now());
  }
  function setText(big, small) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, drawSkin(big, small));
    paint(performance.now());
  }

  // Turn it with a finger; let go to let it run.
  let dragged = false;
  button.addEventListener("pointerdown", (event) => {
    grabbed = { x: event.clientX, spin, at: event.timeStamp };
    dragged = false;
    speed = 0;
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (!grabbed) return;
    const shift = event.clientX - grabbed.x;
    if (Math.abs(shift) > 5) dragged = true;
    const next = grabbed.spin - shift / (globe.clientWidth / 2);
    const gap = Math.max(8, event.timeStamp - grabbed.at) / 1000;
    speed = speed * 0.6 + ((next - spin) / gap) * 0.4;
    grabbed.at = event.timeStamp;
    spin = next;
  });
  const release = () => {
    if (grabbed) speed = Math.max(-26, Math.min(26, speed));
    grabbed = null;
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);

  globe.append(canvas);
  globe.classList.add("round");
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    globe.classList.remove("round");
    canvas.remove();
  });
  new ResizeObserver(resize).observe(globe);
  new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;
    update();
  }).observe(globe);
  document.addEventListener("visibilitychange", update);
  calm.addEventListener("change", update);
  await document.fonts.load('800 40px "DM Sans"');
  return {
    setText,
    wasDragged: () => dragged,
    push: () => (speed += (speed < 0 ? -1 : 1) * 17),
  };
}
