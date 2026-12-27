/**
 * The hero as a lit scene: the logo plate as glazed porcelain on a green cloth with the printed menu's
 * strapwork pressed into it. No 3D library: the plate is a shape of revolution, so every pixel finds its
 * own point on it. Lengths are in plate radii: x right, y towards the guest, z up. The camera is the one
 * of table.ts, so tea bowls and the plate stand on the same ground.
 */
export const STAGE_VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0., 1.); }`

export const STAGE_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;     // canvas, device pixels
uniform vec2 uCentre;   // middle of the plate, from the top left
uniform float uRadius;  // of the plate, device pixels
uniform float uTilt;    // 0 seen from above, like the logo
uniform vec4 uTurn;     // rim, wave, leaves, heart: each ring turns on its own
uniform float uLit;     // 0 the flat logo, 1 porcelain
uniform float uPart;    // 0 the cloth, 1 the plate alone on a clear ground
uniform vec2 uLean;     // the phone leaning in the hand moves the lights
uniform vec2 uBowl;     // foot of the bowl: radius, how close it is to the plate
uniform sampler2D uPaint;
uniform sampler2D uGirih;
out vec4 result;

const float EYE = 7.;

vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 screen(vec3 c) { return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// Height of the glazed surface: a flat well, a soft shoulder under the wave, a nearly level rim.
float relief(float r) {
  float h = .016 + .058 * smoothstep(.63, .9, r) + .008 * smoothstep(.9, 1., r);
  h += .0035 * exp(-pow((r - .9) / .013, 2.)) + .003 * exp(-pow((r - .655) / .014, 2.)) + .0026 * exp(-pow((r - .312) / .014, 2.));
  return h - .05 * pow(smoothstep(.962, 1.004, r), 2.);
}

// A window seen in the glaze: a rectangle of light far away, with soft edges.
float window(vec3 ray, vec3 to, vec3 across, vec2 half_, float soft) {
  float along = dot(ray, to);
  vec3 up = cross(to, across);
  vec2 q = abs(vec2(dot(ray, across), dot(ray, up)) / max(along, .001)) - half_;
  return step(0., along) * smoothstep(soft, -soft, max(q.x, q.y));
}

vec3 room(vec3 ray) {
  vec3 key = normalize(vec3(-.30 + uLean.x * .55, -.80, .50 + uLean.y * .3));
  vec3 keyAcross = normalize(cross(key, vec3(0., 0., 1.)));
  float panes = window(ray, key, keyAcross, vec2(.30, .17), .03);
  vec3 up = cross(key, keyAcross);
  float bar = abs(dot(ray, keyAcross) / max(dot(ray, key), .001));
  panes *= 1. - .8 * smoothstep(.02, .008, bar);
  vec3 side = normalize(vec3(.86 + uLean.x * .4, -.36, .34));
  float strip = window(ray, side, normalize(cross(side, vec3(0., 0., 1.))), vec2(.1, .5), .06);
  vec3 back = normalize(vec3(.1 + uLean.x * .5, .75, .5));
  float glow = pow(max(dot(ray, back), 0.), 6.);
  return vec3(1., .97, .92) * panes * 5.2 + vec3(.82, .92, 1.) * strip * 2.1 + vec3(1., .86, .66) * glow * .35 + vec3(.05, .075, .055) * (.4 + .6 * max(ray.z, 0.));
}

vec3 paintAt(vec2 q, float r) {
  float turn = r > .899 ? uTurn.x : r > .661 ? uTurn.y : r > .3115 ? uTurn.z : uTurn.w;
  vec2 uv = spin(turn) * q;
  // Mip levels come from the unturned coordinates: the jump between two rings must not blur their border.
  return textureGrad(uPaint, uv * .5 + .5, dFdx(q) * .5, dFdy(q) * .5).rgb;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 p = (pixel - uCentre) / uRadius;
  float c = cos(uTilt), s = sin(uTilt);
  vec3 eye = vec3(0., EYE * s, EYE * c);
  vec3 ray = normalize(vec3(p.x, p.y * c, -p.y * s) - eye);

  if (uPart < .5) {
    vec3 cloth = eye + ray * (-eye.z / ray.z);
    vec2 weave = cloth.xy * .82 + vec2(.5, .25);
    const float STEP = .0032;
    float h0 = texture(uGirih, weave).r;
    vec2 slope = vec2(texture(uGirih, weave + vec2(STEP, 0.)).r - h0, texture(uGirih, weave + vec2(0., STEP)).r - h0) / STEP;
    float fibre = noise(cloth.xy * 170.) - .5;
    vec3 n = normalize(vec3(-slope * .026 * smoothstep(5.2, 1.6, -cloth.y) + fibre * .1, 1.));
    vec3 lamp = normalize(vec3(-.55 + uLean.x * .5, -.62, .5 + uLean.y * .2));
    vec2 round = (cloth.xy - vec2(-.08, -.1)) / vec2(1.62, 1.75);
    float pool = exp(-dot(round, round) * .72);
    float facing = max(dot(n, lamp), 0.);
    float nap = pow(1. - max(dot(n, -ray), 0.), 3.);
    vec3 green = mix(vec3(.0012, .030, .0075), vec3(.004, .098, .026), h0 * .55 + .25);
    vec3 lit = green * (.10 + pool * (2.25 * facing + .25)) + vec3(.02, .17, .06) * nap * pool * .5;
    lit += vec3(.5, .8, .5) * pow(max(dot(reflect(ray, n), lamp), 0.), 14.) * pool * .06 * (.4 + h0);
    // The plate's shade: soft and wide, pushed towards the guest by the light behind it.
    vec2 shade = cloth.xy - vec2(.07 - uLean.x * .05, .13);
    lit *= 1. - .82 * smoothstep(1.32, .82, length(shade)) - .1 * smoothstep(1.7, .9, length(shade));
    result = vec4(screen(lit) + (hash(pixel) - .5) / 255., 1.);
    return;
  }

  // ── plate ──
  float z = .07 * uLit;
  vec2 q = vec2(0.);
  for (int i = 0; i < 5; i++) { q = (eye + ray * ((z - eye.z) / ray.z)).xy; z = relief(min(length(q), 1.)) * uLit; }
  float r = length(q);
  // The outer wall of the plate, seen below its near edge.
  vec2 low = (eye + ray * ((.020 - eye.z) / ray.z)).xy;
  float reach = length(low);
  float wall = smoothstep(1.004, .996, reach) * uLit;
  float feather = fwidth(r) * .8;
  float body = smoothstep(1. + feather, 1. - feather, r);

  vec3 flat_ = paintAt(q, r);
  vec3 albedo = linear(flat_);
  float e = .004;
  float dh = (relief(r + e) - relief(max(r - e, 0.))) / (2. * e);
  vec2 out_ = r > .0001 ? q / r : vec2(0.);
  vec2 grain = spin(uTurn.y) * q;
  vec2 waves = vec2(noise(grain * 6. + 3.) - noise(grain * 6. + vec2(3.35, 3.)), noise(grain * 6. + 9.) - noise(grain * 6. + vec2(9., 9.35))) * .055
    + vec2(noise(grain * 22.) - .5, noise(grain * 22. + 40.) - .5) * .009;
  vec3 m = normalize(vec3(-out_ * dh + waves, 1.));
  float see = max(dot(m, -ray), 0.);
  float fresnel = .045 + .955 * pow(1. - see, 5.);
  float shoulder = 1. - .2 * exp(-pow((r - .64) / .05, 2.)) - .1 * smoothstep(.5, 0., 1. - r) * 0.;
  float key = max(dot(m, normalize(vec3(-.55 + uLean.x * .5, -.50, .67))), 0.);
  vec3 light = vec3(.25, .27, .30) + vec3(.96, .90, .80) * key;
  float side_ = 1.06 - .24 * smoothstep(-.7, 1.1, dot(q, normalize(vec2(.6, .8))));
  float under = 1. - uBowl.y * (.72 * smoothstep(uBowl.x * 1.55, uBowl.x * .55, length((q - vec2(.035, .06)) * vec2(1., 1.12))));
  vec3 glazed = albedo * light * shoulder * side_ * under + room(reflect(ray, m)) * fresnel * (.35 + .65 * under);
  vec3 plate = mix(flat_, screen(glazed), uLit);

  vec3 clay = screen(linear(vec3(.86, .89, .97)) * (.05 + .55 * smoothstep(.9, -.7, low.x)) * smoothstep(1.02, .955, reach + (1. - r) * -1.6));
  float cover = max(body, wall);
  vec3 colour = mix(clay, plate, body) + (hash(pixel) - .5) / 255. * uLit;
  // Right under the edge the plate darkens the cloth: black that the page blends in.
  float touch = .55 * uLit * smoothstep(1.1, .97, reach) * (1. - cover);
  result = vec4(colour * cover, cover + touch);
}`
