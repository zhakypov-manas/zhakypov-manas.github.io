/*
 * Фоновая музыка. Включается только жестом гостя: нажатием на конверт или на кнопку.
 */
(function () {
  'use strict';

  const invitation = (window.Invitation = window.Invitation || {});
  const constants = invitation.constants;
  const selectors = constants.selectors;
  const dataPaths = constants.dataPaths;
  const attributeNames = constants.attributeNames;

  function createAudioElement(sourcePath) {
    const audioElement = document.createElement(constants.music.audioElementTag);
    audioElement.setAttribute(constants.attributes.musicAudio, '');
    audioElement.preload = constants.music.preload;
    audioElement.loop = constants.music.shouldLoop;
    audioElement.setAttribute(attributeNames.src, sourcePath);
    document.body.appendChild(audioElement);
    return audioElement;
  }

  function updateToggle(toggleElement, isPlaying, labels) {
    const label = isPlaying ? labels.pause : labels.play;
    toggleElement.classList.toggle(constants.classNames.musicPlaying, isPlaying);
    if (label) {
      toggleElement.setAttribute(attributeNames.ariaLabel, label);
    }
  }

  function tryPlay(audioElement) {
    const playResult = audioElement.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(function () {
        // Браузер отказал в автозапуске — гость включит музыку кнопкой.
      });
    }
  }

  function connectAudio(audioElement, toggleElement, labels) {
    audioElement.addEventListener(constants.domEvents.play, function () {
      updateToggle(toggleElement, true, labels);
    });
    audioElement.addEventListener(constants.domEvents.pause, function () {
      updateToggle(toggleElement, false, labels);
    });
    toggleElement.addEventListener(constants.domEvents.click, function () {
      if (audioElement.paused) {
        tryPlay(audioElement);
      } else {
        audioElement.pause();
      }
    });
    document.addEventListener(constants.events.envelopeOpenRequested, function () {
      tryPlay(audioElement);
    });
  }

  function init(data) {
    const getValue = invitation.render.getValueByPath;
    const toggleElement = document.querySelector(selectors.musicToggle);
    const sourcePath = getValue(data, dataPaths.musicSource);
    const isEnabled = getValue(data, dataPaths.musicEnabled) === true && !invitation.render.isEmptyValue(sourcePath);
    if (!toggleElement) {
      return;
    }
    invitation.render.setHidden(toggleElement, !isEnabled);
    if (!isEnabled) {
      return;
    }
    const labels = {
      play: getValue(data, dataPaths.musicPlayLabel),
      pause: getValue(data, dataPaths.musicPauseLabel)
    };
    updateToggle(toggleElement, false, labels);
    connectAudio(createAudioElement(sourcePath), toggleElement, labels);
  }

  invitation.music = Object.freeze({ init: init });
})();
