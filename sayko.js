// Ağzın arkasında dönen dalgalar. Ayrı bir tuvalde, yarı çözünürlükte çizilir ki telefonu yormasın. Renkler ve hız ayar.js "gorunus" içinde.
const Sayko = (() => {
  const c = document.createElement('canvas'), g = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-2'; document.body.append(c);
  let u = null, t = 0, cosku = 0;
  function kur() {
    const govde = (tip, s) => { const x = g.createShader(tip); g.shaderSource(x, s); g.compileShader(x); return x; }, p = g.createProgram();
    g.attachShader(p, govde(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    g.attachShader(p, govde(g.FRAGMENT_SHADER, `precision highp float;
uniform vec2 boy; uniform float t, guc, olcek; uniform vec3 arka, r0, r1, r2;
void main() {
  vec2 p = (gl_FragCoord.xy - boy * .5) / olcek; p.y /= .76;
  vec2 q = p;
  q += .16 * sin(q.yx * 3.1 + vec2(t * .6, -t * .5));
  q += .09 * sin(q.yx * 6.3 + vec2(-t * .8, t * .7));
  float r = length(q), a = atan(q.y, q.x);
  float v = r * 4.6 - t * .9 + .95 * sin(a * 5. + r * 2.6 + t * .35) + .35 * sin(a * 9. - t * .6);
  float b = mod(v, 3.), k = fract(b), n = min(k, 1. - k);
  vec3 renk = b < 1. ? r0 : b < 2. ? r1 : r2;
  renk *= .82 + .3 * smoothstep(.25, .75, k);                      // bandın içinde hafif geçiş
  renk = mix(vec3(.05, .03, .035), renk, smoothstep(.045, .075, n)); // çizimdeki gibi siyah kontur
  gl_FragColor = vec4(mix(arka, renk, guc), 1.);
}`));
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('sayko', g.getProgramInfoLog(p)); return; }
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const yer = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(yer); g.vertexAttribPointer(yer, 2, g.FLOAT, false, 0, 0);
    u = {}; for (const k of ['boy', 't', 'guc', 'olcek', 'arka', 'r0', 'r1', 'r2']) u[k] = g.getUniformLocation(p, k);
  }
  if (g) { kur(); c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); u = null; }); c.addEventListener('webglcontextrestored', kur); }
  const uc = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255);
  return {
    cos() { cosku = 1; }, // biri düşünce dalgalar kısa süre hızlanır
    ciz(dt) {
      const a = AYAR.gorunus; c.hidden = !u || !(a.saykoGuc > 0); if (c.hidden) return;
      const w = Math.ceil(innerWidth * Math.min(devicePixelRatio || 1, 2) / 2), h = Math.ceil(innerHeight * Math.min(devicePixelRatio || 1, 2) / 2);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; g.viewport(0, 0, w, h); }
      cosku = Math.max(0, cosku - dt * 0.9); t += dt * a.saykoHiz * (1 + cosku * 2.5);
      g.uniform2f(u.boy, w, h); g.uniform1f(u.t, t); g.uniform1f(u.guc, a.saykoGuc); g.uniform1f(u.olcek, Math.min(h / 610, w / 780) * 380);
      g.uniform3fv(u.arka, uc(a.arka)); a.sayko.forEach((x, i) => g.uniform3fv(u['r' + i], uc(x)));
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
  };
})();
