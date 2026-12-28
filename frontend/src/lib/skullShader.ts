/** The GLSL of the hooded skull (lib/skull.ts). The skull is a formula, not a model: nothing to load. */

export const FULL_VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

export const SCENE_FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uJaw, uEyes, uGlitch, uFlash;
uniform vec2 uHead; // yaw, pitch
uniform vec3 uAcc;
out vec4 o;

float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ return .55 * noise(p) + .28 * noise(p * 2.1) + .17 * noise(p * 4.3); }
float pores(vec3 p){ return .6 * noise(p * 8.3) + .4 * noise(p * 17.9); } // what only shows in a fine picture
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float ell(vec3 p, vec3 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float cap(vec3 p, vec3 a, vec3 b, float ra, float rb){
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(ra, rb, h);
}

const vec3 EYE = vec3(.285, -.01, .50);

// One row of teeth on the arch of the jaw.
float teeth(vec3 p, float len){
  float r = .285, a = atan(p.x, p.z), n = .205;
  float id = clamp(floor(a / n + .5), -5., 5.);
  a -= id * n;
  float l = length(p.xz);
  vec3 q = vec3(sin(a) * l, p.y, cos(a) * l - r);
  float w = mix(.0195, .0165, step(1.5, abs(id)));
  float h = len * (abs(id) == 2. ? 1.15 : 1.) ;
  q.x *= 1. + .55 * smoothstep(-.4, 1., q.y / len);
  q.z += q.y * q.y * 2.;
  vec3 d = abs(q) - vec3(w, abs(h), .018);
  return (length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.) - .011) * .7;
}

float bone(vec3 p){
  vec3 q = vec3(abs(p.x), p.yz);
  float d = ell(p - vec3(0, .43, -.16), vec3(.77, .76, .93));
  d = smin(d, ell(p - vec3(0, .32, .34), vec3(.60, .46, .44)), .18);       // forehead
  d = smin(d, ell(p - vec3(0, -.20, .30), vec3(.46, .40, .42)), .16);      // face
  d = smin(d, ell(p - vec3(0, -.44, .40), vec3(.325, .21, .33)), .12);     // upper jaw
  d = smin(d, cap(q, vec3(.02, .12, .79), vec3(.50, .285, .55), .075, .07), .08);  // brow
  d = smin(d, cap(q, vec3(.50, .285, .55), vec3(.60, -.08, .44), .06, .07), .08);
  d = smin(d, cap(q, vec3(.26, -.25, .64), vec3(.58, -.15, .46), .085, .085), .10); // cheekbone
  d = smin(d, cap(q, vec3(.58, -.15, .46), vec3(.73, -.06, -.02), .065, .05), .06);
  d = smin(d, cap(p, vec3(0, .12, .77), vec3(0, -.07, .85), .055, .05), .07);       // nose bone
  d = smax(d, -ell(q - vec3(.93, .10, .42), vec3(.25, .34, .34)), .14);    // temple
  d = smax(d, -ell(q - vec3(.62, -.50, .42), vec3(.24, .24, .30)), .12);   // under the cheek
  vec3 e = q - vec3(.285, .015, .74); e.xy = rot(-.30) * e.xy;             // angry eyes
  float under = dot(q.xy - vec2(.10, .055), vec2(-.42, .908));               // cut off by the brow
  d = smax(d, -smax(ell(e, vec3(.215, .185, .38)), under, .05), .05);
  vec3 n = q - vec3(.055, -.225, .80); n.xy = rot(.32) * n.xy;             // nose
  d = smax(d, -ell(n, vec3(.062, .135, .22)), .035);
  return d;
}

float jaw(vec3 p){
  vec3 q = vec3(abs(p.x), p.yz);
  float d = cap(q, vec3(.0, -1.03, .62), vec3(.17, -1.01, .55), .105, .095);  // chin
  d = smin(d, cap(q, vec3(.17, -.99, .54), vec3(.50, -.72, .06), .10, .08), .10);
  d = smin(d, cap(q, vec3(.50, -.72, .06), vec3(.60, -.16, -.02), .08, .055), .08);
  d = smin(d, ell(p - vec3(0, -.885, .37), vec3(.325, .115, .32)), .08);      // gums
  return d;
}

