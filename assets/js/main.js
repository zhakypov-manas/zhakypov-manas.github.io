/*
 * Точка входа: подставляет данные и запускает модули по очереди.
 * Сбой одного модуля не должен ломать остальную страницу.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;

  function runModule(moduleName, data) {
    const moduleInstance = invitation[moduleName];
    if (!moduleInstance || typeof moduleInstance.init !== 'function') {
      console.error(constants.logPrefix + constants.warningMessages.moduleMissing(moduleName));
      return;
    }
    try {
      moduleInstance.init(data);
    } catch (error) {
      console.error(constants.logPrefix + constants.warningMessages.moduleFailed(moduleName), error);
    }
  }

  function readData() {
    if (!invitation.data) {
      console.error(constants.logPrefix + constants.warningMessages.dataMissing());
      return {};
    }
    return invitation.data;
  }

  function start() {
    const data = readData();
    invitation.render.renderAll(data);
    constants.moduleNames.forEach(function (moduleName) {
      runModule(moduleName, data);
    });
  }

  start();
})();
