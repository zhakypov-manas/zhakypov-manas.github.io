/*
 * Общие расчёты по времени для банта и кальки.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});

  function clamp(value) {
    return Math.min(Math.max(value, 0), 1);
  }

  // Плавный ход от start до end: та же кривая, что cubic-bezier(1/3, 0, 2/3, 1) в CSS.
  function ease(time, start, end) {
    const progress = clamp((time - start) / (end - start));
    return progress * progress * (3 - 2 * progress);
  }

  function mix(from, to, share) {
    return from + (to - from) * share;
  }

  // keys — строки [позиция, значение, значение, ...] по возрастанию позиции; между ними значения линейны.
  function interpolate(keys, position) {
    let index = 1;
    while (index < keys.length - 1 && keys[index][0] < position) {
      index += 1;
    }
    const before = keys[index - 1];
    const after = keys[index];
    const share = clamp((position - before[0]) / (after[0] - before[0]));
    return before.slice(1).map(function (value, column) {
      return mix(value, after[column + 1], share);
    });
  }

  invitation.timeline = Object.freeze({ clamp: clamp, ease: ease, mix: mix, interpolate: interpolate });
})();
