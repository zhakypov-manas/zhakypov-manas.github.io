/*
 * Расписание «живой ленты»: моменты в миллисекундах от касания, размеры — доли ширины (x) и высоты (y) панели.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  invitation.choreography = Object.freeze({
    // Лёгкое «дыхание» ткани, пока бант цел
    breathe: Object.freeze({ start: 4500, rampDuration: 400, period: 1100, amplitude: 0.009 }),
    // Петли протягиваются через узел, хвосты удлиняются и становятся натянутой лентой
    pull: Object.freeze({
      start: 5000,
      end: 6000,
      // [доля хода, ширина петли, высота петли]
      loopKeys: Object.freeze([[0, 1, 1], [0.3, 0.9, 0.68], [0.65, 0.56, 0.3], [1, 0.05, 0.03]]),
      loopFadeStart: 0.82,
      loopSag: 0.045,
      tailStretchShare: 0.62,
      // Хвосты начинают стягиваться в боковые пряди ещё во время удлинения — переход без рывка
      tailTightenStart: 0.18,
      tailStretchX: 1.12,
      tailStretchY: 1.5,
      // Насколько складки «проезжают» вдоль ткани, пока она идёт через узел
      slide: 4
    }),
    // Узел расходится, остаются два присборенных пучка
    knot: Object.freeze({ looseStart: 6000, looseEnd: 6550, pulledScale: 0.82, looseScale: 0.35 }),
    // Калька раскрывается ромбом: [момент, полуширина ромба, полувысота ромба]
    veilKeys: Object.freeze([
      [6650, 0, 0], [6850, 0.07, 0.18], [7000, 0.16, 0.28], [7250, 0.29, 0.38], [7500, 0.4, 0.47],
      [7750, 0.51, 0.54], [8000, 0.61, 0.61], [8300, 0.76, 0.72], [8900, 1.2, 1.15]
    ]),
    strandFade: Object.freeze({ start: 8150, end: 8700 }),
    end: 8900
  });
})();
