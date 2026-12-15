/*
 * Форма и материал «живой ленты» банта.
 * Координаты — доли ширины панели конверта от центра узла: x вправо, y вниз.
 * Лента задаётся двумя краями (edgeFirst, edgeSecond); край — цепочка кубических кривых Безье (3n + 1 точек).
 * Параметр вдоль ленты u идёт от узла наружу, поперёк v — от первого края ко второму.
 * Порядок отрисовки и изменение формы во времени — в bow-pose.js.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  // Складки: count — сколько волн поперёк, depth — глубина, phase и twist — сдвиг волн и его изменение вдоль ленты.
  // shape: notch — вырез «ласточкин хвост», roll — заворот дальнего конца, curl — выпуклость поперёк,
  // cross — складки поперёк длины. alpha — непрозрачность органзы, tone — яркость.
  function material(folds, shape, alpha, tone) {
    return Object.freeze({
      folds: Object.freeze(folds),
      shape: Object.freeze(shape),
      alpha: alpha,
      tone: tone
    });
  }

  const materials = Object.freeze({
    acrossLeft: material({ count: 3, depth: 0.46, phase: 0.6, twist: 1.6 }, { notch: 0, roll: 0, curl: 0.45, cross: 0 }, 0.46, 1),
    acrossRight: material({ count: 3, depth: 0.46, phase: 2.4, twist: -1.4 }, { notch: 0, roll: 0, curl: 0.45, cross: 0 }, 0.46, 1),
    tailLeft: material({ count: 3, depth: 0.46, phase: 0.4, twist: 2.3 }, { notch: 0.11, roll: 0, curl: 0.3, cross: 0.2 }, 0.52, 1),
    tailRight: material({ count: 3, depth: 0.46, phase: 2.9, twist: -2.6 }, { notch: 0.11, roll: 0, curl: 0.3, cross: 0.2 }, 0.52, 1),
    loopBackLeft: material({ count: 2.5, depth: 0.34, phase: 1.8, twist: 1.2 }, { notch: 0, roll: 0.9, curl: -0.5, cross: 0.1 }, 0.6, 0.76),
    loopBackRight: material({ count: 2.5, depth: 0.34, phase: 0.2, twist: -1.2 }, { notch: 0, roll: 0.9, curl: -0.5, cross: 0.1 }, 0.6, 0.76),
    loopFrontLeft: material({ count: 3.5, depth: 0.44, phase: 0.9, twist: 2.1 }, { notch: 0, roll: 1, curl: 0.45, cross: 0.2 }, 0.56, 1),
    loopFrontRight: material({ count: 3.5, depth: 0.44, phase: 2.2, twist: -2.3 }, { notch: 0, roll: 1, curl: 0.45, cross: 0.2 }, 0.56, 1),
    knot: material({ count: 4, depth: 0.72, phase: 0.8, twist: 2.2 }, { notch: 0, roll: 0, curl: 0.7, cross: 0.35 }, 0.9, 0.95),
    knotWrap: material({ count: 2, depth: 0.75, phase: 2.1, twist: 1.6 }, { notch: 0, roll: 0, curl: 0.8, cross: 0.3 }, 0.86, 1)
  });

  function band(bandMaterial, edgeFirst, edgeSecond) {
    return Object.freeze({ material: bandMaterial, edgeFirst: edgeFirst, edgeSecond: edgeSecond });
  }

  // Части целого банта: лента через всю ширину, хвосты, изнанки и лицевые стороны петель, узел и его перетяжка.
  const bands = Object.freeze({
    acrossLeft: band(materials.acrossLeft,
      [[0, -0.032], [-0.2, -0.02], [-0.42, -0.016], [-0.66, 0.012]],
      [[0, 0.03], [-0.2, 0.042], [-0.42, 0.068], [-0.66, 0.096]]),
    acrossRight: band(materials.acrossRight,
      [[0, -0.032], [0.2, -0.024], [0.42, -0.056], [0.66, -0.09]],
      [[0, 0.03], [0.22, 0.048], [0.42, 0.028], [0.66, -0.006]]),
    tailLeft: band(materials.tailLeft,
      [[-0.03, 0.012], [-0.13, 0.1], [-0.18, 0.3], [-0.36, 0.5]],
      [[0.014, 0.036], [0.0, 0.18], [-0.07, 0.38], [-0.11, 0.585]]),
    tailRight: band(materials.tailRight,
      [[0.03, 0.012], [0.13, 0.09], [0.2, 0.26], [0.36, 0.465]],
      [[-0.014, 0.036], [0.004, 0.18], [0.075, 0.37], [0.12, 0.56]]),
    loopBackLeft: band(materials.loopBackLeft,
      [[-0.01, -0.028], [-0.08, -0.058], [-0.19, -0.188], [-0.29, -0.17], [-0.338, -0.162], [-0.354, -0.122], [-0.35, -0.078]],
      [[-0.01, 0.002], [-0.09, -0.004], [-0.17, -0.056], [-0.25, -0.074], [-0.29, -0.084], [-0.325, -0.072], [-0.35, -0.042]]),
    loopBackRight: band(materials.loopBackRight,
      [[0.01, -0.028], [0.08, -0.064], [0.18, -0.2], [0.28, -0.182], [0.33, -0.174], [0.352, -0.134], [0.348, -0.088]],
      [[0.01, 0.002], [0.09, -0.008], [0.17, -0.064], [0.25, -0.084], [0.29, -0.092], [0.325, -0.078], [0.35, -0.05]]),
    loopFrontLeft: band(materials.loopFrontLeft,
      [[-0.01, -0.014], [-0.09, -0.022], [-0.18, -0.098], [-0.27, -0.108], [-0.315, -0.112], [-0.345, -0.104], [-0.351, -0.08]],
      [[-0.01, 0.028], [-0.08, 0.048], [-0.19, 0.128], [-0.29, 0.11], [-0.355, 0.096], [-0.372, 0.014], [-0.346, -0.056]]),
    loopFrontRight: band(materials.loopFrontRight,
      [[0.01, -0.014], [0.09, -0.028], [0.18, -0.106], [0.27, -0.118], [0.315, -0.122], [0.345, -0.114], [0.351, -0.092]],
      [[0.01, 0.028], [0.08, 0.044], [0.19, 0.12], [0.29, 0.1], [0.355, 0.084], [0.372, 0.004], [0.346, -0.066]]),
    knot: band(materials.knot,
      [[-0.03, -0.038], [-0.07, -0.036], [-0.062, 0.03], [-0.026, 0.044]],
      [[0.028, -0.046], [0.064, -0.028], [0.058, 0.034], [0.03, 0.038]]),
    knotWrap: band(materials.knotWrap,
      [[-0.048, -0.028], [-0.012, -0.022], [0.006, 0.016], [0.046, 0.022]],
      [[-0.058, 0.002], [-0.024, 0.006], [-0.008, 0.046], [0.032, 0.048]])
  });

  invitation.bowConstants = Object.freeze({
    bands: bands,
    segmentsAlong: 48,
    segmentsAcross: 10,
    // Смещение мягкой тени под бантом, доли ширины панели
    shadowOffsetX: 0.008,
    shadowOffsetY: 0.022,
    maximumPixelRatio: 2
  });
})();
