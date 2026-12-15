/*
 * Экран с конвертом: открытие по нажатию, кнопка «Пропустить», затем показ истории.
 * Сама анимация — в CSS стиля; здесь только состояния и тайминги.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;
  const selectors = constants.selectors;
  const classNames = constants.classNames;
  const timing = constants.timing;

  function setHidden(element, isHidden) {
    invitation.render.setHidden(element, isHidden);
  }

  function prefersReducedMotion() {
    return window.matchMedia(constants.media.reducedMotionQuery).matches;
  }

  function isWeakDevice() {
    const lite = constants.lite;
    const hasFewCores = navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= lite.maxHardwareConcurrency;
    const hasLittleMemory = navigator.deviceMemory !== undefined && navigator.deviceMemory <= lite.maxDeviceMemoryGigabytes;
    return hasFewCores || hasLittleMemory;
  }

  // Стиль может задать длину своей хореографии атрибутом на экране; без атрибута действует значение из constants.js.
  function readMilliseconds(screenElement, attributeName, fallbackMilliseconds) {
    const milliseconds = Number.parseInt(screenElement.getAttribute(attributeName), 10);
    return milliseconds >= 0 ? milliseconds : fallbackMilliseconds;
  }

  // hideDelay — через сколько скрыть экран. При reduce-motion затухание начинается лишь с первого кадра,
  // поэтому таймер получает запас: иначе экран пропал бы резким срезом посреди затухания.
  function readDurations(screenElement) {
    if (prefersReducedMotion()) {
      return {
        opening: timing.envelopeReducedOpeningMilliseconds,
        leaving: timing.envelopeReducedLeavingMilliseconds,
        hideDelay: timing.envelopeReducedLeavingMilliseconds + timing.reducedMotionLeavingMarginMilliseconds
      };
    }
    const leaving = readMilliseconds(screenElement, constants.attributes.envelopeLeavingMilliseconds, timing.envelopeLeavingMilliseconds);
    return {
      opening: readMilliseconds(screenElement, constants.attributes.envelopeOpeningMilliseconds, timing.envelopeOpeningMilliseconds),
      leaving: leaving,
      hideDelay: leaving
    };
  }

  // CSS берёт длительности отсюда, чтобы они не расходились с таймерами.
  function publishDurations(durations) {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty(constants.cssProperties.envelopeOpeningDuration, durations.opening + constants.cssUnits.milliseconds);
    rootStyle.setProperty(constants.cssProperties.envelopeLeavingDuration, durations.leaving + constants.cssUnits.milliseconds);
  }

  function focusCover(storyElement) {
    const coverElement = storyElement.querySelector(selectors.sectionByName(constants.sectionNames.cover));
    if (coverElement) {
      coverElement.focus({ preventScroll: true });
    }
  }

  // Пока открыт экран конверта, место под полосу прокрутки отдано его фону, чтобы справа не было светлой полосы.
  // Отступ той же ширины держит панель там же, где она у двойника в прокручиваемой странице.
  function releaseScrollbarGutter() {
    const root = document.documentElement;
    // clientWidth тут не годится: при overflow: hidden он включает зарезервированное место под полосу
    const gutterWidth = window.innerWidth - root.getBoundingClientRect().width;
    root.style.setProperty(constants.cssProperties.scrollbarGutterWidth, gutterWidth + 'px');
    root.classList.add(classNames.gutterReleased);
  }

  function restoreScrollbarGutter() {
    const root = document.documentElement;
    root.classList.remove(classNames.gutterReleased);
    root.style.removeProperty(constants.cssProperties.scrollbarGutterWidth);
  }

  // Скролл остаётся заблокированным, пока идёт вступление: разблокируется он в finishLeaving.
  function showStory(storyElement) {
    restoreScrollbarGutter();
    setHidden(storyElement, false);
    document.body.classList.add(classNames.envelopeOpened);
    window.scrollTo(0, 0);
    focusCover(storyElement);
  }

  function finishLeaving(context) {
    setHidden(context.screenElement, true);
    document.body.classList.remove(classNames.scrollLocked);
  }

  function startLeaving(context, hideDelay) {
    if (context.isLeaving) {
      return;
    }
    context.isLeaving = true;
    context.screenElement.classList.add(classNames.envelopeLeaving);
    context.screenElement.setAttribute(constants.attributeNames.ariaHidden, constants.attributeValues.ariaHiddenOn);
    if (context.skipButton) {
      setHidden(context.skipButton, true);
    }
    showStory(context.storyElement);
    context.hideTimerId = window.setTimeout(function () {
      finishLeaving(context);
    }, hideDelay);
  }

  // Кнопка «Пропустить» нужна только при настоящей анимации и только если у неё есть подпись.
  function showSkipButton(context, durations) {
    const skipButton = context.skipButton;
    const hasLabel = skipButton !== null && skipButton.textContent.trim() !== '';
    if (!hasLabel || durations.opening === 0) {
      context.skipButton = null;
      return;
    }
    context.skipShownAt = performance.now();
    setHidden(skipButton, false);
    skipButton.focus({ preventScroll: true });
  }

  // Короткие длительности публикуем до смены классов: слои сразу встают в конечное состояние раскрытия.
  function skipOpening(context) {
    const isTooEarly = performance.now() - context.skipShownAt < timing.envelopeSkipArmDelayMilliseconds;
    if (isTooEarly || context.isLeaving) {
      return;
    }
    window.clearTimeout(context.openingTimerId);
    publishDurations({ opening: 0, leaving: timing.envelopeSkipLeavingMilliseconds });
    context.screenElement.classList.add(classNames.envelopeSkipped);
    startLeaving(context, timing.envelopeSkipLeavingMilliseconds);
  }

  function openEnvelope(context) {
    const durations = readDurations(context.screenElement);
    context.openButton.disabled = true;
    context.screenElement.classList.add(classNames.envelopeOpening);
    // Событие уходит сразу, пока жив жест пользователя: браузеры разрешают звук только так.
    document.dispatchEvent(new CustomEvent(constants.events.envelopeOpenRequested));
    showSkipButton(context, durations);
    context.openingTimerId = window.setTimeout(function () {
      startLeaving(context, durations.hideDelay);
    }, durations.opening);
  }

  function createContext(screenElement, storyElement, openButton) {
    return {
      screenElement: screenElement,
      storyElement: storyElement,
      openButton: openButton,
      skipButton: screenElement.querySelector(selectors.envelopeSkip),
      skipShownAt: 0,
      openingTimerId: null,
      hideTimerId: null,
      isLeaving: false
    };
  }

  function bindEvents(context) {
    context.openButton.addEventListener(constants.domEvents.click, function () {
      openEnvelope(context);
    }, { once: true });
    if (context.skipButton) {
      context.skipButton.addEventListener(constants.domEvents.click, function () {
        skipOpening(context);
      });
    }
  }

  function init() {
    const screenElement = document.querySelector(selectors.envelopeScreen);
    const storyElement = document.querySelector(selectors.story);
    const openButton = document.querySelector(selectors.envelopeOpen);
    if (!screenElement || !storyElement || !openButton) {
      invitation.render.warn(constants.warningMessages.envelopeMarkupMissing());
      if (storyElement) {
        setHidden(storyElement, false);
      }
      return;
    }
    publishDurations(readDurations(screenElement));
    screenElement.classList.toggle(classNames.envelopeLite, isWeakDevice());
    releaseScrollbarGutter();
    document.body.classList.add(classNames.scrollLocked);
    bindEvents(createContext(screenElement, storyElement, openButton));
  }

  invitation.envelope = Object.freeze({ init: init });
})();
