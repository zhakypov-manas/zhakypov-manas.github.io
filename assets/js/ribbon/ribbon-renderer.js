/*
 * WebGL-отрисовка «живой ленты» на canvas: два прохода (калька и ленты банта), у каждого тень и сам слой.
 * create() возвращает null, если WebGL недоступен или шейдеры не собрались.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  const CONTEXT_NAME = 'webgl';
  const CONTEXT_OPTIONS = Object.freeze({ alpha: true, antialias: true, premultipliedAlpha: true });
  const RIBBON_ATTRIBUTES = Object.freeze([
    { name: 'aPosition', offset: 0 },
    { name: 'aCoordinate', offset: 2 },
    { name: 'aAcross', offset: 4 },
    { name: 'aAlong', offset: 6 }
  ]);
  const VEIL_ATTRIBUTES = Object.freeze([
    { name: 'aPosition', offset: 0 },
    { name: 'aSource', offset: 2 },
    { name: 'aEdge', offset: 4 }
  ]);
  const UNIFORM_NAMES = Object.freeze([
    'uViewport', 'uOffset', 'uFolds', 'uShape', 'uTone', 'uOpacity', 'uShadowPass', 'uGather',
    'uColorBase', 'uColorShade', 'uColorLight', 'uColorShadow'
  ]);
  const COMPONENTS_PER_ATTRIBUTE = 2;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  function createProgram(gl, sources) {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, sources.vertex));
    gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, sources.fragment));
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
      return program;
    }
    invitation.render.warn(invitation.constants.warningMessages.ribbonProgramFailed(gl.getProgramInfoLog(program)));
    return null;
  }

  function createIndexBuffer(gl, indices) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    return buffer;
  }

  // settings: sources, attributes, floatsPerVertex, indices, colors.
  function createPass(gl, settings) {
    const program = createProgram(gl, settings.sources);
    if (!program) {
      return null;
    }
    const uniforms = {};
    gl.useProgram(program);
    UNIFORM_NAMES.forEach(function (name) {
      uniforms[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform3fv(uniforms.uColorBase, settings.colors.base);
    gl.uniform3fv(uniforms.uColorShade, settings.colors.shade);
    gl.uniform3fv(uniforms.uColorLight, settings.colors.light);
    gl.uniform3fv(uniforms.uColorShadow, settings.colors.shadow);
    return {
      program: program,
      uniforms: uniforms,
      attributes: settings.attributes,
      stride: settings.floatsPerVertex * Float32Array.BYTES_PER_ELEMENT,
      vertexBuffer: gl.createBuffer(),
      indexBuffer: createIndexBuffer(gl, settings.indices),
      indexCount: settings.indices.length
    };
  }

  // Атрибуты в WebGL общие для программ, поэтому перед проходом они привязываются заново.
  function usePass(gl, pass, viewport) {
    gl.useProgram(pass.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, pass.vertexBuffer);
    pass.attributes.forEach(function (attribute) {
      const location = gl.getAttribLocation(pass.program, attribute.name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, COMPONENTS_PER_ATTRIBUTE, gl.FLOAT, false, pass.stride,
        attribute.offset * Float32Array.BYTES_PER_ELEMENT);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pass.indexBuffer);
    gl.uniform2f(pass.uniforms.uViewport, viewport.width, viewport.height);
  }

  function setLayer(gl, pass, isShadow, shadowOffsetX, shadowOffsetY) {
    gl.uniform1f(pass.uniforms.uShadowPass, isShadow ? 1 : 0);
    gl.uniform2f(pass.uniforms.uOffset, isShadow ? shadowOffsetX : 0, isShadow ? shadowOffsetY : 0);
  }

  function drawMesh(gl, pass, vertices) {
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, pass.indexCount, gl.UNSIGNED_SHORT, 0);
  }

  // veil: halves — сетки половин (side: -1 или 1), gather — вершины ромба в px.
  function drawVeil(gl, pass, veil, viewport) {
    usePass(gl, pass, viewport);
    gl.uniform1f(pass.uniforms.uOpacity, 1);
    [true, false].forEach(function (isShadow) {
      veil.halves.forEach(function (half) {
        setLayer(gl, pass, isShadow, -half.side * veil.shadowOffset, veil.shadowOffset);
        gl.uniform2f(pass.uniforms.uGather, viewport.width / 2 + half.side * veil.gather, viewport.height / 2);
        drawMesh(gl, pass, half.vertices);
      });
    });
  }

  function drawBand(gl, pass, band) {
    const folds = band.material.folds;
    const shape = band.material.shape;
    gl.uniform4f(pass.uniforms.uFolds, folds.count, folds.depth, folds.phase + band.slide, folds.twist);
    gl.uniform4f(pass.uniforms.uShape, shape.notch * band.notch, shape.roll, shape.curl, shape.cross);
    gl.uniform2f(pass.uniforms.uTone, band.material.alpha, band.material.tone);
    gl.uniform1f(pass.uniforms.uOpacity, band.opacity);
    drawMesh(gl, pass, band.vertices);
  }

  // bow: bands — ленты снизу вверх; сначала тени всех лент, поверх них сами ленты.
  function drawBow(gl, pass, bow, viewport) {
    usePass(gl, pass, viewport);
    [true, false].forEach(function (isShadow) {
      setLayer(gl, pass, isShadow, bow.shadowOffsetX, bow.shadowOffsetY);
      bow.bands.forEach(function (band) {
        drawBand(gl, pass, band);
      });
    });
  }

  // Холст подгоняется под свой размер на странице с учётом плотности пикселей.
  function fitCanvas(gl, canvas, maximumPixelRatio) {
    const ratio = Math.min(window.devicePixelRatio || 1, maximumPixelRatio);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
  }

  function createPasses(gl, settings) {
    const veil = createPass(gl, {
      sources: invitation.veilShaders,
      attributes: VEIL_ATTRIBUTES,
      floatsPerVertex: invitation.veilMesh.floatsPerVertex,
      indices: invitation.veilMesh.buildIndices(),
      colors: settings.colors
    });
    const bow = createPass(gl, {
      sources: invitation.ribbonShaders,
      attributes: RIBBON_ATTRIBUTES,
      floatsPerVertex: invitation.ribbonMesh.floatsPerVertex,
      indices: settings.bandIndices,
      colors: settings.colors
    });
    return veil && bow ? { veil: veil, bow: bow } : null;
  }

  function create(canvas, settings) {
    const gl = canvas.getContext(CONTEXT_NAME, CONTEXT_OPTIONS);
    const passes = gl ? createPasses(gl, settings) : null;
    if (!passes) {
      return null;
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return Object.freeze({
      // frame: veil и bow; null вместо них оставляет холст пустым.
      draw: function (frame) {
        const viewport = { width: canvas.clientWidth, height: canvas.clientHeight };
        fitCanvas(gl, canvas, settings.maximumPixelRatio);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (frame) {
          drawVeil(gl, passes.veil, frame.veil, viewport);
          drawBow(gl, passes.bow, frame.bow, viewport);
        }
      }
    });
  }

  invitation.ribbonRenderer = Object.freeze({ create: create });
})();
