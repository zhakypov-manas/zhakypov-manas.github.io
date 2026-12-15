/*
 * Шейдеры кальки: полупрозрачный лист с глянцевыми разводами, морщинами от точки сборки,
 * присборенным и загнутым внутренним краем и мягкой тенью от него на карточке.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  const vertex = `
attribute vec2 aPosition;
attribute vec2 aSource;
attribute vec2 aEdge;
// Точность общая с фрагментным шейдером, иначе программа не собирается
uniform mediump vec2 uViewport;
uniform vec2 uOffset;
varying vec2 vPosition;
varying vec2 vSource;
varying vec2 vEdge;

void main() {
  vec2 clip = (aPosition + uOffset) / uViewport * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vPosition = aPosition;
  vSource = aSource;
  vEdge = aEdge;
}`;

  const fragment = `
precision mediump float;

const float SHEET_ALPHA = 0.1;
const float GLOSS_ALPHA = 0.26;
const float WRINKLE_ALPHA = 0.16;
const float WRINKLE_COUNT = 13.0;
const float WRINKLE_TWIST = 12.0;
const float WRINKLE_REACH = 0.42;
const float PLEAT_FREQUENCY = 75.0;
const float PLEAT_REACH = 0.13;
const float FOLDED_ALPHA = 0.16;
const float RIM_WIDTH = 0.022;
const float CURL_WIDTH = 0.075;
const float RIM_ALPHA = 0.55;
const float SHADOW_WIDTH = 0.07;
const float SHADOW_ALPHA = 0.2;
const float EDGE_SOFTNESS = 0.004;

uniform vec2 uViewport;
uniform vec2 uGather;
uniform float uOpacity;
uniform float uShadowPass;
uniform vec3 uColorBase;
uniform vec3 uColorShade;
uniform vec3 uColorLight;
uniform vec3 uColorShadow;
varying vec2 vPosition;
varying vec2 vSource;
varying vec2 vEdge;

float hash(vec2 cell) {
  return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
}

float noise(vec2 point) {
  vec2 cell = floor(point);
  vec2 part = fract(point);
  part = part * part * (3.0 - 2.0 * part);
  float top = mix(hash(cell), hash(cell + vec2(1.0, 0.0)), part.x);
  float bottom = mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), part.x);
  return mix(top, bottom, part.y);
}

void main() {
  float edge = vEdge.x;
  float rowOpen = smoothstep(0.0, 0.08, vEdge.y);
  float cover = mix(1.0, smoothstep(0.0, EDGE_SOFTNESS, edge), rowOpen);
  if (uShadowPass > 0.5) {
    float shadow = SHADOW_ALPHA * uOpacity * rowOpen * (1.0 - smoothstep(0.0, SHADOW_WIDTH, edge));
    gl_FragColor = vec4(uColorShadow * shadow, shadow);
    return;
  }
  vec2 fabric = vSource * vec2(5.0, 3.2);
  float warp = noise(fabric * 1.3);
  float gloss = smoothstep(0.52, 0.88, noise(fabric + vec2(warp * 1.6, fabric.x * 0.7)));
  vec2 ray = (vPosition - uGather) / uViewport.x;
  float angle = atan(ray.y, abs(ray.x) + 0.02);
  float twist = noise(vSource * vec2(9.0, 6.0));
  float wrinkle = sin(angle * WRINKLE_COUNT + twist * WRINKLE_TWIST) * exp(-length(ray) / WRINKLE_REACH) * (0.35 + 0.65 * warp);
  float pleat = sin(edge * PLEAT_FREQUENCY + vSource.y * 9.0 + warp * 3.0) * exp(-edge / PLEAT_REACH) * rowOpen;
  float ridge = max(wrinkle, pleat);
  float groove = max(-wrinkle, -pleat);
  float rim = rowOpen * (1.0 - smoothstep(0.0, RIM_WIDTH, edge));
  float curl = rowOpen * smoothstep(RIM_WIDTH, RIM_WIDTH * 2.0, edge) * (1.0 - smoothstep(RIM_WIDTH * 2.0, CURL_WIDTH, edge));
  vec3 color = mix(uColorBase, uColorLight, clamp(gloss + ridge * 0.9 + rim, 0.0, 1.0));
  color = mix(color, uColorShade, clamp(groove * 0.8 + curl * 0.85, 0.0, 1.0));
  float alpha = SHEET_ALPHA + gloss * GLOSS_ALPHA + abs(ridge - groove) * WRINKLE_ALPHA +
    vEdge.y * FOLDED_ALPHA + rim * RIM_ALPHA + curl * RIM_ALPHA * 0.6;
  alpha = clamp(alpha, 0.0, 0.92) * cover * uOpacity;
  gl_FragColor = vec4(color * alpha, alpha);
}`;

  invitation.veilShaders = Object.freeze({ vertex: vertex, fragment: fragment });
})();
