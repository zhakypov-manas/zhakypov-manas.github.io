/*
 * Сетка кальки: две половины, сходящиеся по средней линии. При раскрытии внутренний край каждой половины
 * встаёт по стороне ромба, а ткань сжимается к своему краю экрана.
 * На вершину: точка (px), координаты ткани (доли ширины), расстояние до внутреннего края (доли ширины), сжатие.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  const FLOATS_PER_VERTEX = 6;
  const SEGMENTS_ACROSS = 20;
  const SEGMENTS_DOWN = 96;
  const HALF = 0.5;
  // Ткань заходит за край экрана, чтобы при волне края не было щели
  const OUTER = 0.56;
  const EDGE_SHARPNESS = 1.08;
  const EDGE_WAVE = 0.05;
  const EDGE_WAVE_FREQUENCY = 17;

  // Насколько внутренний край отошёл от середины на высоте y (доли высоты), доли ширины.
  function openingAt(y, side, diamond) {
    if (diamond.halfHeight <= 0 || Math.abs(y) >= diamond.halfHeight) {
      return 0;
    }
    const share = Math.pow(1 - Math.abs(y) / diamond.halfHeight, EDGE_SHARPNESS);
    const wave = 1 + EDGE_WAVE * Math.sin(y * EDGE_WAVE_FREQUENCY + side) * (1 - share);
    return diamond.halfWidth * share * wave;
  }

  function writeRow(vertices, offset, y, side, diamond, size) {
    const opening = openingAt(y, side, diamond);
    const squeeze = Math.min(opening / HALF, 1);
    for (let i = 0; i <= SEGMENTS_ACROSS; i += 1) {
      const share = i / SEGMENTS_ACROSS;
      const source = OUTER * (1 - share);
      const distance = source * Math.max(HALF - opening, 0) / HALF;
      vertices.set([
        size.width * (HALF + side * (opening + distance)),
        size.height * (HALF + y),
        side * source,
        y * size.height / size.width,
        distance,
        squeeze
      ], offset + i * FLOATS_PER_VERTEX);
    }
  }

  // side: -1 — левая половина, 1 — правая. size — размеры холста в CSS-пикселях.
  function buildVertices(side, diamond, size) {
    const rowLength = (SEGMENTS_ACROSS + 1) * FLOATS_PER_VERTEX;
    const vertices = new Float32Array((SEGMENTS_DOWN + 1) * rowLength);
    for (let j = 0; j <= SEGMENTS_DOWN; j += 1) {
      writeRow(vertices, j * rowLength, j / SEGMENTS_DOWN - HALF, side, diamond, size);
    }
    return vertices;
  }

  function buildIndices() {
    return invitation.ribbonMesh.buildIndices(SEGMENTS_DOWN, SEGMENTS_ACROSS);
  }

  invitation.veilMesh = Object.freeze({
    floatsPerVertex: FLOATS_PER_VERTEX,
    buildVertices: buildVertices,
    buildIndices: buildIndices
  });
})();