// The hood and shoulders. Folds run down from the crown.
float cloth(vec3 p, vec3 s){
  float fold = .022 * sin(p.y * 5. + 3. * sin(p.x * 2.2) + p.z * 3.) + .016 * sin(p.x * 9. + p.y * 4. - p.z * 7.);
  vec3 h = p - vec3(0, .20, -.26);
  h.y -= .12 * smoothstep(.55, 0., abs(p.x)) * smoothstep(.4, 1.3, p.y);   // the point on top
  float outer = ell(h, vec3(1.06, 1.36, 1.22)) + fold;
  float d = smax(outer, -(outer + .075), .05);
  vec3 c = p - vec3(0, -.14, 1.04);                                         // the opening
  c.x *= 1. + .20 * smoothstep(.1, 1.2, c.y) + .10 * smoothstep(-.3, -1.2, c.y);
  float open = ell(c, vec3(.82, 1.21, 1.18));
  d = smax(d, -open, .06);
  d = smin(d, max(abs(open) - .055, abs(outer + .03) - .075) - .035, .07); // the thick hem
  float body = ell(s - vec3(0, -2.12, -.32), vec3(1.95, 1.02, .92)) + fold * 1.6 + .02 * sin(s.x * 7. + s.y * 3.);
  body = smin(body, ell(s - vec3(0, -1.28, -.12), vec3(.86, .36, .74)) + fold, .22);
  body = smax(body, -ell(s - vec3(0, -1.0, .36), vec3(.56, .36, .70)), .10);
  return smin(d, body, .14);
}

float cords(vec3 s){
  vec3 q = vec3(abs(s.x), s.yz);
  float d = cap(q, vec3(.36, -1.16, .62), vec3(.34, -1.72, .70), .026, .026);
  return min(d, cap(q, vec3(.34, -1.72, .70), vec3(.338, -1.83, .70), .038, .036));
}

vec3 toHead(vec3 p){
  float k = smoothstep(-1.75, -.75, p.y);
  p.y += .55; p.yz = rot(-uHead.y * k) * p.yz; p.y -= .55;
  p.xz = rot(uHead.x * k) * p.xz;
  return p;
}
vec3 toJaw(vec3 h){
  h -= vec3(0, -.16 - uJaw * .075, -.02 + uJaw * .03); h.yz = rot(uJaw * .15) * h.yz; return h + vec3(0, -.16, -.02);
}

