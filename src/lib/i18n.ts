export type Locale = 'es' | 'en';

export function formatApiSaturationMessage(
  response: Response,
  locale: Locale,
  kind: 'letter' | 'voice',
  serverError?: string
): string {
  const rawRetry = response.headers.get('Retry-After');
  const parsedRetry = rawRetry ? Number.parseInt(rawRetry, 10) : NaN;
  const retrySec =
    Number.isFinite(parsedRetry) && parsedRetry > 0
      ? parsedRetry
      : response.status === 429
        ? 10
        : 5;

  if (response.status === 429 || response.status === 503) {
    if (kind === 'voice') {
      return locale === 'es'
        ? `Santa está leyendo muchas postales a la vez. Intenta de nuevo en ${retrySec}s.`
        : `Santa is reading lots of postcards right now! Please try again in ${retrySec}s.`;
    }
    return locale === 'es'
      ? `¡El Polo Norte está recibiendo muchísimas cartas! Tu carta está a salvo; intenta de nuevo en ${retrySec}s.`
      : `The North Pole is bustling with holiday mail! Your letter is safe—try again in ${retrySec}s.`;
  }

  return (
    serverError ||
    (kind === 'voice'
      ? UI_COPY[locale].santaVoice.errorFallback
      : locale === 'es'
        ? 'No pudimos sellar tu carta. Inténtalo de nuevo.'
        : 'Could not seal your letter. Please try again.')
  );
}

export interface StickerMeta {
  id: 'baston' | 'pino' | 'copo' | 'regalo';
  labelEs: string;
  labelEn: string;
}

export interface StampMeta {
  id: 'santa' | 'reno' | 'arbol' | 'estrella' | 'trineo-oro';
  labelEs: string;
  labelEn: string;
  bg: string;
  accent: string;
}

export interface WaxSealMeta {
  id: 'rojo-santa' | 'oro-magico' | 'verde-duende';
  labelEs: string;
  labelEn: string;
  color: string;
  ring: string;
}

export interface RadarCityMeta {
  id: string;
  nameEs: string;
  nameEn: string;
  lat: number;
  lon: number;
  distanceKm: number;
  timeZone: string;
  statusEs: string;
  statusEn: string;
}

export const RADAR_CITIES: RadarCityMeta[] = [
  {
    id: 'polo-norte',
    nameEs: 'Polo Norte',
    nameEn: 'North Pole',
    lat: 85,
    lon: 0,
    distanceKm: 0,
    timeZone: 'UTC',
    statusEs: 'Base Central · Preparando trineo',
    statusEn: 'Central Base · Preparing sleigh',
  },
  {
    id: 'cdmx',
    nameEs: 'Ciudad de México',
    nameEn: 'Mexico City',
    lat: 19.43,
    lon: -99.13,
    distanceKm: 7840,
    timeZone: 'America/Mexico_City',
    statusEs: 'Ruta Pacífico-Centro · Despejado',
    statusEn: 'Central Corridor · Clear skies',
  },
  {
    id: 'madrid',
    nameEs: 'Madrid',
    nameEn: 'Madrid',
    lat: 40.42,
    lon: -3.7,
    distanceKm: 5520,
    timeZone: 'Europe/Madrid',
    statusEs: 'Corredor Ibérico · En agenda',
    statusEn: 'Iberian Corridor · Scheduled',
  },
  {
    id: 'buenos-aires',
    nameEs: 'Buenos Aires',
    nameEn: 'Buenos Aires',
    lat: -34.6,
    lon: -58.38,
    distanceKm: 13840,
    timeZone: 'America/Argentina/Buenos_Aires',
    statusEs: 'Vuelo Austral · Noche cálida',
    statusEn: 'Southern Flight · Warm night',
  },
  {
    id: 'nueva-york',
    nameEs: 'Nueva York',
    nameEn: 'New York',
    lat: 40.71,
    lon: -74.01,
    distanceKm: 5480,
    timeZone: 'America/New_York',
    statusEs: 'Costa Este · Luces encendidas',
    statusEn: 'East Coast · Lights glowing',
  },
  {
    id: 'tokio',
    nameEs: 'Tokio',
    nameEn: 'Tokyo',
    lat: 35.68,
    lon: 139.65,
    distanceKm: 6040,
    timeZone: 'Asia/Tokyo',
    statusEs: 'Expreso del Este · Prioridad alta',
    statusEn: 'Eastern Express · High priority',
  },
];

export const STAMP_OPTIONS: StampMeta[] = [
  { id: 'santa', labelEs: 'Santa', labelEn: 'Santa', bg: '#FFE8E6', accent: '#E03A2F' },
  { id: 'reno', labelEs: 'Rodolfo', labelEn: 'Rudolph', bg: '#FFF3D6', accent: '#B45309' },
  { id: 'arbol', labelEs: 'Pino', labelEn: 'Pine Tree', bg: '#E4F5E8', accent: '#1E7F4B' },
  { id: 'estrella', labelEs: 'Estrella', labelEn: 'Star', bg: '#E1F5FE', accent: '#2A8CE2' },
];

