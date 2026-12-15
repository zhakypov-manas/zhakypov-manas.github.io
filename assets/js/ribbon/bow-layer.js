/*
 * «Живая лента»: калька и бант на canvas. Весь вид — функция render(time) от времени открытия.
 * Время берётся из CSS-анимации самого холста, поэтому пауза и «Пропустить» действуют и на него.
 * Без WebGL, при потере контекста, на слабом телефоне и при «уменьшить движение» остаются картинки банта и кальки.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;

  function readProperty(propertyName) {
    return window.getComputedStyle(document.documentElement).getPropertyValue(propertyName).trim();
  }

  // Цвет темы вида #RRGGBB переводится в доли 0..1 для шейдера.
  function readColor(propertyName) {
    const value = Number.parseInt(readProperty(propertyName).slice(1), 16);
    return [16, 8, 0].map(function (shift) {
      return ((value >> shift) & 255) / 255;
    });
  }

  // Моменты наезда живут в theme.css: по ним же растёт карточка.
  function readNumber(propertyName) {
    return Number.parseFloat(readProperty(propertyName));
  }

  function readColors() {
    const properties = constants.cssProperties;
    return {
      base: readColor(properties.ribbonColorBase),
      shade: readColor(properties.ribbonColorShade),
      light: readColor(properties.ribbonColorLight),
      shadow: readColor(properties.ribbonColorShadow)
    };
  }

  function readPhases() {
    const properties = constants.cssProperties;
    return {
      approachDelay: readNumber(properties.approachDelay),
      approachDuration: readNumber(properties.approachDuration),
      approachScale: readNumber(properties.approachScale)
    };
  }

  function readDiamond(time) {
    const size = invitation.timeline.interpolate(invitation.choreography.veilKeys, time);
    return { halfWidth: size[0], halfHeight: size[1] };
  }

  function buildVeil(diamond, size) {
    return {
      gather: diamond.halfWidth * size.width,
      shadowOffset: invitation.bowConstants.shadowOffsetY * size.width,
      halves: [-1, 1].map(function (side) {
        return { side: side, vertices: invitation.veilMesh.buildVertices(side, diamond, size) };
      })
    };
  }

  // Бант растёт вместе с карточкой; пучки лент держатся за боковые вершины ромба.
  function buildBow(layer, time, diamond, size) {
    const shape = invitation.bowConstants;
    const phases = layer.phases;
    const approach = invitation.timeline.ease(time, phases.approachDelay, phases.approachDelay + phases.approachDuration);
    const unit = size.width * invitation.timeline.mix(phases.approachScale, 1, approach);
    const placement = { centerX: size.width / 2, centerY: size.height / 2, unit: unit };
    const bands = invitation.bowPose.pose(time, diamond.halfWidth).map(function (band) {
      const vertices = invitation.ribbonMesh.buildVertices(band, shape.segmentsAlong, shape.segmentsAcross, placement);
      return Object.assign({ vertices: vertices }, band);
    });
    return { bands: bands, shadowOffsetX: shape.shadowOffsetX * unit, shadowOffsetY: shape.shadowOffsetY * unit };
  }

  function render(layer, time) {
    const size = { width: layer.canvas.clientWidth, height: layer.canvas.clientHeight };
    layer.lastTime = time;
    if (time >= invitation.choreography.end || size.width === 0) {
      layer.renderer.draw(null);
      return;
    }
    const diamond = readDiamond(time);
    layer.renderer.draw({ veil: buildVeil(diamond, size), bow: buildBow(layer, time, diamond, size) });
  }

  function readTime(layer) {
    const clock = layer.canvas.getAnimations ? layer.canvas.getAnimations()[0] : undefined;
    return clock && clock.currentTime !== null ? clock.currentTime : performance.now() - layer.startedAt;
  }

  function isFinished(layer, time) {
    const classList = layer.screenElement.classList;
    return time >= invitation.choreography.end ||
      !classList.contains(constants.classNames.envelopeLiveRibbon) ||
      classList.contains(constants.classNames.envelopeSkipped) ||
      classList.contains(constants.classNames.envelopeLeaving);
  }

  function tick(layer) {
    const time = readTime(layer);
    render(layer, time);
    if (!isFinished(layer, time)) {
      layer.frameId = window.requestAnimationFrame(function () {
        tick(layer);
      });
    }
  }

  function bindEvents(layer) {
    document.addEventListener(constants.events.envelopeOpenRequested, function () {
      layer.startedAt = performance.now();
      layer.frameId = window.requestAnimationFrame(function () {
        tick(layer);
      });
    }, { once: true });
    window.addEventListener(constants.domEvents.resize, function () {
      render(layer, layer.lastTime);
    });
    layer.canvas.addEventListener(constants.domEvents.webglContextLost, function () {
      window.cancelAnimationFrame(layer.frameId);
      layer.screenElement.classList.remove(constants.classNames.envelopeLiveRibbon);
    });
  }

  // Без подходящих условий слой не включается, и бант рисуют прежние картинки.
  function isAllowed(screenElement) {
    return !screenElement.classList.contains(constants.classNames.envelopeLite) &&
      !window.matchMedia(constants.media.reducedMotionQuery).matches;
  }

  function createRenderer(canvas) {
    const shape = invitation.bowConstants;
    return invitation.ribbonRenderer.create(canvas, {
      bandIndices: invitation.ribbonMesh.buildIndices(shape.segmentsAlong, shape.segmentsAcross),
      colors: readColors(),
      maximumPixelRatio: shape.maximumPixelRatio
    });
  }

  function init() {
    const screenElement = document.querySelector(constants.selectors.envelopeScreen);
    const canvas = document.querySelector(constants.selectors.envelopeLiveRibbon);
    if (!screenElement || !canvas || !isAllowed(screenElement)) {
      return;
    }
    const renderer = createRenderer(canvas);
    if (!renderer) {
      return;
    }
    const layer = {
      screenElement: screenElement,
      canvas: canvas,
      renderer: renderer,
      phases: readPhases(),
      startedAt: 0,
      lastTime: 0,
      frameId: 0
    };
    screenElement.classList.add(constants.classNames.envelopeLiveRibbon);
    bindEvents(layer);
    render(layer, 0);
  }

  invitation.bow = Object.freeze({ init: init });
})();
