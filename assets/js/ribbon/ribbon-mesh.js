/*
 * Сетка одной ленты: полоса треугольников между двумя краями.
 * На вершину: точка (px), координаты (u, v), направление поперёк и вдоль ленты.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  const FLOATS_PER_VERTEX = 8;
  const POINTS_PER_CURVE = 3;
  const DERIVATIVE_STEP = 0.01;
  const TRIANGLE_CORNERS_PER_CELL = 6;

  function cubic(start, firstControl, secondControl, end, t) {
    const rest = 1 - t;
    return rest * rest * rest * start + 3 * rest * rest * t * firstControl +
      3 * rest * t * t * secondControl + t * t * t * end;
  }

  function pointOnEdge(edge, u) {
    const curveCount = (edge.length - 1) / POINTS_PER_CURVE;
    const scaled = Math.min(Math.max(u, 0), 1) * curveCount;
    const curveIndex = Math.min(Math.floor(scaled), curveCount - 1);
    const t = scaled - curveIndex;
    const first = curveIndex * POINTS_PER_CURVE;
    return [0, 1].map(function (axis) {
      return cubic(edge[first][axis], edge[first + 1][axis], edge[first + 2][axis], edge[first + 3][axis], t);
    });
  }

  function pointOnBand(band, u, v) {
    const first = pointOnEdge(band.edgeFirst, u);
    const second = pointOnEdge(band.edgeSecond, u);
    return [first[0] + (second[0] - first[0]) * v, first[1] + (second[1] - first[1]) * v];
  }

  function writeVertex(vertices, offset, band, u, v, placement) {
    const point = pointOnBand(band, u, v);
    const first = pointOnEdge(band.edgeFirst, u);
    const second = pointOnEdge(band.edgeSecond, u);
    const ahead = pointOnBand(band, u + DERIVATIVE_STEP, v);
    const behind = pointOnBand(band, u - DERIVATIVE_STEP, v);
    vertices.set([
      placement.centerX + point[0] * placement.unit,
      placement.centerY + point[1] * placement.unit,
      u,
      v,
      second[0] - first[0],
      second[1] - first[1],
      ahead[0] - behind[0],
      ahead[1] - behind[1]
    ], offset);
  }

  // placement: центр узла и длина одной доли в CSS-пикселях.
  function buildVertices(band, segmentsAlong, segmentsAcross, placement) {
    const vertices = new Float32Array((segmentsAlong + 1) * (segmentsAcross + 1) * FLOATS_PER_VERTEX);
    let offset = 0;
    for (let i = 0; i <= segmentsAlong; i += 1) {
      for (let j = 0; j <= segmentsAcross; j += 1) {
        writeVertex(vertices, offset, band, i / segmentsAlong, j / segmentsAcross, placement);
        offset += FLOATS_PER_VERTEX;
      }
    }
    return vertices;
  }

  // Порядок обхода вершин одинаков у всех лент, поэтому индексы строятся один раз.
  function buildIndices(segmentsAlong, segmentsAcross) {
    const indices = new Uint16Array(segmentsAlong * segmentsAcross * TRIANGLE_CORNERS_PER_CELL);
    const rowLength = segmentsAcross + 1;
    let offset = 0;
    for (let i = 0; i < segmentsAlong; i += 1) {
      for (let j = 0; j < segmentsAcross; j += 1) {
        const corner = i * rowLength + j;
        indices.set([corner, corner + 1, corner + rowLength, corner + 1, corner + rowLength + 1, corner + rowLength], offset);
        offset += TRIANGLE_CORNERS_PER_CELL;
      }
    }
    return indices;
  }

  invitation.ribbonMesh = Object.freeze({
    floatsPerVertex: FLOATS_PER_VERTEX,
    buildVertices: buildVertices,
    buildIndices: buildIndices
  });
})();
