/*
 * Обратный отсчёт до начала события: дни, часы, минуты, секунды.
 * Тик выровнен на границу секунды, в DOM пишется только то, что изменилось.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;
  const selectors = constants.selectors;
  const timing = constants.timing;
  const units = constants.countdownUnits;
  const rules = constants.pluralRules;
  const padding = constants.countdownPadding;

  function setHidden(element, isHidden) {
    invitation.render.setHidden(element, isHidden);
  }

  // Русское склонение: 1 день, 2 дня, 5 дней, 11 дней, 21 день.
  function choosePluralForm(count, forms) {
    if (!Array.isArray(forms)) {
      return forms === undefined || forms === null ? '' : String(forms);
    }
    const lastTwoDigits = count % rules.hundredBase;
    const lastDigit = count % rules.tenBase;
    if (lastTwoDigits >= rules.teenRangeStart && lastTwoDigits <= rules.teenRangeEnd) {
      return forms[rules.manyFormIndex];
    }
    if (lastDigit === rules.singularLastDigit) {
      return forms[rules.singularFormIndex];
    }
    if (lastDigit >= rules.fewRangeStart && lastDigit <= rules.fewRangeEnd) {
      return forms[rules.fewFormIndex];
    }
    return forms[rules.manyFormIndex];
  }

  function calculateRemainingParts(remainingMilliseconds) {
    return {
      days: Math.floor(remainingMilliseconds / timing.millisecondsPerDay),
      hours: Math.floor((remainingMilliseconds % timing.millisecondsPerDay) / timing.millisecondsPerHour),
      minutes: Math.floor((remainingMilliseconds % timing.millisecondsPerHour) / timing.millisecondsPerMinute),
      seconds: Math.floor((remainingMilliseconds % timing.millisecondsPerMinute) / timing.millisecondsPerSecond)
    };
  }

  function formatValue(unitName, count) {
    const text = String(count);
    if (padding.paddedUnits.indexOf(unitName) === constants.notFoundIndex) {
      return text;
    }
    return text.padStart(padding.minimumDigits, padding.character);
  }

  // Меняем существующий текстовый узел: так браузеру не приходится строить новые узлы каждую секунду.
  function writeText(element, text) {
    if (element.firstChild) {
      element.firstChild.nodeValue = text;
      return;
    }
    element.textContent = text;
  }

  function showUnit(unitView, unitName, count) {
    const text = formatValue(unitName, count);
    if (unitView.valueElement && text !== unitView.lastValueText) {
      writeText(unitView.valueElement, text);
      unitView.lastValueText = text;
    }
    const label = choosePluralForm(count, unitView.labelForms);
    if (unitView.labelElement && label !== unitView.lastLabelText) {
      writeText(unitView.labelElement, label);
      unitView.lastLabelText = label;
    }
  }

  function hideUnit(unitView) {
    [unitView.valueElement, unitView.labelElement].forEach(function (element) {
      if (element) {
        setHidden(element, true);
      }
    });
  }

  function setState(view, stateName) {
    view.rootElement.setAttribute(constants.attributes.countdownState, stateName);
    if (view.finishedElement) {
      setHidden(view.finishedElement, stateName !== constants.countdownStates.finished);
    }
  }

  // Вводная строка «До праздника осталось» после даты не нужна. Время идёт только вперёд,
  // поэтому обратно её показывать не приходится.
  function hideIntro() {
    const sectionElement = document.querySelector(selectors.sectionByName(constants.sectionNames.countdown));
    const introElement = sectionElement && sectionElement.querySelector(selectors.fieldByPath(constants.dataPaths.countdownIntro));
    if (introElement) {
      setHidden(introElement, true);
    }
  }

  function showFinished(view) {
    view.isFinished = true;
    Object.keys(units).forEach(function (unitName) {
      hideUnit(view.units[unitName]);
    });
    hideIntro();
    setState(view, constants.countdownStates.finished);
    document.removeEventListener(constants.domEvents.visibilityChange, view.handleVisibility);
  }

  function showRemaining(view, remainingMilliseconds) {
    const parts = calculateRemainingParts(remainingMilliseconds);
    Object.keys(units).forEach(function (unitName) {
      showUnit(view.units[unitName], unitName, parts[unitName]);
    });
  }

  function clearTimer(view) {
    if (view.timerId !== null) {
      window.clearTimeout(view.timerId);
      view.timerId = null;
    }
  }

  // Следующий тик — ровно на смене секунды, а не «через 1000 мс от прошлого»: так отсчёт не уплывает.
  function scheduleNextTick(view) {
    const remainingMilliseconds = view.startTimestamp - Date.now();
    const untilNextSecond = remainingMilliseconds % timing.millisecondsPerSecond || timing.millisecondsPerSecond;
    view.timerId = window.setTimeout(function () {
      view.timerId = null;
      tick(view);
    }, untilNextSecond + timing.countdownAlignmentGuardMilliseconds);
  }

  function tick(view) {
    const remainingMilliseconds = view.startTimestamp - Date.now();
    if (remainingMilliseconds <= 0) {
      showFinished(view);
      return;
    }
    showRemaining(view, remainingMilliseconds);
    scheduleNextTick(view);
  }

  function createUnitView(rootElement, unitName, data) {
    const labelPath = constants.dataPaths.countdownLabelPathByUnit[unitName];
    return {
      valueElement: rootElement.querySelector(selectors.countdownValueByUnit(unitName)),
      labelElement: rootElement.querySelector(selectors.countdownLabelByUnit(unitName)),
      labelForms: invitation.render.getValueByPath(data, labelPath),
      lastValueText: null,
      lastLabelText: null
    };
  }

  function createView(rootElement, startTimestamp, data) {
    const view = {
      rootElement: rootElement,
      finishedElement: rootElement.querySelector(selectors.countdownFinished),
      startTimestamp: startTimestamp,
      units: {},
      timerId: null,
      isFinished: false,
      handleVisibility: null
    };
    Object.keys(units).forEach(function (unitName) {
      view.units[unitName] = createUnitView(rootElement, unitName, data);
    });
    // На скрытой вкладке таймер не нужен; при возврате показываем актуальное время сразу.
    view.handleVisibility = function () {
      clearTimer(view);
      if (!document.hidden) {
        tick(view);
      }
    };
    return view;
  }

  function hideCountdownSection() {
    const sectionElement = document.querySelector(selectors.sectionByName(constants.sectionNames.countdown));
    if (sectionElement) {
      setHidden(sectionElement, true);
    }
  }

  function init(data) {
    const rootElement = document.querySelector(selectors.countdown);
    const startTimestamp = Date.parse(invitation.render.getValueByPath(data, constants.dataPaths.eventStart));
    if (!rootElement) {
      return;
    }
    if (Number.isNaN(startTimestamp)) {
      hideCountdownSection();
      return;
    }
    const view = createView(rootElement, startTimestamp, data);
    setState(view, constants.countdownStates.running);
    document.addEventListener(constants.domEvents.visibilityChange, view.handleVisibility);
    tick(view);
  }

  invitation.countdown = Object.freeze({
    init: init,
    // Открыто для проверки склонений из консоли браузера.
    choosePluralForm: choosePluralForm
  });
})();
