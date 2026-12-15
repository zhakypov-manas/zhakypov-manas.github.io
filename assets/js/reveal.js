/*
 * Плавное появление блоков при прокрутке: элементам data-reveal
 * добавляется класс, когда они входят в экран.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;

  function markRevealed(element) {
    element.classList.add(constants.classNames.revealed);
  }

  function handleIntersections(entries, observer) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        markRevealed(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }

  function init() {
    const elements = Array.from(document.querySelectorAll(constants.selectors.reveal));
    if (!(constants.browserFeatures.intersectionObserver in window)) {
      elements.forEach(markRevealed);
      return;
    }
    const observer = new IntersectionObserver(handleIntersections, {
      rootMargin: constants.reveal.rootMargin,
      threshold: constants.reveal.threshold
    });
    elements.forEach(function (element) {
      observer.observe(element);
    });
  }

  invitation.reveal = Object.freeze({ init: init });
})();
