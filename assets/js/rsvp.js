/*
 * Кнопки подтверждения участия. Ссылка собирается из url + messageTemplate,
 * ничего никуда не отправляется: гость сам нажимает «отправить» в мессенджере.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;
  const selectors = constants.selectors;
  const urlParts = constants.urlParts;

  function buildMessageLink(baseUrl, messageTemplate) {
    if (invitation.render.isEmptyValue(messageTemplate)) {
      return baseUrl;
    }
    const separator = baseUrl.indexOf(urlParts.queryStart) === constants.notFoundIndex ? urlParts.queryStart : urlParts.parameterSeparator;
    return baseUrl + separator + constants.links.messageQueryParameter + urlParts.keyValueSeparator + encodeURIComponent(messageTemplate);
  }

  function readAllowedHref(buttonElement) {
    // render.js уже проверил протокол и записал href; пустой href — кнопка скрыта.
    return buttonElement.getAttribute(constants.attributeNames.href) || '';
  }

  function applyMessage(buttonElement, buttonData) {
    const baseUrl = readAllowedHref(buttonElement);
    if (baseUrl !== '' && buttonData) {
      buttonElement.setAttribute(constants.attributeNames.href, buildMessageLink(baseUrl, buttonData.messageTemplate));
    }
  }

  function init(data) {
    const container = document.querySelector(selectors.listByPath(constants.dataPaths.rsvpButtons));
    const buttonsData = invitation.render.getValueByPath(data, constants.dataPaths.rsvpButtons);
    if (!container || !Array.isArray(buttonsData)) {
      return;
    }
    const renderedButtons = Array.from(container.children).filter(function (child) {
      return !child.matches(selectors.template);
    });
    renderedButtons.forEach(function (buttonElement, index) {
      applyMessage(buttonElement, buttonsData[index]);
    });
  }

  invitation.rsvp = Object.freeze({
    init: init,
    // Открыто для проверки из консоли браузера.
    buildMessageLink: buildMessageLink
  });
})();
