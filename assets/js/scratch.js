/*
 * Скретч-фото: поверх фото невесты рисуется серебристый слой, гость стирает его пальцем или мышью.
 * Когда стёрта заметная часть (или нажата кнопка «Открыть фото»), слой исчезает целиком.
 * Без JavaScript и без canvas фото просто открыто.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;
  const settings = invitation.scratchConstants;

  function readThemeValue(propertyName) {
    return getComputedStyle(document.documentElement).getPropertyValue(propertyName).trim();
  }

  function paintMetal(view, width, height) {
    const gradient = view.context.createLinearGradient(0, 0, width, height);
    const light = readThemeValue(settings.colorProperties.light);
    const dark = readThemeValue(settings.colorProperties.dark);
    settings.gradientStops.forEach(function (stop, index) {
      gradient.addColorStop(stop, index % 2 === 0 ? dark : light);
    });
    view.context.fillStyle = gradient;
    view.context.fillRect(0, 0, width, height);
  }

  function paintSpeckles(view, width, height, pixelRatio) {
    view.context.fillStyle = readThemeValue(settings.colorProperties.speckle);
    for (let i = 0; i < settings.speckleCount; i += 1) {
      const size = Math.random() * settings.speckleMaximumSize * pixelRatio;
      view.context.fillRect(Math.random() * width, Math.random() * height, size, size);
    }
  }

  function paintLabel(view, width, height) {
    const context = view.context;
    context.save();
    context.translate(width / 2, height / 2);
    context.rotate(settings.textTilt);
    context.fillStyle = readThemeValue(settings.colorProperties.text);
    context.font = width * settings.textSizeShare + 'px ' + readThemeValue(settings.fontProperty);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(view.label, 0, 0, width * settings.textWidthShare);
    context.restore();
  }

  // Слой перерисовывается при каждой смене размера, пока гость не начал стирать.
  function paintCover(view) {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, settings.maximumPixelRatio);
    const width = Math.round(view.canvas.clientWidth * pixelRatio);
    const height = Math.round(view.canvas.clientHeight * pixelRatio);
    if (view.isTouched || width === 0 || height === 0) {
      return;
    }
    view.canvas.width = width;
    view.canvas.height = height;
    view.context.globalCompositeOperation = settings.paintOperation;
    paintMetal(view, width, height);
    paintSpeckles(view, width, height, pixelRatio);
    paintLabel(view, width, height);
  }

  function pointFromEvent(view, event) {
    const bounds = view.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * view.canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * view.canvas.height / bounds.height
    };
  }

  // Отрезок от прошлой точки к новой: при быстром движении след остаётся сплошным.
  function erase(view, point) {
    const context = view.context;
    context.globalCompositeOperation = settings.eraseOperation;
    context.lineCap = settings.brushShape;
    context.lineWidth = view.canvas.width * settings.brushWidthShare;
    context.beginPath();
    context.moveTo(view.lastPoint.x, view.lastPoint.y);
    context.lineTo(point.x + settings.tapStrokeLength, point.y);
    context.stroke();
    view.lastPoint = point;
  }

  // Доля стёртых точек внутри овала: углы холста за рамкой не видны и не считаются.
  function measureErasedShare(view) {
    const width = view.canvas.width;
    const height = view.canvas.height;
    const pixels = view.context.getImageData(0, 0, width, height).data;
    let total = 0;
    let erased = 0;
    for (let y = 0; y < height; y += settings.sampleStepPixels) {
      for (let x = 0; x < width; x += settings.sampleStepPixels) {
        if (Math.hypot(x / width * 2 - 1, y / height * 2 - 1) <= 1) {
          total += 1;
          const alphaIndex = (y * width + x) * settings.channelsPerPixel + settings.alphaChannelOffset;
          erased += pixels[alphaIndex] < settings.erasedAlphaLimit ? 1 : 0;
        }
      }
    }
    return total === 0 ? 0 : erased / total;
  }

  function reveal(view) {
    view.isTouched = true;
    view.lastPoint = null;
    view.section.classList.add(settings.revealedClassName);
    if (document.activeElement === view.button) {
      view.root.focus({ preventScroll: true });
    }
  }

  function startStroke(view, event) {
    view.isTouched = true;
    view.canvas.setPointerCapture(event.pointerId);
    view.lastPoint = pointFromEvent(view, event);
    erase(view, view.lastPoint);
  }

  function continueStroke(view, event) {
    if (view.lastPoint) {
      erase(view, pointFromEvent(view, event));
    }
  }

  function finishStroke(view) {
    if (!view.lastPoint) {
      return;
    }
    view.lastPoint = null;
    if (measureErasedShare(view) >= settings.revealThreshold) {
      reveal(view);
    }
  }

  function bindEvents(view) {
    view.canvas.addEventListener(settings.pointerEvents.down, function (event) {
      startStroke(view, event);
    });
    view.canvas.addEventListener(settings.pointerEvents.move, function (event) {
      continueStroke(view, event);
    });
    [settings.pointerEvents.up, settings.pointerEvents.cancel].forEach(function (eventName) {
      view.canvas.addEventListener(eventName, function () {
        finishStroke(view);
      });
    });
    view.button.addEventListener(constants.domEvents.click, function () {
      reveal(view);
    });
  }

  // Размер холста известен только после показа истории, а рукописный шрифт может прийти позже.
  function watchSizeAndFont(view) {
    const repaint = function () {
      paintCover(view);
    };
    new ResizeObserver(repaint).observe(view.canvas);
    if (document.fonts) {
      document.fonts.load(settings.fontProbeSize + readThemeValue(settings.fontProperty), view.label).then(repaint, repaint);
    }
  }

  function createView(root, data) {
    const section = root.closest(settings.selectors.section);
    const canvas = root.querySelector(settings.selectors.cover);
    const context = canvas && canvas.getContext('2d', { willReadFrequently: true });
    return {
      root: root,
      section: section,
      canvas: canvas,
      context: context,
      button: section.querySelector(settings.selectors.revealButton),
      label: String(invitation.render.getValueByPath(data, settings.scratchTextPath) || ''),
      lastPoint: null,
      isTouched: false
    };
  }

  function init(data) {
    const root = document.querySelector(settings.selectors.root);
    if (!root) {
      return;
    }
    if (root.querySelector(settings.selectors.photo).hidden) {
      invitation.render.setHidden(root.closest(settings.selectors.section), true);
      return;
    }
    const view = createView(root, data);
    if (!view.context || !(settings.requiredFeature in window)) {
      invitation.render.setHidden(view.button, true);
      return;
    }
    invitation.render.setHidden(view.canvas, false);
    bindEvents(view);
    watchSizeAndFont(view);
  }

  invitation.scratch = Object.freeze({ init: init });
})();
