/*
 * Подстановка данных в разметку по data-атрибутам и проверка данных при старте.
 * Ничего не знает про оформление: работает одинаково во всех стилях.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;
  const attributes = constants.attributes;
  const attributeNames = constants.attributeNames;
  const selectors = constants.selectors;
  const dataPaths = constants.dataPaths;

  function warn(message) {
    console.warn(constants.logPrefix + message);
  }

  // У SVG-элементов нет свойства hidden, поэтому скрываем только через атрибут.
  function setHidden(element, isHidden) {
    element.toggleAttribute(attributeNames.hidden, isHidden);
  }

  function getValueByPath(source, path) {
    if (path === dataPaths.self) {
      return source;
    }
    return path.split(dataPaths.separator).reduce(function (current, key) {
      return current === undefined || current === null ? undefined : current[key];
    }, source);
  }

  function isEmptyValue(value) {
    return value === undefined || value === null || String(value).trim() === '';
  }

  function listDataProblems(data) {
    const problems = [];
    if (Number.isNaN(Date.parse(getValueByPath(data, dataPaths.eventStart)))) {
      problems.push(constants.warningMessages.invalidEventStart());
    }
    dataPaths.requiredLists.forEach(function (listPath) {
      if (!Array.isArray(getValueByPath(data, listPath))) {
        problems.push(constants.warningMessages.listExpected(listPath));
      }
    });
    return problems;
  }

  function validateData(data) {
    listDataProblems(data).forEach(warn);
  }

  function collectOwnTargets(scope, selector) {
    // Элементы внутри списков заполняются отдельно, со своими данными.
    return Array.from(scope.querySelectorAll(selector)).filter(function (element) {
      return element.closest(selectors.list) === null;
    });
  }

  function fillTextFields(scope, source) {
    collectOwnTargets(scope, selectors.field).forEach(function (element) {
      const value = getValueByPath(source, element.getAttribute(attributes.field));
      setHidden(element, isEmptyValue(value));
      element.textContent = isEmptyValue(value) ? '' : String(value);
    });
  }

  function parseAllowedUrl(rawValue) {
    if (isEmptyValue(rawValue)) {
      return '';
    }
    try {
      const parsedUrl = new URL(String(rawValue).trim(), window.location.href);
      const isAllowed = constants.links.allowedProtocols.indexOf(parsedUrl.protocol) !== constants.notFoundIndex;
      return isAllowed ? parsedUrl.href : '';
    } catch (error) {
      return '';
    }
  }

  function fillLinkFields(scope, source) {
    collectOwnTargets(scope, selectors.linkField).forEach(function (element) {
      const rawValue = getValueByPath(source, element.getAttribute(attributes.linkField));
      const safeUrl = parseAllowedUrl(rawValue);
      if (!isEmptyValue(rawValue) && safeUrl === '') {
        warn(constants.warningMessages.unsafeLink(rawValue));
      }
      // Кнопка без подписи (fillTextFields уже скрыл её) остаётся скрытой, чтобы не было пустой плашки.
      const hasHiddenLabel = element.hasAttribute(attributes.field) && element.hasAttribute(attributeNames.hidden);
      setHidden(element, safeUrl === '' || hasHiddenLabel);
      if (safeUrl !== '') {
        element.setAttribute(attributeNames.href, safeUrl);
        element.setAttribute(attributeNames.target, constants.links.target);
        element.setAttribute(attributeNames.rel, constants.links.relation);
      }
    });
  }

  function readFocusPercent(value) {
    return typeof value === 'number' ? value : constants.imageFocus.defaultPercent;
  }

  function hideImage(imageElement) {
    setHidden(imageElement, true);
    imageElement.removeAttribute(attributeNames.src);
  }

  function showImage(imageElement, imageData) {
    const horizontalPercent = readFocusPercent(imageData.focusHorizontalPercent);
    const verticalPercent = readFocusPercent(imageData.focusVerticalPercent);
    imageElement.setAttribute(attributeNames.alt, isEmptyValue(imageData.alternativeText) ? '' : imageData.alternativeText);
    const percentUnit = constants.imageFocus.percentUnit;
    imageElement.style.objectPosition = horizontalPercent + percentUnit + constants.imageFocus.axisSeparator + verticalPercent + percentUnit;
    imageElement.addEventListener(constants.domEvents.error, function () {
      warn(constants.warningMessages.imageNotLoaded(imageData.source));
      hideImage(imageElement);
    });
    imageElement.setAttribute(attributeNames.src, imageData.source);
    setHidden(imageElement, false);
  }

  function fillImageFields(scope, source) {
    collectOwnTargets(scope, selectors.imageField).forEach(function (imageElement) {
      const imageData = getValueByPath(source, imageElement.getAttribute(attributes.imageField));
      if (!imageData || isEmptyValue(imageData.source)) {
        hideImage(imageElement);
        return;
      }
      showImage(imageElement, imageData);
    });
  }

  function fillAriaLabels(scope, source) {
    collectOwnTargets(scope, selectors.ariaLabelField).forEach(function (element) {
      const value = getValueByPath(source, element.getAttribute(attributes.ariaLabelField));
      if (!isEmptyValue(value)) {
        element.setAttribute(attributeNames.ariaLabel, String(value));
      }
    });
  }

  function fillScope(scope, source) {
    fillTextFields(scope, source);
    fillLinkFields(scope, source);
    fillImageFields(scope, source);
    fillAriaLabels(scope, source);
  }

  function renderList(container, data) {
    const listPath = container.getAttribute(attributes.list);
    const template = container.querySelector(selectors.directTemplate);
    const items = getValueByPath(data, listPath);
    if (!template) {
      warn(constants.warningMessages.templateMissing(listPath));
      return;
    }
    Array.from(container.children).forEach(function (child) {
      if (child !== template) {
        child.remove();
      }
    });
    (Array.isArray(items) ? items : []).forEach(function (item) {
      const itemFragment = template.content.cloneNode(true);
      fillScope(itemFragment, item);
      container.appendChild(itemFragment);
    });
  }

  function renderLists(data) {
    document.querySelectorAll(selectors.list).forEach(function (container) {
      renderList(container, data);
    });
  }

  function applyOptionalSections(data) {
    constants.optionalSections.forEach(function (optionalSection) {
      const sectionElement = document.querySelector(selectors.sectionByName(optionalSection.sectionName));
      if (sectionElement) {
        setHidden(sectionElement, getValueByPath(data, optionalSection.enabledPath) !== true);
      }
    });
  }

  function applyPageMeta(data) {
    const pageTitle = getValueByPath(data, dataPaths.pageTitle);
    const pageDescription = getValueByPath(data, dataPaths.pageDescription);
    const pageLanguage = getValueByPath(data, dataPaths.pageLanguage);
    const descriptionElement = document.querySelector(constants.pageMeta.descriptionSelector);
    if (!isEmptyValue(pageTitle)) {
      document.title = pageTitle;
    }
    if (descriptionElement && !isEmptyValue(pageDescription)) {
      descriptionElement.setAttribute(attributeNames.content, pageDescription);
    }
    if (!isEmptyValue(pageLanguage)) {
      document.documentElement.lang = pageLanguage;
    }
  }

  function renderAll(data) {
    validateData(data);
    renderLists(data);
    fillScope(document, data);
    applyOptionalSections(data);
    applyPageMeta(data);
  }

  invitation.render = Object.freeze({
    renderAll: renderAll,
    getValueByPath: getValueByPath,
    isEmptyValue: isEmptyValue,
    setHidden: setHidden,
    warn: warn
  });
})();
