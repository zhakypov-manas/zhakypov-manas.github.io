/*
 * Все «магические» значения общего кода: имена data-атрибутов, классов, событий,
 * длительности и пороги. Файл одинаков во всех стилях.
 */
(function () {
  'use strict';

  window.Invitation = window.Invitation || {};

  const attributes = Object.freeze({
    field: 'data-field',
    linkField: 'data-link-field',
    imageField: 'data-image-field',
    ariaLabelField: 'data-aria-label-field',
    list: 'data-list',
    template: 'data-template',
    section: 'data-section',
    envelopeScreen: 'data-envelope-screen',
    envelopeOpen: 'data-envelope-open',
    envelopeSkip: 'data-envelope-skip',
    envelopeLiveRibbon: 'data-envelope-live-ribbon',
    envelopeOpeningMilliseconds: 'data-envelope-opening-milliseconds',
    envelopeLeavingMilliseconds: 'data-envelope-leaving-milliseconds',
    story: 'data-story',
    reveal: 'data-reveal',
    countdown: 'data-countdown',
    countdownValue: 'data-countdown-value',
    countdownLabel: 'data-countdown-label',
    countdownFinished: 'data-countdown-finished',
    countdownState: 'data-countdown-state',
    musicToggle: 'data-music-toggle',
    musicAudio: 'data-music-audio'
  });

  function buildAttributeSelector(attributeName, attributeValue) {
    if (attributeValue === undefined) {
      return '[' + attributeName + ']';
    }
    return '[' + attributeName + '="' + attributeValue + '"]';
  }

  const selectors = Object.freeze({
    field: buildAttributeSelector(attributes.field),
    linkField: buildAttributeSelector(attributes.linkField),
    imageField: buildAttributeSelector(attributes.imageField),
    ariaLabelField: buildAttributeSelector(attributes.ariaLabelField),
    list: buildAttributeSelector(attributes.list),
    template: buildAttributeSelector(attributes.template),
    envelopeScreen: buildAttributeSelector(attributes.envelopeScreen),
    envelopeOpen: buildAttributeSelector(attributes.envelopeOpen),
    envelopeSkip: buildAttributeSelector(attributes.envelopeSkip),
    envelopeLiveRibbon: buildAttributeSelector(attributes.envelopeLiveRibbon),
    story: buildAttributeSelector(attributes.story),
    reveal: buildAttributeSelector(attributes.reveal),
    countdown: buildAttributeSelector(attributes.countdown),
    countdownFinished: buildAttributeSelector(attributes.countdownFinished),
    musicToggle: buildAttributeSelector(attributes.musicToggle),
    directTemplate: ':scope > ' + buildAttributeSelector(attributes.template),
    fieldByPath: function (fieldPath) {
      return buildAttributeSelector(attributes.field, fieldPath);
    },
    listByPath: function (listPath) {
      return buildAttributeSelector(attributes.list, listPath);
    },
    sectionByName: function (sectionName) {
      return buildAttributeSelector(attributes.section, sectionName);
    },
    countdownValueByUnit: function (unitName) {
      return buildAttributeSelector(attributes.countdownValue, unitName);
    },
    countdownLabelByUnit: function (unitName) {
      return buildAttributeSelector(attributes.countdownLabel, unitName);
    }
  });

  const sectionNames = Object.freeze({
    cover: 'cover',
    countdown: 'countdown',
    transport: 'transport',
    stay: 'stay',
    rsvp: 'rsvp'
  });

  // Секции, которые скрываются, если в данных enabled: false.
  const optionalSections = Object.freeze([
    { sectionName: sectionNames.transport, enabledPath: 'transport.enabled' },
    { sectionName: sectionNames.stay, enabledPath: 'stay.enabled' },
    { sectionName: sectionNames.rsvp, enabledPath: 'rsvp.enabled' }
  ]);

  const dataPaths = Object.freeze({
    separator: '.',
    self: '.',
    pageTitle: 'page.title',
    pageDescription: 'page.description',
    countdownIntro: 'countdown.intro',
    pageLanguage: 'page.language',
    eventStart: 'event.startIso',
    countdownLabelPathByUnit: Object.freeze({
      days: 'countdown.daysLabel',
      hours: 'countdown.hoursLabel',
      minutes: 'countdown.minutesLabel',
      seconds: 'countdown.secondsLabel'
    }),
    musicEnabled: 'music.enabled',
    musicSource: 'music.source',
    musicPlayLabel: 'music.playButtonLabel',
    musicPauseLabel: 'music.pauseButtonLabel',
    rsvpButtons: 'rsvp.buttons',
    requiredLists: Object.freeze([
      'location.mapLinks',
      'location.paragraphs',
      'program.items',
      'dressCode.paragraphs',
      'transport.paragraphs',
      'stay.hotels',
      'gift.paragraphs',
      'rsvp.buttons'
    ])
  });

  const pageMeta = Object.freeze({
    descriptionSelector: 'meta[name="description"]'
  });

  const countdownUnits = Object.freeze({
    days: 'days',
    hours: 'hours',
    minutes: 'minutes',
    seconds: 'seconds'
  });

  // Часы, минуты и секунды показываются с ведущим нулём (05), дни — как есть.
  const countdownPadding = Object.freeze({
    paddedUnits: Object.freeze(['hours', 'minutes', 'seconds']),
    minimumDigits: 2,
    character: '0'
  });

  const countdownStates = Object.freeze({
    running: 'running',
    finished: 'finished'
  });

  const classNames = Object.freeze({
    scrollLocked: 'is-scroll-locked',
    envelopeOpened: 'is-envelope-opened',
    envelopeOpening: 'is-opening',
    envelopeLeaving: 'is-leaving',
    envelopeSkipped: 'is-skipped',
    envelopeLite: 'is-lite',
    envelopeLiveRibbon: 'has-live-ribbon',
    gutterReleased: 'is-gutter-released',
    revealed: 'is-revealed',
    musicPlaying: 'is-playing'
  });

  const events = Object.freeze({
    envelopeOpenRequested: 'invitation:envelope-open-requested'
  });

  const cssProperties = Object.freeze({
    scrollbarGutterWidth: '--scrollbar-gutter-width',
    envelopeOpeningDuration: '--envelope-opening-duration',
    envelopeLeavingDuration: '--envelope-leaving-duration',
    approachDelay: '--envelope-approach-delay',
    approachDuration: '--envelope-approach-duration',
    approachScale: '--envelope-approach-scale',
    ribbonColorBase: '--color-ribbon-base',
    ribbonColorShade: '--color-ribbon-shade',
    ribbonColorLight: '--color-ribbon-light',
    ribbonColorShadow: '--color-ribbon-shadow'
  });

  // Длительности конверта (мс) CSS читает из переменных, которые публикует envelope.js:
  // все слои анимации считаются от них, поэтому конец анимации и таймеры не расходятся.
  const timing = Object.freeze({
    countdownAlignmentGuardMilliseconds: 2,
    envelopeOpeningMilliseconds: 3400,
    envelopeLeavingMilliseconds: 1800,
    envelopeSkipLeavingMilliseconds: 450,
    envelopeSkipArmDelayMilliseconds: 1000,
    envelopeReducedOpeningMilliseconds: 0,
    envelopeReducedLeavingMilliseconds: 500,
    reducedMotionLeavingMarginMilliseconds: 300,
    millisecondsPerSecond: 1000,
    millisecondsPerMinute: 60 * 1000,
    millisecondsPerHour: 60 * 60 * 1000,
    millisecondsPerDay: 24 * 60 * 60 * 1000
  });

  // Облегчённый режим: слабые устройства получают конверт без необязательных тяжёлых слоёв.
  const lite = Object.freeze({
    maxHardwareConcurrency: 2,
    maxDeviceMemoryGigabytes: 2
  });

  const reveal = Object.freeze({
    rootMargin: '0px 0px -8% 0px',
    threshold: 0.12
  });

  const media = Object.freeze({
    reducedMotionQuery: '(prefers-reduced-motion: reduce)'
  });

  const links = Object.freeze({
    allowedProtocols: Object.freeze(['https:', 'http:']),
    target: '_blank',
    relation: 'noopener noreferrer',
    messageQueryParameter: 'text'
  });

  const music = Object.freeze({
    preload: 'none',
    shouldLoop: true,
    audioElementTag: 'audio'
  });

  const imageFocus = Object.freeze({
    defaultPercent: 50,
    percentUnit: '%',
    axisSeparator: ' '
  });

  const notFoundIndex = -1;

  const logPrefix = '[Приглашение] ';

  const attributeNames = Object.freeze({
    hidden: 'hidden',
    href: 'href',
    target: 'target',
    rel: 'rel',
    ariaLabel: 'aria-label',
    ariaHidden: 'aria-hidden',
    content: 'content',
    alt: 'alt',
    src: 'src'
  });

  const attributeValues = Object.freeze({
    ariaHiddenOn: 'true'
  });

  const domEvents = Object.freeze({
    click: 'click',
    error: 'error',
    play: 'play',
    pause: 'pause',
    visibilityChange: 'visibilitychange',
    resize: 'resize',
    webglContextLost: 'webglcontextlost'
  });

  const browserFeatures = Object.freeze({
    intersectionObserver: 'IntersectionObserver'
  });

  // Порядок важен: сначала кнопки RSVP (правят href), конверт и его бант последними.
  const moduleNames = Object.freeze(['rsvp', 'music', 'countdown', 'reveal', 'scratch', 'envelope', 'bow']);

  const pluralRules = Object.freeze({
    singularFormIndex: 0,
    fewFormIndex: 1,
    manyFormIndex: 2,
    hundredBase: 100,
    tenBase: 10,
    teenRangeStart: 11,
    teenRangeEnd: 14,
    singularLastDigit: 1,
    fewRangeStart: 2,
    fewRangeEnd: 4
  });

  const urlParts = Object.freeze({
    queryStart: '?',
    parameterSeparator: '&',
    keyValueSeparator: '='
  });

  const cssUnits = Object.freeze({
    milliseconds: 'ms'
  });

  const warningMessages = Object.freeze({
    invalidEventStart: function () {
      return 'В event.startIso не дата. Пример: 2027-01-05T14:00:00+06:00. Обратный отсчёт скрыт.';
    },
    listExpected: function (listPath) {
      return 'Поле ' + listPath + ' должно быть списком [ ... ]. Блок будет пустым.';
    },
    unsafeLink: function (rawValue) {
      return 'Ссылка пропущена: допустимы только http и https — ' + rawValue;
    },
    imageNotLoaded: function (source) {
      return 'Не удалось загрузить картинку: ' + source;
    },
    templateMissing: function (listPath) {
      return 'В списке ' + listPath + ' нет шаблона <template>.';
    },
    envelopeMarkupMissing: function () {
      return 'Не найден конверт или история — показываю историю сразу.';
    },
    moduleMissing: function (moduleName) {
      return 'Модуль не загружен: ' + moduleName;
    },
    moduleFailed: function (moduleName) {
      return 'Ошибка в модуле ' + moduleName + ':';
    },
    ribbonProgramFailed: function (details) {
      return 'Живая лента не собралась, остаются картинки банта: ' + details;
    },
    dataMissing: function () {
      return 'Не удалось прочитать данные приглашения: проверьте invitation-data.js на опечатки (запятые, кавычки, скобки).';
    }
  });

  window.Invitation.constants = Object.freeze({
    attributes: attributes,
    selectors: selectors,
    sectionNames: sectionNames,
    optionalSections: optionalSections,
    dataPaths: dataPaths,
    pageMeta: pageMeta,
    countdownUnits: countdownUnits,
    countdownPadding: countdownPadding,
    countdownStates: countdownStates,
    classNames: classNames,
    events: events,
    cssProperties: cssProperties,
    timing: timing,
    lite: lite,
    reveal: reveal,
    media: media,
    links: links,
    music: music,
    imageFocus: imageFocus,
    notFoundIndex: notFoundIndex,
    logPrefix: logPrefix,
    attributeNames: attributeNames,
    attributeValues: attributeValues,
    domEvents: domEvents,
    browserFeatures: browserFeatures,
    moduleNames: moduleNames,
    pluralRules: pluralRules,
    urlParts: urlParts,
    cssUnits: cssUnits,
    warningMessages: warningMessages
  });
})();
