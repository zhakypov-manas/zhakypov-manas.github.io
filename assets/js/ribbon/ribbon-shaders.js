/*
 * Шейдеры атласной органзы: складки поперёк ленты, блики, полупрозрачность, кромка и мягкая тень.
 * Картинок нет: всё считается по координатам (u, v), поэтому страница работает и с диска.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  const vertex = `
attribute vec2 aPosition;
attribute vec2 aCoordinate;
attribute vec2 aAcross;
attribute vec2 aAlong;
uniform vec2 uViewport;
uniform vec2 uOffset;
varying vec2 vCoordinate;
varying vec2 vAcross;
varying vec2 vAlong;

void main() {
  vec2 clip = (aPosition + uOffset) / uViewport * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vCoordinate = aCoordinate;
  vAcross = aAcross;
  vAlong = aAlong;
}`;

  const fragment = `
precision mediump float;

const float PI = 3.14159265;
const vec3 LIGHT = vec3(-0.50, -0.66, 0.56);
const float SHININESS = 22.0;
const float SECOND_WAVE_RATIO = 2.3;
const float SECOND_WAVE_DEPTH = 0.55;
const float CREASE_RATIO = 5.6;
const float CREASE_DEPTH = 0.5;
const float CREASE_LENGTH = 0.55;
const float GATHER_LENGTH = 0.4;
const float GATHER_DEPTH = 0.9;
const float ROLL_START = 0.68;
const float HEM_WIDTH = 0.075;
const float HEM_LIGHT = 0.42;
const float HEM_ALPHA = 0.2;
const float SHINE_ALPHA = 0.28;
const float TILT_ALPHA = 0.3;
const float WEAVE_DEPTH = 0.035;
const float SHADOW_ALPHA = 0.16;
const float SHADOW_SOFTNESS = 0.38;

uniform vec4 uFolds;  // count, depth, phase, twist
uniform vec4 uShape;  // notch, roll, curl, cross
uniform vec2 uTone;   // alpha, tone
uniform float uOpacity;
uniform float uShadowPass;
uniform vec3 uColorBase;
uniform vec3 uColorShade;
uniform vec3 uColorLight;
uniform vec3 uColorShadow;
varying vec2 vCoordinate;
varying vec2 vAcross;
varying vec2 vAlong;

float foldSlope(float u, float v) {
  float wave = v * PI * uFolds.x;
  float phase = uFolds.z + u * uFolds.w;
  float depth = uFolds.y * (1.0 + GATHER_DEPTH * (1.0 - smoothstep(0.0, GATHER_LENGTH, u)));
  float folds = cos(wave + phase) + SECOND_WAVE_DEPTH * cos(SECOND_WAVE_RATIO * wave - 1.7 * phase);
  float creases = CREASE_DEPTH * (1.0 - smoothstep(0.0, CREASE_LENGTH, u)) * cos(CREASE_RATIO * wave + 3.0 * phase);
  return depth * (folds + creases) + uShape.z * (v * 2.0 - 1.0);
}

void main() {
  float u = vCoordinate.x;
  float v = vCoordinate.y;
  if (u > 1.0 - uShape.x * (1.0 - abs(v * 2.0 - 1.0))) {
    discard;
  }
  float side = min(v, 1.0 - v);
  if (uShadowPass > 0.5) {
    float shadow = SHADOW_ALPHA * uOpacity * smoothstep(0.0, SHADOW_SOFTNESS, side);
    gl_FragColor = vec4(uColorShadow * shadow, shadow);
    return;
  }
  float lengthSlope = uShape.w * cos(u * PI * 5.0 + v * 2.0) + uShape.y * smoothstep(ROLL_START, 1.0, u);
  vec2 tilt = normalize(vAlong) * lengthSlope - normalize(vAcross) * foldSlope(u, v);
  vec3 normal = normalize(vec3(tilt, 1.0));
  vec3 light = normalize(LIGHT);
  float diffuse = smoothstep(-0.1, 0.95, dot(normal, light));
  float shine = pow(max(dot(normal, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), SHININESS);
  float hem = 1.0 - smoothstep(HEM_WIDTH * 0.4, HEM_WIDTH, side);
  float weave = WEAVE_DEPTH * sin(v * 91.0 + u * 7.0) * sin(v * 47.0 - u * 3.0);
  vec3 color = mix(uColorShade, uColorBase, diffuse) * uTone.y + weave;
  color = mix(color, uColorLight, clamp(shine * 0.9 + hem * HEM_LIGHT, 0.0, 1.0));
  float alpha = uTone.x + shine * SHINE_ALPHA + hem * HEM_ALPHA + (1.0 - normal.z) * TILT_ALPHA;
  alpha = clamp(alpha, 0.0, 0.97) * uOpacity;
  gl_FragColor = vec4(color * alpha, alpha);
}`;

  invitation.ribbonShaders = Object.freeze({ vertex: vertex, fragment: fragment });
})();