// x: distance. y: what it is (0 bone, 1 cloth, 2 teeth, 3 cord)
vec2 map(vec3 p){
  vec3 h = toHead(p);
  vec2 r = vec2(cloth(h, p) * .8, 1.);
  if (length(h - vec3(0, -.05, 0)) < 1.5) {
    vec3 j = toJaw(h);
    float b = min(bone(h), jaw(j));
    if (b < r.x) r = vec2(b, 0.);
    float t = min(teeth(h - vec3(0, -.625, .405), .078), teeth((j - vec3(0, -.772, .385)) * 1.05, -.066));
    if (t < r.x) r = vec2(t, 2.);
  }
  float c = cords(p);
  if (c < r.x) r = vec2(c, 3.);
  return r;
}
vec3 normal(vec3 p, float e){
  vec2 k = vec2(1, -1);
  return normalize(k.xyy * map(p + k.xyy * e).x + k.yyx * map(p + k.yyx * e).x + k.yxy * map(p + k.yxy * e).x + k.xxx * map(p + k.xxx * e).x);
}
float occlusion(vec3 p, vec3 n){
  float a = 0., s = 1.;
  for (int i = 1; i <= 4; i++) { float h = .055 * float(i); a += (h - map(p + n * h).x) * s; s *= .72; }
  return clamp(1. - 2.6 * a, 0., 1.);
}
float shadow(vec3 p, vec3 l){
  float r = 1., t = .05;
  for (int i = 0; i < 12; i++) { float h = map(p + l * t).x; r = min(r, 9. * h / t); t += clamp(h, .05, .22); if (r < .02) break; }
  return clamp(r, 0., 1.);
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / uRes.y;
  float band = step(.86, noise(vec3(floor(uv.y * 22.), floor(uTime * 13.), 1.))) * uGlitch;
  uv.x += band * .16 * (hash(vec3(floor(uv.y * 22.), floor(uTime * 17.), 3.)) - .5);

  vec3 ro = vec3(0, -.10, 6.2), rd = normalize(vec3(uv * .318, -1.));
  float t = 4.4, end = 8.4; vec2 m = vec2(1.);
  for (int i = 0; i < 72; i++) { m = map(ro + rd * t); if (m.x < .0016 * t || t > end) break; t += m.x * .92; }

  vec3 hot = mix(uAcc, vec3(1., .72, .50), .30);
  vec3 col = vec3(0); float alpha = 0.;
  vec3 eyeL = vec3(-EYE.x, EYE.yz), eyeR = EYE;
  if (t < end) {
    vec3 p = ro + rd * t, h = toHead(p), n = normal(p, m.y == 1. ? .008 : .0014), v = -rd;
    bool isBone = m.y < .5, isTooth = m.y > 1.5 && m.y < 2.5;
    float grain = 0.;
    if (isBone || isTooth) {
      vec3 q = h * (isTooth ? 9. : 6.5);
      grain = fbm(q);
      vec3 g = vec3(fbm(q + vec3(.12, 0, 0)), fbm(q + vec3(0, .12, 0)), fbm(q + vec3(0, 0, .12))) - grain;
      float fine = pores(q);
      vec3 f = vec3(pores(q + vec3(.03, 0, 0)), pores(q + vec3(0, .03, 0)), pores(q + vec3(0, 0, .03))) - fine;
      n = normalize(n - g * (isTooth ? .25 : 1.15) - f * (isTooth ? .10 : .85));
      grain = clamp(grain + (fine - .5) * (isTooth ? .10 : .20), 0., 1.);
    }
    float ao = occlusion(p, n);
    vec3 key = normalize(vec3(-.80, .62, .72)), low = normalize(vec3(.5, -.75, .7));
    float kd = max(dot(n, key), 0.) * shadow(p, key), ld = max(dot(n, low), 0.);
    float fres = pow(1. - max(dot(n, v), 0.), 3.);
    float spec = pow(max(dot(n, normalize(key + v)), 0.), isTooth ? 60. : 34.);
    vec3 glow = vec3(0); // the eyes light up the sockets and the hood
    for (int i = 0; i < 2; i++) {
      vec3 L = (i == 0 ? eyeL : eyeR) + vec3(0, 0, .16) - h; float d2 = dot(L, L);
      glow += uAcc * (.25 + .75 * max(dot(n, L / sqrt(d2)), 0.)) * .010 * uEyes / (d2 + .03);
    }
    if (isBone || isTooth) {
      float crack = smoothstep(.035, .0, abs(fbm(h * 3.1 + 7.) - .5)) * smoothstep(.15, .7, h.y) * .55;
      crack = max(crack, smoothstep(.016, .0, abs(fbm(h * 6.3 + 2.) - .5)) * .42 * (isTooth ? .4 : 1.));
      vec3 dark = uAcc * .13, light = uAcc * .40 + vec3(.055, .030, .026);
      vec3 base = mix(dark, light, smoothstep(.22, .72, grain));
      if (isTooth) base = (uAcc * .22 + vec3(.24, .16, .12)) * (.35 + .9 * grain);
      base *= 1. - crack;
      vec2 pit = (vec2(abs(h.x), h.y) - EYE.xy) * vec2(1., 1.25);          // black hollows, so the eyes stand out
      base *= mix(1., smoothstep(.06, .235, length(pit)), smoothstep(.80, .62, h.z) * .92);
      col = base * (kd * 2.7 + ld * .30 + .035) * mix(.12, 1., ao) * ao;
      col += mix(uAcc, vec3(1., .75, .65), .5) * spec * kd * .42;
      col += uAcc * fres * .22 * ao;
      col += base * glow * 3.;
    } else {
      float weave = .72 + .3 * noise(p * vec3(60., 60., 20.)) + .26 * noise(p * vec3(150., 110., 60.));
      vec3 base = m.y > 2.5 ? vec3(.10, .085, .085) : vec3(.026, .021, .023) * weave;
      col = base * (kd * 1.6 + .20) * (.35 + .65 * ao);
      col += uAcc * (.075 * ld * ld + .30 * pow(fres, 1.4)) * ao;
      col += (base * 1.2 + .012) * glow * ao;
    }
    alpha = 1.;
  }

  // the eyes: a white-hot core, a red halo, and a streak
  vec2 seen[2];
  for (int i = 0; i < 2; i++) {
    vec3 e = i == 0 ? eyeL : eyeR;
    e.xz = rot(-uHead.x) * e.xz; e.y += .55; e.yz = rot(uHead.y) * e.yz; e.y -= .55; // back from the head
    vec3 w = e - ro; float along = dot(w, rd); vec2 c = (w - rd * along).xy;
    float hid = t < along - .30 ? 0. : 1.;
    float slit = length(c * vec2(1., 1.25));
    float core = exp(-slit * slit * 1100.), halo = exp(-slit * 27.), wide = exp(-slit * 4.2);
    float streak = exp(-abs(c.y) * 70.) * exp(-abs(c.x) * 6.5);
    vec3 light = hot * core * 3.2 + uAcc * (halo * 1.25 + streak * .35) ;
    col += light * uEyes * hid + uAcc * wide * .075 * uEyes;
    alpha = max(alpha, clamp((halo * .8 * hid + wide * .10) * uEyes, 0., 1.));
  }
  col += uAcc * uFlash * .10 * alpha;
  col *= 1. - band * .35;

  // the body fades into the screen
  float fade = smoothstep(-1., -.52, uv.y) * smoothstep(1., .74, abs(uv.x));
  col = 1. - exp(-col * 1.55);
  o = vec4(pow(col, vec3(.88)), alpha) * fade;
}`;

export const BLUR_FS = `#version 300 es
precision mediump float;
uniform sampler2D uT; uniform vec2 uDir, uRes; uniform float uCut;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  o = vec4(0);
  for (int i = -6; i <= 6; i++) {
    float w = exp(-float(i * i) / 14.) / 6.6;
    vec4 c = texture(uT, uv + uDir * float(i));
    o += max(c - uCut, 0.) / (1. - uCut) * w;
  }
}`;

export const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uT, uGlow; uniform vec2 uRes;
out vec4 o;
float light(vec4 c){ return dot(c.rgb, vec3(.6, .3, .1)) + c.a * .25; }

// Smooths the steps along edges (after Timothy Lottes' FXAA).
vec4 smoothed(vec2 uv){
  vec2 px = 1. / vec2(textureSize(uT, 0));
  vec4 m = texture(uT, uv);
  float nw = light(texture(uT, uv + px * vec2(-.5, .5))), ne = light(texture(uT, uv + px * .5));
  float sw = light(texture(uT, uv - px * .5)), se = light(texture(uT, uv + px * vec2(.5, -.5))), c = light(m);
  float low = min(c, min(min(nw, ne), min(sw, se))), high = max(c, max(max(nw, ne), max(sw, se)));
  if (high - low < .02) return m;
  vec2 d = vec2((sw + se) - (nw + ne), (ne + se) - (nw + sw));
  d = clamp(d / (min(abs(d.x), abs(d.y)) + max((nw + ne + sw + se) * .03, .008)), -8., 8.) * px;
  vec4 a = .5 * (texture(uT, uv - d / 6.) + texture(uT, uv + d / 6.));
  vec4 b = a * .5 + .25 * (texture(uT, uv - d * .5) + texture(uT, uv + d * .5));
  float l = light(b);
  return l < low || l > high ? a : b;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 c = smoothed(uv);
  // Crisper edges and teeth: what differs from its surroundings is lifted a little.
  vec2 px = 1.2 / vec2(textureSize(uT, 0));
  vec3 near = .25 * (texture(uT, uv + vec2(px.x, 0)) + texture(uT, uv - vec2(px.x, 0)) + texture(uT, uv + vec2(0, px.y)) + texture(uT, uv - vec2(0, px.y))).rgb;
  c.rgb = clamp(c.rgb + (c.rgb - near) * .55, 0., 1.);
  vec3 g = texture(uGlow, uv).rgb;
  vec2 e = smoothstep(vec2(0), vec2(.12), uv) * smoothstep(vec2(1), vec2(.88), uv);
  vec3 glow = g * .6 * e.x * e.y;
  o = vec4(c.rgb + glow, min(1., c.a + max(glow.r, max(glow.g, glow.b)) * .6));
}`;