export const GOLDEN_STAMP_META: StampMeta = {
  id: 'trineo-oro',
  labelEs: 'Trineo de Oro',
  labelEn: 'Golden Sleigh',
  bg: '#FFF3B0',
  accent: '#B45309',
};

export const STICKER_OPTIONS: StickerMeta[] = [
  { id: 'baston', labelEs: 'Bastón', labelEn: 'Candy Cane' },
  { id: 'pino', labelEs: 'Pino', labelEn: 'Pine Tree' },
  { id: 'copo', labelEs: 'Copo Polar', labelEn: 'Snowflake' },
  { id: 'regalo', labelEs: 'Regalo', labelEn: 'Gift' },
];

export const WAX_SEAL_OPTIONS: WaxSealMeta[] = [
  {
    id: 'rojo-santa',
    labelEs: 'Rojo Santa',
    labelEn: 'Santa Red',
    color: '#D32F2F',
    ring: '#FF8A80',
  },
  {
    id: 'oro-magico',
    labelEs: 'Oro Mágico',
    labelEn: 'Magic Gold',
    color: '#D99B26',
    ring: '#F5B731',
  },
  {
    id: 'verde-duende',
    labelEs: 'Verde Duende',
    labelEn: 'Elf Green',
    color: '#1E7F4B',
    ring: '#A5D6A7',
  },
];

export const SUGGESTION_CHIPS: Record<
  Locale,
  Array<{ label: string; text: string }>
> = {
  es: [
    {
      label: 'Aprender y crear',
      text: 'Querido Santa, este año me esforcé mucho en aprender cosas nuevas, ayudar en casa y crear proyectos con ilusión.',
    },
    {
      label: 'Salud y familia',
      text: 'Querido Santa, mi mayor deseo es mucha salud, abrazos y momentos felices junto a toda mi familia esta Navidad.',
    },
    {
      label: 'Para Rodolfo',
      text: 'Hola Santa y Rodolfo, dejaremos galletas calientitas y zanahorias junto al árbol para que recarguen energía en su vuelo.',
    },
    {
      label: 'Regalo sorpresa',
      text: 'Querido Santa, me porté muy bien durante todo el año y me encantaría recibir una sorpresa especial elegida por los elfos.',
    },
  ],
  en: [
    {
      label: 'Learn & create',
      text: 'Dear Santa, this year I worked hard learning new skills, helping my family, and building creative projects!',
    },
    {
      label: 'Health & family',
      text: 'Dear Santa, my biggest wish is health, laughter, and cozy moments with everyone I love this Christmas.',
    },
    {
      label: 'For Rudolph',
      text: 'Hi Santa and Rudolph! We will leave warm cookies and carrots by the tree for your magical trip around the world.',
    },
    {
      label: 'Elf surprise',
      text: 'Dear Santa, I tried my very best all year long and would love a special surprise crafted by your elves.',
    },
  ],
};

export const AGE_CATEGORIES: Record<Locale, string[]> = {
  es: [
    '5-8 años · Pequeño',
    '9-12 años · Explorador',
    '13-17 años · Adolescente',
    '18-25 años · Joven',
    '26+ años · Espíritu Navideño',
  ],
  en: [
    '5-8 yrs · Little Dreamer',
    '9-12 yrs · Explorer',
    '13-17 yrs · Teen',
    '18-25 yrs · Young Adult',
    '26+ yrs · Holiday Spirit',
  ],
};

