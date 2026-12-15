/*
 * Поза банта в момент времени: список лент (края, материал, непрозрачность, вырез, сдвиг складок).
 * Ход: дыхание — петли уходят в узел, хвосты становятся натянутой лентой — узел расходится —
 * два присборенных пучка уезжают вместе с вершинами ромба кальки.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  const FULL_TURN = Math.PI * 2;
  const BREATHE_WAVE = 7;
  const LOOP_REACH = 0.35;
  const STRAND_END = 0.66;
  const STRAND_END_MARGIN = 0.3;
  const STRAND_PINCH = 0.012;
  const STRAND_SPREAD = 0.45;
  const STRAND_SPREAD_GAIN = 4;
  // Пряди пучков: сторона, высота и полуширина у края экрана
  const STRANDS = Object.freeze({
    acrossLeft: { side: -1, endY: -0.082, endHalfWidth: 0.052 },
    acrossRight: { side: 1, endY: -0.105, endHalfWidth: 0.052 },
    tailLeft: { side: -1, endY: 0.086, endHalfWidth: 0.055 },
    tailRight: { side: 1, endY: 0.064, endHalfWidth: 0.055 },
    middleLeft: { side: -1, endY: 0.006, endHalfWidth: 0.04 },
    middleRight: { side: 1, endY: -0.022, endHalfWidth: 0.04 }
  });

  function mapPoints(edge, transform) {
    return edge.map(function (point) {
      return transform(point[0], point[1]);
    });
  }

  function mixEdges(from, to, share) {
    const mix = invitation.timeline.mix;
    return from.map(function (point, index) {
      return [mix(point[0], to[index][0], share), mix(point[1], to[index][1], share)];
    });
  }

  // Прядь от точки сборки (gather по горизонтали от центра) к краю экрана.
  function strandEdge(strand, gather, edgeSign) {
    const mix = invitation.timeline.mix;
    const end = Math.max(STRAND_END, gather + STRAND_END_MARGIN);
    const spread = 1 + STRAND_SPREAD * Math.min(gather * STRAND_SPREAD_GAIN, 1);
    const endY = strand.endY * spread;
    const pinch = STRAND_PINCH * edgeSign;
    const half = strand.endHalfWidth * edgeSign;
    return [
      [strand.side * gather, pinch],
      [strand.side * mix(gather, end, 0.22), pinch * 1.6 + endY * 0.1],
      [strand.side * mix(gather, end, 0.6), endY * 0.62 + half * 0.8],
      [strand.side * end, endY + half]
    ];
  }

  function breathe(edge, time) {
    const settings = invitation.choreography.breathe;
    const timeline = invitation.timeline;
    const strength = settings.amplitude * timeline.ease(time, settings.start, settings.start + settings.rampDuration) *
      (1 - timeline.ease(time, invitation.choreography.pull.start, invitation.choreography.pull.end));
    const phase = (time - settings.start) / settings.period * FULL_TURN;
    return mapPoints(edge, function (x, y) {
      const reach = Math.abs(x) + Math.abs(y);
      return [x + strength * reach * Math.sin(phase + y * BREATHE_WAVE), y + strength * reach * Math.cos(phase + x * BREATHE_WAVE) * 2];
    });
  }

  function loopBand(band, state) {
    const pull = invitation.choreography.pull;
    const size = invitation.timeline.interpolate(pull.loopKeys, state.pull);
    const sag = pull.loopSag * Math.sin(Math.PI * state.pull);
    function shrink(x, y) {
      const reach = x / LOOP_REACH;
      return [x * size[0], y * size[1] + sag * reach * reach];
    }
    return {
      material: band.material,
      edgeFirst: mapPoints(breathe(band.edgeFirst, state.time), shrink),
      edgeSecond: mapPoints(breathe(band.edgeSecond, state.time), shrink),
      opacity: 1 - invitation.timeline.ease(state.pull, pull.loopFadeStart, 1),
      notch: 1,
      slide: pull.slide * state.pull
    };
  }

  // Хвосты и поперечные ленты: сначала удлиняются, затем натягиваются в пряди.
  function strandBand(band, strand, state) {
    const pull = invitation.choreography.pull;
    const timeline = invitation.timeline;
    const isTail = strand.endY > 0;
    const stretch = isTail ? timeline.ease(state.pull, 0, pull.tailStretchShare) : 0;
    const tighten = timeline.ease(state.pull, isTail ? pull.tailTightenStart : 0, 1);
    function lengthen(x, y) {
      return [x * timeline.mix(1, pull.tailStretchX, stretch), y * timeline.mix(1, pull.tailStretchY, stretch)];
    }
    function shape(edge, edgeSign) {
      const loose = mapPoints(breathe(edge, state.time), lengthen);
      return mixEdges(loose, strandEdge(strand, state.gather, edgeSign), tighten);
    }
    // У зеркальной правой стороны «верхний» край хвоста — первый, поэтому знак краёв общий.
    return {
      material: band.material,
      edgeFirst: shape(band.edgeFirst, -1),
      edgeSecond: shape(band.edgeSecond, 1),
      opacity: state.strandOpacity,
      notch: 1 - tighten,
      slide: isTail ? pull.slide * state.pull : 0
    };
  }

  // Средние пряди появляются, пока лента натягивается.
  function middleBand(material, strand, state) {
    return {
      material: material,
      edgeFirst: strandEdge(strand, state.gather, -1),
      edgeSecond: strandEdge(strand, state.gather, 1),
      opacity: invitation.timeline.ease(state.pull, 0.45, 1) * state.strandOpacity,
      notch: 0,
      slide: 0
    };
  }

  function knotBand(band, state) {
    const knot = invitation.choreography.knot;
    const timeline = invitation.timeline;
    const loose = timeline.ease(state.time, knot.looseStart, knot.looseEnd);
    const scale = timeline.mix(timeline.mix(1, knot.pulledScale, state.pull), knot.looseScale, loose);
    function shrink(x, y) {
      return [x * scale, y * scale];
    }
    return {
      material: band.material,
      edgeFirst: mapPoints(band.edgeFirst, shrink),
      edgeSecond: mapPoints(band.edgeSecond, shrink),
      opacity: 1 - loose,
      notch: 0,
      slide: 0
    };
  }

  function readState(time, gather) {
    const choreography = invitation.choreography;
    const timeline = invitation.timeline;
    return {
      time: time,
      gather: gather,
      // Ход линейный: плавность задают ключи петель и отрезки хвостов
      pull: timeline.clamp((time - choreography.pull.start) / (choreography.pull.end - choreography.pull.start)),
      strandOpacity: 1 - timeline.ease(time, choreography.strandFade.start, choreography.strandFade.end)
    };
  }

  // gather — где сейчас вершины ромба кальки (доля ширины): за ними уезжают пучки. Порядок — снизу вверх.
  function pose(time, gather) {
    const bands = invitation.bowConstants.bands;
    const state = readState(time, gather);
    const list = [
      middleBand(bands.acrossLeft.material, STRANDS.middleLeft, state),
      middleBand(bands.acrossRight.material, STRANDS.middleRight, state)
    ];
    ['acrossLeft', 'acrossRight', 'tailLeft', 'tailRight'].forEach(function (name) {
      list.push(strandBand(bands[name], STRANDS[name], state));
    });
    ['loopBackLeft', 'loopBackRight', 'loopFrontLeft', 'loopFrontRight'].forEach(function (name) {
      list.push(loopBand(bands[name], state));
    });
    list.push(knotBand(bands.knot, state), knotBand(bands.knotWrap, state));
    return list.filter(function (band) {
      return band.opacity > 0;
    });
  }

  invitation.bowPose = Object.freeze({ pose: pose });
})();
