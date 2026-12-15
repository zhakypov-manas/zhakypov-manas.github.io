/*
 * Скретч-фото: разметка, размеры кисти и зерна, порог открытия и имена цветов из theme.css.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  invitation.scratchConstants = Object.freeze({
    selectors: Object.freeze({
      root: '[data-scratch]',
      cover: '[data-scratch-cover]',
      revealButton: '[data-scratch-reveal]',
      photo: 'img',
      section: '[data-section]'
    }),
    revealedClassName: 'is-revealed',
    scratchTextPath: 'medallion.scratchText',
    maximumPixelRatio: 2,
    brushWidthShare: 0.2,
    revealThreshold: 0.5,
    sampleStepPixels: 6,
    erasedAlphaLimit: 128,
    speckleCount: 2400,
    speckleMaximumSize: 1.8,
    textSizeShare: 0.23,
    textTilt: -0.09,
    textWidthShare: 0.86,
    tapStrokeLength: 0.01,
    channelsPerPixel: 4,
    alphaChannelOffset: 3,
    paintOperation: 'source-over',
    brushShape: 'round',
    requiredFeature: 'ResizeObserver',
    fontProbeSize: '1em ',
    gradientStops: Object.freeze([0, 0.3, 0.5, 0.72, 1]),
    colorProperties: Object.freeze({
      light: '--color-scratch-light',
      dark: '--color-scratch-dark',
      speckle: '--color-scratch-speckle',
      text: '--color-scratch-ink'
    }),
    fontProperty: '--font-script',
    eraseOperation: 'destination-out',
    pointerEvents: Object.freeze({
      down: 'pointerdown',
      move: 'pointermove',
      up: 'pointerup',
      cancel: 'pointercancel'
    })
  });
})();