export const UI_COPY = {
  es: {
    brandTop: 'Correo de',
    brandBottom: 'Santa',
    brandSub: 'OFICINA POSTAL · POLO NORTE',
    nav: {
      carta: 'Carta',
      radar: 'Radar',
      muro: 'Muro',
      taller: 'Taller',
      trineo: 'Trineo',
      respuestas: 'Postales',
    },
    musicOn: 'Sonando',
    musicOff: 'Música',
    musicPanel: {
      title: 'Música del Polo Norte',
      play: 'Reproducir',
      pause: 'Pausar',
      tracks: 'Elige una pista',
      volume: 'Volumen',
      low: 'Bajo',
      med: 'Medio',
      high: 'Alto',
      mute: 'Silenciar',
      unmute: 'Activar sonido',
      sfxLabel: 'Efectos de botones (SFX)',
      sfxOn: 'Activos',
      sfxOff: 'Silenciados',
      lightsLabel: 'Luces navideñas',
      lightsOn: 'Encendidas',
      lightsOff: 'Apagadas',
      snowLabel: 'Nieve ambiental',
      snowOn: 'Activa',
      snowOff: 'Desactivada',
      missing:
        'Coloca navidad-suave.mp3 o navidad-festiva.mp3 en public/audio/ para activar la música.',
    },
    welcome: {
      badge: 'CORREO OFICIAL DEL POLO NORTE · 2026',
      postmarkTop: 'POLO NORTE',
      postmarkBottom: 'CORREO AÉREO',
      titleStart: 'Invitación al Correo de Santa',
      titleHighlight: 'Cartas con alma de Navidad',
      subtitle:
        'Escríbele a Santa, sella tu sobre con lacre artesanal y recibe su postal oficial en segundos.',
      musicToggle: 'Entrar con música navideña',
      musicTrackNote: 'Navidad Acústica',
      ctaSeal: 'Romper Sello y Entrar',
      skip: 'Entrar sin presentación',
    },
    loaderMagic: 'Preparando magia del Polo Norte...',
    heroTitle: '¡Envía tu carta al Polo Norte!',
    heroSubtitle:
      'Escribe tus deseos, séllala con lacre y recibe la respuesta de Santa en segundos.',
    lettersToday: 'cartas recibidas hoy',
    heroHint: 'El Duende cobra vida automáticamente · Tócalo para más magia',
    santaHeroHint: 'Santa Claus · Oficina Central del Polo Norte',
    cardTitle: 'Mi Carta para Santa',
    postmarkTop: 'POLO NORTE',
    postmarkBottom: 'OFICINA CENTRAL',
    cardTabs: {
      write: 'Escribir Carta',
      postcard: 'Postal de Santa',
      recent: 'Cartas recientes',
    },
    fieldName: 'De:',
    placeholderName: 'Tu nombre',
    fieldCity: 'Ciudad:',
    placeholderCity: 'Ej. Ciudad de México',
    fieldAge: 'Edad / Categoría:',
    suggestionsLabel: 'Ideas rápidas para tu carta:',
    letterPlaceholder:
      'Querido Santa, este año me esforcé mucho, ayudé a mi familia y quiero contarte mis deseos...',
    behaviorLabel: '¿Cómo te portaste este año?',
    behaviorLeft: 'Travieso',
    behaviorRight: '¡Súper Bueno!',
    stampsTitle: 'Estampillas Navideñas',
    stampSecretLocked: 'Logra 150 pts en Trineo Express para desbloquear "Trineo de Oro"',
    stampSecretUnlocked: 'Estampilla secreta "Trineo de Oro" desbloqueada',
    stampPlayToUnlock: 'Jugar',
    stickersTitle: 'Stickers para Decorar',
    sealTitle: 'Sello de Lacre',
    submitCta: '¡Sellar y Enviar a Santa!',
    sendingStatus: 'Los elfos están entregando tu carta...',
    sendingSub: 'Despacho oficial por correo aéreo al Polo Norte',
    sendingSteps: [
      'Sellando con lacre',
      'Verificando en el Taller',
      'Entregando a Santa',
      'Respuesta lista',
    ],
    postcardEmptyTitle: 'Aún no has abierto una Postal de Santa',
    postcardEmptyBody:
      'Escribe y envía tu carta desde "Escribir Carta" para recibir aquí tu postal y certificado oficial.',
    postcardGoWrite: 'Ir a escribir mi carta',
    postcardReceivedFrom: 'Respuesta oficial para',
    postcardDownload: 'Descargar Postal (PNG)',
    postcardWriteAnother: 'Enviar otra carta',
    postcardTracking: 'Folio Postal',
    postcardAiBadge: 'Taller Oficial · Polo Norte',
    santaVoice: {
      listen: 'Escuchar a Santa',
      loading: 'Santa está afinando la voz...',
      pause: 'Pausar voz de Santa',
      resume: 'Seguir escuchando',
      replay: 'Volver a escuchar',
      tapToPlay: 'Toca aquí para escuchar a Santa',
      retry: 'Reintentar voz',
      playingSub: 'Santa leyendo tu postal en vivo',
      errorFallback: 'No pudimos activar la voz de Santa en este momento.',
    },
    footerCredit: 'Impulsado por Gemini en Google Cloud',
    replyViewTabs: {
      postcard: 'Postal de Santa',
      certificate: 'Certificado Oficial',
    },
    certificate: {
      eyebrow: 'Oficina Postal del Polo Norte · Registro Oficial',
      title: 'Certificado de la Lista de Santa',
      awardedTo: 'Otorgado oficialmente a',
      fromCity: 'Residente de',
      medalLabel: 'Mención Honorífica',
      medals: {
        gold: 'Lista Dorada',
        kind: 'Gran Corazón',
        playful: 'Espíritu Travieso',
      },
      bodyText:
        'Por su bondad, espíritu navideño y correspondencia verificada por el Taller de Duendes en la temporada 2026.',
      download: 'Descargar Certificado (PNG)',
    },
    recentTitle: 'Cartas recientes del mundo',
    recentRefresh: 'Actualizar',
    recentMailboxRefresh: 'Actualizar buzón',
    recentMailboxLoading: 'Revisando el buzón del Polo Norte...',
    recentMailboxEmpty:
      'El buzón mágico aún espera las primeras cartas. ¡Envía la tuya para aparecer aquí!',
    recentMailboxError:
      'No pudimos abrir el buzón en este momento. Pulsa "Actualizar buzón" para reintentar.',
    publicDemoNote:
      'Demo pública: te sugerimos usar un apodo mágico y una ciudad general para cuidar tu privacidad.',
    radarTitle: 'Radar de Santa en Vivo',
    radarSubtitle:
      'Rodolfo y el equipo de navegación trazan la ruta global del trineo sobre las estrellas y la aurora boreal.',
    radarCountdownTitle: 'Cuenta regresiva para Navidad',
    radarCountdownLabels: { days: 'Días', hours: 'Horas', min: 'Min', sec: 'Seg' },
    radarSpeedLabel: 'Velocidad del trineo',
    radarLettersLabel: 'Cartas en ruta',
    radarDestinationsTitle: 'Destinos en el Globo',
    radarDistanceLabel: 'Distancia al Polo Norte',
    radarLocalTimeLabel: 'Hora local',
    radarPulseBtn: 'Enviar destello a Rodolfo',
    radarPosesLabel: 'Pose de Rodolfo',
    radarPoses: {
      idle: 'Descansando',
      interact: 'Trotando en ruta',
      celebrate: '¡Salto mágico!',
    },
    muroTitle: 'Muro Navideño del Polo Norte',
    muroSubtitle:
      'Cartas reales enviadas hoy al buzón mágico junto a Bimbo, nuestro Oso Polar anfitrión.',
    muroSearchPlaceholder: 'Buscar por nombre o ciudad...',
    muroEmptySearch: 'No encontramos cartas que coincidan con tu búsqueda.',
    muroSparkleBtn: 'Enviar destello',
    muroSparkleSent: 'Destello enviado',
    tallerTitle: 'Taller de Duendes — Estudio 3D',
    tallerSubtitle:
      'Inspecciona nuestros 4 personajes del Polo Norte, prueba sus 11 animaciones y captura tu postal del taller.',
    tallerCharLabel: 'Elige un personaje 3D',
    tallerAnimLabel: 'Animaciones (11 clips)',
    tallerLighting: 'Iluminación',
    tallerDay: 'Día Ártico',
    tallerSunset: 'Atardecer Dorado',
    tallerNight: 'Aurora Nocturna',
    tallerSnowLabel: 'Intensidad de nieve',
    tallerSnowGentle: 'Brisa suave',
    tallerSnowMagic: 'Nevada mágica',
    tallerFrameSwitch: 'Incluir marco postal',
    tallerAutoAnimate: 'Auto-animar',
    tallerPhoto: 'Tomar Foto 3D (PNG)',
    respuestasTitle: 'Mis Respuestas Guardadas',
    respuestasSubtitle:
      'Todas las postales y certificados que Santa Claus te ha enviado en este dispositivo.',
    respuestasEmpty:
      'Todavía no tienes respuestas guardadas. Envía tu primera carta para coleccionar tus postales.',
    respuestasAlbum: {
      eyebrow: 'Álbum Postal de Colección · Polo Norte',
      title: 'Tu álbum espera su primera entrega',
      slotPostcardTitle: 'Tu primera Postal de Santa',
      slotPostcardSub: 'Con sello aéreo, matasellos y firma manuscrita',
      slotCertTitle: 'Tu Certificado Oficial',
      slotCertSub: 'Diploma dorado con medalla de la Lista de Santa',
    },
    game: {
      eyebrow: 'Arcade Postal · Polo Norte',
      title: 'Trineo Express',
      subtitle:
        'Elige Supervivencia (3 vidas y dificultad progresiva) o Contrarreloj (35s + bonos de tiempo). ¡Alcanza 150 puntos para desbloquear la estampilla secreta "Trineo de Oro"!',
      modeLabel: 'Modo de juego',
      modes: {
        survival: 'Supervivencia',
        survivalDesc: '3 vidas · Dificultad progresiva sin reloj',
        timetrial: 'Contrarreloj',
        timetrialDesc: '35s iniciales · Estrellas (+5s) y Rachas (+3s)',
      },
      scoreLabel: 'Puntos',
      timeLabel: 'Tiempo',
      survivedLabel: 'Supervivido',
      livesLabel: 'Vidas',
      levelLabel: 'Nivel',
      levelShort: 'Nv.',
      comboLabel: 'Combo',
      maxStreakLabel: 'Racha máx.',
      bestLabel: 'Récord',
      newRecordBadge: '¡Nuevo récord!',
      goalLabel: 'Meta secreta: 150 pts',
      unlockedBadge: 'Estampilla "Trineo de Oro" desbloqueada',
      unlockToast: '¡Estampilla Trineo de Oro desbloqueada! Sigue jugando por tu récord',
      pauseBtn: 'Pausa',
      resumeBtn: 'Continuar',
      pausedTitle: 'Travesía en pausa',
      pausedDesc: 'Tu trineo descansa un momento sobre las nubes del Polo Norte.',
      restartBtn: 'Reiniciar',
      switchModeBtn: 'Cambiar modo',
      startTitle: '¿Listo para guiar el trineo?',
      startDesc:
        'Mueve el trineo con el mouse, flechas ← / → (A / D) o deslizando tu dedo en móvil. Pulsa P para pausar.',
      startBtnSurvival: 'Iniciar Supervivencia',
      startBtnTimeTrial: 'Iniciar Contrarreloj (35s)',
      playAgainBtn: 'Jugar de nuevo',
      useStampBtn: 'Usar estampilla en mi carta',
      finishTitle: '¡Entrega completada!',
      finishSurvivalSub: 'Los obstáculos detuvieron el trineo, ¡gran vuelo!',
      finishTimeTrialSub: '¡Se agotó el tiempo de entrega!',
      unlockTitle: '¡Recompensa Secreta Desbloqueada!',
      unlockDesc:
        'Superaste los 150 puntos y ganaste la estampilla exclusiva "Trineo de Oro" para tus cartas y postales.',
      almostDesc:
        'Alcanza 150 pts en cualquier modo para desbloquear la estampilla secreta "Trineo de Oro".',
      legendEnvelope: 'Sobre dorado (+10)',
      legendGift: 'Regalo (+25)',
      legendStar: 'Estrella Polar (+50 / +5s)',
      legendCookie: 'Galleta (+1 vida)',
      legendObstacle: 'Carbón (esquivar)',
      streakBonusPopup: '+3s Racha',
      controlsHint: 'Mouse · Flechas ←/→ · Táctil · Pausa (P)',
      characterLabel: 'Elige tu conductor',
      characters: {
        santa: {
          name: 'Santa Claus',
          tag: 'El Clásico',
          ability: '+15% pts en Sobres y Regalos',
        },
        duende: {
          name: 'Duende',
          tag: 'Veloz',
          ability: '+20% velocidad y captura amplia',
        },
        rodolfo: {
          name: 'Rodolfo',
          tag: 'Guía Estelar',
          ability: 'Más Estrellas + mini-imán nasal',
        },
        oso: {
          name: 'Oso Bimbo',
          tag: 'Escudo Ártico',
          ability: 'Escudo de Hielo + 4 vidas en Supervivencia',
        },
      },
      powerUps: {
        magnet: 'IMÁN',
        slowmo: 'HIELO',
        double: '2X PTS',
        magnetFull: 'Imán Mágico (6s)',
        slowmoFull: 'Campana Lenta (5s)',
        doubleFull: 'Doble Puntos (7s)',
      },
      feverLabel: 'FIEBRE NAVIDEÑA',
      shieldActive: 'Escudo Ártico activo',
      shieldBroken: '¡Escudo Ártico bloqueó el impacto!',
      missionsTitle: 'Misiones de la travesía',
      missionToast: 'Objetivo cumplido: +{bonus} pts extra',
      rankLabel: 'Rango Postal',
      missionsDoneCount: 'misiones completadas',
      ranks: {
        apprentice: 'Aprendiz Postal',
        messenger: 'Mensajero Ártico',
        pilot: 'Piloto de Trineo',
        legend: 'Leyenda del Polo Norte',
      },
      missionNames: {
        envelopes_15: 'Atrapa 15 Sobres Dorados',
        streak_12: 'Consigue racha de x12 sin fallar',
        stars_3: 'Atrapa 3 Estrellas Polares',
        score_250: 'Supera 250 puntos en la partida',
        clean_20s: 'Aguanta 20s sin tocar carbón',
        gifts_8: 'Atrapa 8 Regalos envueltos',
        survival_lvl3: 'Alcanza el Nivel 3',
      },
    },
    notifications: {
      title: 'Centro de Avisos Postales',
      markAllRead: 'Marcar todo como leído',
      allCaughtUp: 'Todo al día',
      empty: 'No hay avisos nuevos en el buzón.',
      replyTitle: 'Postal de Santa recibida',
      goldenUnlockedTitle: 'Estampilla "Trineo de Oro" desbloqueada',
      goldenUnlockedSub: 'Ya puedes usarla en Tu Carta y descargarla en tu postal.',
      goldenLockedTitle: 'Desafío Trineo Express (150 pts)',
      goldenLockedSub: 'Atrapa regalos durante 35s para ganar la estampilla secreta "Trineo de Oro".',
      workshopTitle: 'Estado del Taller del Polo Norte',
      workshopSubDays: 'Faltan {days} días para Navidad · Elfos y trineo en operación continua.',
      workshopSubToday: '¡Es temporada de entrega! Elfos y Rodolfo en ruta.',
    },
  },
  en: {
    brandTop: 'Santa’s',
    brandBottom: 'Mail',
    brandSub: 'POSTAL OFFICE · NORTH POLE',
    nav: {
      carta: 'Letter',
      radar: 'Radar',
      muro: 'Wall',
      taller: 'Studio',
      trineo: 'Game',
      respuestas: 'Postcards',
    },
    musicOn: 'Playing',
    musicOff: 'Music',
    musicPanel: {
      title: 'North Pole Music',
      play: 'Play',
      pause: 'Pause',
      tracks: 'Choose a track',
      volume: 'Volume',
      low: 'Low',
      med: 'Medium',
      high: 'High',
      mute: 'Mute',
      unmute: 'Unmute',
      sfxLabel: 'Button Sound Effects (SFX)',
      sfxOn: 'On',
      sfxOff: 'Off',
      lightsLabel: 'Holiday lights',
      lightsOn: 'On',
      lightsOff: 'Off',
      snowLabel: 'Ambient snow',
      snowOn: 'On',
      snowOff: 'Off',
      missing:
        'Place navidad-suave.mp3 or navidad-festiva.mp3 inside public/audio/ to enable music.',
    },
    welcome: {
      badge: 'NORTH POLE OFFICIAL POST · 2026',
      postmarkTop: 'NORTH POLE',
      postmarkBottom: 'AIRMAIL',
      titleStart: 'Invitation to Santa’s Mail',
      titleHighlight: 'Letters crafted with holiday magic',
      subtitle:
        'Write to Santa, press your wax seal, and receive his official postcard in seconds.',
      musicToggle: 'Enter with Christmas music',
      musicTrackNote: 'Acoustic Christmas',
      ctaSeal: 'Break Seal & Enter',
      skip: 'Enter without intro',
    },
    loaderMagic: 'Preparing North Pole magic...',
    heroTitle: 'Send your letter to the North Pole!',
    heroSubtitle:
      'Write your wishes, seal them with wax, and receive Santa’s reply in seconds.',
    lettersToday: 'letters received today',
    heroHint: 'The Elf comes alive automatically · Tap for extra magic',
    santaHeroHint: 'Santa Claus · North Pole Central Office',
    cardTitle: 'My Letter to Santa',
    postmarkTop: 'NORTH POLE',
    postmarkBottom: 'CENTRAL OFFICE',
    cardTabs: {
      write: 'Write Letter',
      postcard: 'Santa Postcard',
      recent: 'Recent Letters',
    },
    fieldName: 'From:',
    placeholderName: 'Your name',
    fieldCity: 'City:',
    placeholderCity: 'e.g. Mexico City',
    fieldAge: 'Age / Category:',
    suggestionsLabel: 'Quick letter ideas:',
    letterPlaceholder:
      'Dear Santa, this year I tried my very best, helped my family, and wanted to share my wishes...',
    behaviorLabel: 'How were you this year?',
    behaviorLeft: 'Naughty',
    behaviorRight: 'Super Nice!',
    stampsTitle: 'Holiday Stamps',
    stampSecretLocked: 'Score 150 pts in Sleigh Express to unlock "Golden Sleigh"',
    stampSecretUnlocked: 'Secret "Golden Sleigh" stamp unlocked',
    stampPlayToUnlock: 'Play',
    stickersTitle: 'Decorating Stickers',
    sealTitle: 'Wax Seal',
    submitCta: 'Seal & Send to Santa!',
    sendingStatus: 'The elves are delivering your letter...',
    sendingSub: 'Official North Pole airmail dispatch',
    sendingSteps: [
      'Sealing with wax',
      'Checking at Workshop',
      'Delivering to Santa',
      'Reply ready',
    ],
    postcardEmptyTitle: 'No Santa Postcard opened yet',
    postcardEmptyBody:
      'Write and send your letter in "Write Letter" to receive your personalized postcard and official certificate.',
    postcardGoWrite: 'Write my letter',
    postcardReceivedFrom: 'Official reply for',
    postcardDownload: 'Download Postcard (PNG)',
    postcardWriteAnother: 'Send another letter',
    postcardTracking: 'Tracking Folio',
    postcardAiBadge: 'Official Workshop · North Pole',
    santaVoice: {
      listen: 'Listen to Santa',
      loading: 'Santa is warming up his voice...',
      pause: "Pause Santa's voice",
      resume: 'Resume listening',
      replay: 'Listen again',
      tapToPlay: "Tap here to play Santa's voice",
      retry: 'Retry voice',
      playingSub: 'Santa reading your postcard aloud',
      errorFallback: 'Could not play Santa’s voice right now.',
    },
    footerCredit: 'Powered by Gemini on Google Cloud',
    replyViewTabs: {
      postcard: 'Santa Postcard',
      certificate: 'Official Certificate',
    },
    certificate: {
      eyebrow: 'North Pole Postal Office · Official Registry',
      title: 'Official Santa’s List Certificate',
      awardedTo: 'Officially awarded to',
      fromCity: 'Resident of',
      medalLabel: 'Honorary Distinction',
      medals: {
        gold: 'Golden List',
        kind: 'Kind Heart',
        playful: 'Playful Spirit',
      },
      bodyText:
        'Recognized for kindness, holiday spirit, and correspondence verified by the Elf Workshop for the 2026 season.',
      download: 'Download Certificate (PNG)',
    },
    recentTitle: 'Recent letters around the world',
    recentRefresh: 'Refresh',
    recentMailboxRefresh: 'Refresh mailbox',
    recentMailboxLoading: 'Checking the North Pole mailbox...',
    recentMailboxEmpty:
      'The magic mailbox is waiting for its first letters. Send yours to appear here!',
    recentMailboxError:
      'Could not load the mailbox right now. Tap "Refresh mailbox" to try again.',
    publicDemoNote:
      'Public demo: we suggest using a fun nickname and a general city to protect your privacy.',
    radarTitle: 'Live Santa Radar',
    radarSubtitle:
      'Rudolph and the flight crew are charting the sleigh’s orbital path under the Northern Lights.',
    radarCountdownTitle: 'Christmas Countdown',
    radarCountdownLabels: { days: 'Days', hours: 'Hours', min: 'Min', sec: 'Sec' },
    radarSpeedLabel: 'Sleigh speed',
    radarLettersLabel: 'Letters en route',
    radarDestinationsTitle: 'Globe Destinations',
    radarDistanceLabel: 'Distance to North Pole',
    radarLocalTimeLabel: 'Local time',
    radarPulseBtn: 'Send golden pulse to Rudolph',
    radarPosesLabel: 'Rudolph Pose',
    radarPoses: {
      idle: 'Resting',
      interact: 'Trotting on route',
      celebrate: 'Magic leap!',
    },
    muroTitle: 'North Pole Holiday Wall',
    muroSubtitle:
      'Real letters received today at the magic mailbox hosted by Bimbo the Polar Bear.',
    muroSearchPlaceholder: 'Search by name or city...',
    muroEmptySearch: 'No letters match your search yet.',
    muroSparkleBtn: 'Send sparkle',
    muroSparkleSent: 'Sparkle sent',
    tallerTitle: 'Elf Workshop — 3D Studio',
    tallerSubtitle:
      'Inspect all 4 North Pole characters, trigger their 11 animations, and snap a studio photo.',
    tallerCharLabel: 'Select 3D Character',
    tallerAnimLabel: 'Animations (11 clips)',
    tallerLighting: 'Lighting',
    tallerDay: 'Arctic Day',
    tallerSunset: 'Golden Sunset',
    tallerNight: 'Aurora Night',
    tallerSnowLabel: 'Snow intensity',
    tallerSnowGentle: 'Gentle breeze',
    tallerSnowMagic: 'Magic snowfall',
    tallerFrameSwitch: 'Include postal frame',
    tallerAutoAnimate: 'Auto-animate',
    tallerPhoto: 'Snap 3D Photo (PNG)',
    respuestasTitle: 'My Saved Replies',
    respuestasSubtitle:
      'Every postcard and official certificate Santa Claus sent you on this device.',
    respuestasEmpty:
      'No saved replies yet. Send your first letter to start your postcard collection!',
    respuestasAlbum: {
      eyebrow: 'Collector’s Postal Album · North Pole',
      title: 'Your album awaits its first delivery',
      slotPostcardTitle: 'Your first Santa Postcard',
      slotPostcardSub: 'With airmail trim, postmark & handwritten signature',
      slotCertTitle: 'Your Official Certificate',
      slotCertSub: 'Golden diploma with Santa’s List distinction medal',
    },
    game: {
      eyebrow: 'Postal Arcade · North Pole',
      title: 'Sleigh Express',
      subtitle:
        'Choose Survival (3 lives & progressive difficulty) or Time Trial (35s + time bonuses). Reach 150 points to unlock the secret "Golden Sleigh" stamp!',
      modeLabel: 'Game Mode',
      modes: {
        survival: 'Survival',
        survivalDesc: '3 lives · Progressive speed without timer',
        timetrial: 'Time Trial',
        timetrialDesc: '35s start · Stars (+5s) & Streaks (+3s)',
      },
      scoreLabel: 'Score',
      timeLabel: 'Time',
      survivedLabel: 'Survived',
      livesLabel: 'Lives',
      levelLabel: 'Level',
      levelShort: 'Lv.',
      comboLabel: 'Combo',
      maxStreakLabel: 'Best Streak',
      bestLabel: 'Best',
      newRecordBadge: 'New Best!',
      goalLabel: 'Secret goal: 150 pts',
      unlockedBadge: '"Golden Sleigh" stamp unlocked',
      unlockToast: 'Golden Sleigh stamp unlocked! Keep playing for your high score',
      pauseBtn: 'Pause',
      resumeBtn: 'Resume',
      pausedTitle: 'Flight Paused',
      pausedDesc: 'Your sleigh is resting above the North Pole clouds.',
      restartBtn: 'Restart',
      switchModeBtn: 'Switch mode',
      startTitle: 'Ready to steer the sleigh?',
      startDesc:
        'Move the sleigh with your mouse, ← / → (A / D) keys, or touch drag on mobile. Press P to pause.',
      startBtnSurvival: 'Start Survival',
      startBtnTimeTrial: 'Start Time Trial (35s)',
      playAgainBtn: 'Play Again',
      useStampBtn: 'Use stamp in my letter',
      finishTitle: 'Delivery Complete!',
      finishSurvivalSub: 'Obstacles grounded the sleigh — great flight!',
      finishTimeTrialSub: 'Time is up on this delivery run!',
      unlockTitle: 'Secret Reward Unlocked!',
      unlockDesc:
        'You passed 150 points and unlocked the exclusive "Golden Sleigh" stamp for your letters and postcards.',
      almostDesc:
        'Reach 150 pts in either mode to unlock the secret "Golden Sleigh" stamp.',
      legendEnvelope: 'Golden Letter (+10)',
      legendGift: 'Gift Box (+25)',
      legendStar: 'Polar Star (+50 / +5s)',
      legendCookie: 'Cookie (+1 life)',
      legendObstacle: 'Coal (dodge)',
      streakBonusPopup: '+3s Streak',
      controlsHint: 'Mouse · Arrows · Touch · Pause (P)',
      characterLabel: 'Choose your pilot',
      characters: {
        santa: {
          name: 'Santa Claus',
          tag: 'The Classic',
          ability: '+15% pts on Letters & Gifts',
        },
        duende: {
          name: 'Elf',
          tag: 'Swift',
          ability: '+20% speed & wider catch reach',
        },
        rodolfo: {
          name: 'Rudolph',
          tag: 'Star Guide',
          ability: 'More Stars + subtle nose magnet',
        },
        oso: {
          name: 'Bimbo Bear',
          tag: 'Arctic Shield',
          ability: 'Ice Shield + 4 lives in Survival',
        },
      },
      powerUps: {
        magnet: 'MAGNET',
        slowmo: 'CHILL',
        double: '2X PTS',
        magnetFull: 'Magic Magnet (6s)',
        slowmoFull: 'Slow Bell (5s)',
        doubleFull: 'Double Points (7s)',
      },
      feverLabel: 'HOLIDAY FEVER',
      shieldActive: 'Arctic Shield active',
      shieldBroken: 'Arctic Shield blocked the hit!',
      missionsTitle: 'Flight Missions',
      missionToast: 'Mission complete: +{bonus} bonus pts',
      rankLabel: 'Postal Rank',
      missionsDoneCount: 'missions completed',
      ranks: {
        apprentice: 'Postal Apprentice',
        messenger: 'Arctic Messenger',
        pilot: 'Sleigh Pilot',
        legend: 'North Pole Legend',
      },
      missionNames: {
        envelopes_15: 'Catch 15 Golden Envelopes',
        streak_12: 'Reach a x12 streak without hits',
        stars_3: 'Catch 3 Polar Stars',
        score_250: 'Score 250+ points in one run',
        clean_20s: 'Go 20s without hitting coal',
        gifts_8: 'Catch 8 Wrapped Gifts',
        survival_lvl3: 'Reach Level 3',
      },
    },
    notifications: {
      title: 'North Pole Notice Center',
      markAllRead: 'Mark all as read',
      allCaughtUp: 'All caught up',
      empty: 'No new postal notices right now.',
      replyTitle: 'Santa Postcard received',
      goldenUnlockedTitle: '"Golden Sleigh" stamp unlocked',
      goldenUnlockedSub: 'Ready to use in Your Letter and PNG postcard exports.',
      goldenLockedTitle: 'Sleigh Express Challenge (150 pts)',
      goldenLockedSub: 'Catch gifts in 35s to unlock the secret "Golden Sleigh" stamp.',
      workshopTitle: 'North Pole Workshop Status',
      workshopSubDays: '{days} days until Christmas · Elves and sleigh running smoothly.',
      workshopSubToday: 'Delivery season is here! Elves and Rudolph on route.',
    },
  },
} as const;
