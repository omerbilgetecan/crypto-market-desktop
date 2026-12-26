// Su dalgası: aynı dalga profilinden hem kırılma haritası (SVG feDisplacementMap) hem de
// ışık/gölge katmanı (WebGL) üretilir, böylece ikisi üst üste oturur.

// ρ = merkeze uzaklık / dalga yarıçapı. Dalganın eğimi; ön kenarda (ρ=1) ve merkezde sıfıra iner.
const CREST = 3.5; // dalga katarındaki tepe sayısı
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const slope = (rho) =>
  Math.sin((1 - rho) * CREST * 2 * Math.PI) * (1 - smooth(0.9, 1, rho)) * smooth(0.05, 0.85, rho);

// R kanalı x, G kanalı y kaymasını taşır; 128 = kayma yok.
export function displacementMap(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const c = size / 2;
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      const dx = (x + 0.5 - c) / c, dy = (y + 0.5 - c) / c;
      const rho = Math.hypot(dx, dy);
      const s = rho < 1 ? slope(rho) / (rho || 1) : 0;
      img.data[i] = 128 + 127 * dx * s;
      img.data[i + 1] = 128 + 127 * dy * s;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export const MAX_WAVES = 12;

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `
precision highp float;
uniform vec2 size;
uniform vec4 waves[${MAX_WAVES}]; // x, y, yarıçap, güç
uniform float dark;
void main() {
  vec2 pos = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 g = vec2(0.);
  for (int i = 0; i < ${MAX_WAVES}; i++) {
    vec4 w = waves[i];
    if (w.w <= 0.) continue;
    vec2 d = pos - w.xy;
    float r = length(d), rho = r / max(w.z, 1.);
    if (rho >= 1.) continue;
    float s = sin((1. - rho) * ${(CREST * 2 * Math.PI).toFixed(5)}) * (1. - smoothstep(.9, 1., rho)) * smoothstep(.05, .85, rho);
    g += d / max(r, 1.) * s * w.w;
  }
  float lit = dot(g, normalize(vec2(-.55, -.83)));
  float hi = max(lit, 0.), lo = max(-lit, 0.);
  float spec = pow(min(hi, 1.), 4.) * .8;
  float white = min(1., hi * mix(.62, .26, dark) + spec * mix(1., .55, dark));
  float shade = lo * mix(.34, .5, dark);
  vec3 deep = mix(vec3(.13, .36, .74), vec3(.01, .03, .10), dark);
  vec3 shine = mix(vec3(1.), vec3(.68, .83, 1.), dark);
  gl_FragColor = vec4(shine * white + deep * shade * (1. - white), white + shade * (1. - white));
}`;

// WebGL yoksa null döner; animasyon ışık katmanı olmadan devam eder.
export function createWater(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const uSize = gl.getUniformLocation(prog, 'size');
  const uWaves = gl.getUniformLocation(prog, 'waves');
  const uDark = gl.getUniformLocation(prog, 'dark');
  const data = new Float32Array(MAX_WAVES * 4);

  return (waves, w, h, dark) => {
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    data.fill(0);
    waves.slice(0, MAX_WAVES).forEach((v, i) => data.set(v, i * 4));
    gl.uniform1f(uDark, dark ? 1 : 0);
    gl.uniform2f(uSize, w, h);
    gl.uniform4fv(uWaves, data);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
