export const TEMPLATES = {
  minimal: {
    title: "Minimal",
    description: "A single HTML file for a zero-build setup",
  },
  js: {
    title: "JavaScript",
    description: "A vanilla JavaScript setup with Vite",
  },
  ts: { title: "TypeScript", description: "A TypeScript setup with Vite" },
  "ssx-js": {
    title: "SSX (JavaScript)",
    description: "Static Site Xecution with JavaScript",
  },
  "ssx-ts": {
    title: "SSX (TypeScript)",
    description: "Static Site Xecution with TypeScript",
  },
}

export const SYNTAXES = {
  "lit-html": {
    title: "lit-html (default)",
    description: "Tagged template literals (html`<div>...</div>`)",
  },
  jsx: { title: "JSX", description: "JSX/TSX syntax (<div>...</div>)" },
  vue: { title: "Vue", description: "Vue SFC-style templates" },
}

// `hasFonts`: the theme loads its fonts from Google Fonts, in a stylesheet of
// its own (`themes/<name>-fonts.css`) that an app can leave out to self-host.
export const THEMES = {
  inglorious: {
    title: "Inglorious",
    description: "Neon, videogame-inspired",
    hasFonts: true,
  },
  "material-ui": {
    title: "Material UI",
    description: "Material UI inspired",
    hasFonts: true,
  },
  "material-3": {
    title: "Material 3",
    description: "Material Design 3 inspired",
    hasFonts: true,
  },
  bootstrap: { title: "Bootstrap", description: "Bootstrap inspired" },
  "ios-18": {
    title: "iOS 18",
    description: "Flat iOS inspired",
    hasFonts: true,
  },
  "ios-26": {
    title: "iOS 26",
    description: "Liquid Glass inspired",
    hasFonts: true,
  },
}

export const ICON_PACKS = {
  material: {
    title: "Material Symbols",
    packages: { "@iconify-icons/material-symbols": "^2.0.6" },
    nav: {
      home: from("homeOutline", "@iconify-icons/material-symbols/home-outline"),
      about: from(
        "infoOutline",
        "@iconify-icons/material-symbols/info-outline",
      ),
      profile: from(
        "personOutline",
        "@iconify-icons/material-symbols/person-outline",
      ),
    },
    showcase: {
      ...from(
        "favoriteOutline",
        "@iconify-icons/material-symbols/favorite-outline",
      ),
      label: "Material Symbols",
    },
  },
  fontawesome: {
    title: "Font Awesome",
    packages: {
      "@iconify-icons/fa7-solid": "^2.0.0",
      "@iconify-icons/fa7-regular": "^2.0.0",
      "@iconify-icons/fa7-brands": "^2.0.0",
    },
    nav: {
      home: from("house", "@iconify-icons/fa7-solid/house"),
      about: from("circleInfo", "@iconify-icons/fa7-solid/circle-info"),
      profile: from("user", "@iconify-icons/fa7-solid/user"),
    },
    showcase: {
      ...from("fontAwesome", "@iconify-icons/fa7-brands/font-awesome"),
      label: "Font Awesome",
    },
  },
  lucide: {
    title: "Lucide",
    packages: { "@iconify-icons/lucide": "^2.0.22" },
    nav: {
      home: from("house", "@iconify-icons/lucide/house"),
      about: from("info", "@iconify-icons/lucide/info"),
      profile: from("user", "@iconify-icons/lucide/user"),
    },
    showcase: {
      ...from("sparkles", "@iconify-icons/lucide/sparkles"),
      label: "Lucide",
    },
  },
}

export const LANGUAGES = {
  en: language("English", {
    nav: { home: "Home", about: "About" },
    language: "Language",
    home: { title: "Welcome", hint: "Click a greeting to shout it." },
    about: { title: "About", body: "A page of its own, at its own address." },
    notFound: {
      title: "Page not found",
      body: "There is nothing at this address.",
      home: "Go to the home page",
    },
    message: { hello: "Hello {{who}}" },
  }),
  it: language("Italiano", {
    nav: { home: "Home", about: "Info" },
    language: "Lingua",
    home: { title: "Benvenuto", hint: "Clicca un saluto per urlarlo." },
    about: { title: "Info", body: "Una pagina tutta sua, al suo indirizzo." },
    notFound: {
      title: "Pagina non trovata",
      body: "Non c'è niente a questo indirizzo.",
      home: "Vai alla pagina iniziale",
    },
    message: { hello: "Ciao {{who}}" },
  }),
  fr: language("Français", {
    nav: { home: "Accueil", about: "À propos" },
    language: "Langue",
    home: { title: "Bienvenue", hint: "Cliquez sur un salut pour le crier." },
    about: {
      title: "À propos",
      body: "Une page à part entière, à sa propre adresse.",
    },
    notFound: {
      title: "Page introuvable",
      body: "Il n'y a rien à cette adresse.",
      home: "Aller à l'accueil",
    },
    message: { hello: "Bonjour {{who}}" },
  }),
  de: language("Deutsch", {
    nav: { home: "Start", about: "Über" },
    language: "Sprache",
    home: {
      title: "Willkommen",
      hint: "Klicke auf einen Gruß, um ihn zu rufen.",
    },
    about: { title: "Über", body: "Eine eigene Seite unter eigener Adresse." },
    notFound: {
      title: "Seite nicht gefunden",
      body: "Unter dieser Adresse gibt es nichts.",
      home: "Zur Startseite",
    },
    message: { hello: "Hallo {{who}}" },
  }),
  es: language("Español", {
    nav: { home: "Inicio", about: "Acerca de" },
    language: "Idioma",
    home: { title: "Bienvenido", hint: "Haz clic en un saludo para gritarlo." },
    about: {
      title: "Acerca de",
      body: "Una página propia, en su propia dirección.",
    },
    notFound: {
      title: "Página no encontrada",
      body: "No hay nada en esta dirección.",
      home: "Ir a la página de inicio",
    },
    message: { hello: "Hola {{who}}" },
  }),
  pt: language("Português", {
    nav: { home: "Início", about: "Sobre" },
    language: "Idioma",
    home: { title: "Bem-vindo", hint: "Clique numa saudação para gritá-la." },
    about: {
      title: "Sobre",
      body: "Uma página própria, no seu próprio endereço.",
    },
    notFound: {
      title: "Página não encontrada",
      body: "Não há nada neste endereço.",
      home: "Ir para a página inicial",
    },
    message: { hello: "Olá {{who}}" },
  }),
  ja: language("日本語", {
    nav: { home: "ホーム", about: "概要" },
    language: "言語",
    home: {
      title: "ようこそ",
      hint: "あいさつをクリックすると大きくなります。",
    },
    about: { title: "概要", body: "専用のアドレスを持つ独立したページです。" },
    notFound: {
      title: "ページが見つかりません",
      body: "このアドレスには何もありません。",
      home: "ホームに戻る",
    },
    message: { hello: "こんにちは、{{who}}" },
  }),
  ar: language("العربية", {
    nav: { home: "الرئيسية", about: "حول" },
    language: "اللغة",
    home: { title: "مرحبًا", hint: "انقر على تحية لتكبيرها." },
    about: { title: "حول", body: "صفحة مستقلة بعنوانها الخاص." },
    notFound: {
      title: "الصفحة غير موجودة",
      body: "لا يوجد شيء في هذا العنوان.",
      home: "الانتقال إلى الصفحة الرئيسية",
    },
    message: { hello: "مرحبًا {{who}}" },
  }),
}

// The labels of the drawer in an app shell.
export const SHELL_TEXTS = {
  en: {
    toggle: "Toggle navigation",
    close: "Close",
    collapse: "Collapse sidebar",
    expand: "Expand sidebar",
  },
  it: {
    toggle: "Apri o chiudi la navigazione",
    close: "Chiudi",
    collapse: "Comprimi la barra laterale",
    expand: "Espandi la barra laterale",
  },
  fr: {
    toggle: "Ouvrir ou fermer la navigation",
    close: "Fermer",
    collapse: "Réduire la barre latérale",
    expand: "Développer la barre latérale",
  },
  de: {
    toggle: "Navigation öffnen oder schließen",
    close: "Schließen",
    collapse: "Seitenleiste einklappen",
    expand: "Seitenleiste ausklappen",
  },
  es: {
    toggle: "Abrir o cerrar la navegación",
    close: "Cerrar",
    collapse: "Contraer la barra lateral",
    expand: "Expandir la barra lateral",
  },
  pt: {
    toggle: "Abrir ou fechar a navegação",
    close: "Fechar",
    collapse: "Recolher a barra lateral",
    expand: "Expandir a barra lateral",
  },
  ja: {
    toggle: "ナビゲーションを切り替え",
    close: "閉じる",
    collapse: "サイドバーを折りたたむ",
    expand: "サイドバーを展開",
  },
  ar: {
    toggle: "تبديل القائمة",
    close: "إغلاق",
    collapse: "طي الشريط الجانبي",
    expand: "توسيع الشريط الجانبي",
  },
}

// `title` and `close` name the ConsentBanner of apps with Inglorious UI.
export const PROMPT_TEXTS = {
  en: {
    analytics: {
      title: "Your privacy",
      prompt:
        "May we measure how you use this app? It helps us make it better.",
      accept: "Allow",
      decline: "No thanks",
      close: "Close and decline",
    },
    push: {
      prompt: "Turn on push notifications?",
      ask: "Notify me",
      decline: "Not now",
    },
  },
  it: {
    analytics: {
      title: "La tua privacy",
      prompt: "Possiamo misurare come usi questa app? Ci aiuta a migliorarla.",
      accept: "Consenti",
      decline: "No, grazie",
      close: "Chiudi e rifiuta",
    },
    push: {
      prompt: "Attivare le notifiche push?",
      ask: "Avvisami",
      decline: "Non ora",
    },
  },
  fr: {
    analytics: {
      title: "Votre vie privée",
      prompt:
        "Pouvons-nous mesurer comment vous utilisez cette app\u00a0? Cela nous aide à l'améliorer.",
      accept: "Autoriser",
      decline: "Non merci",
      close: "Fermer et refuser",
    },
    push: {
      prompt: "Activer les notifications push\u00a0?",
      ask: "Me prévenir",
      decline: "Plus tard",
    },
  },
  de: {
    analytics: {
      title: "Deine Privatsphäre",
      prompt:
        "Dürfen wir messen, wie du diese App nutzt? Das hilft uns, sie zu verbessern.",
      accept: "Erlauben",
      decline: "Nein, danke",
      close: "Schließen und ablehnen",
    },
    push: {
      prompt: "Push-Benachrichtigungen aktivieren?",
      ask: "Benachrichtigen",
      decline: "Nicht jetzt",
    },
  },
  es: {
    analytics: {
      title: "Tu privacidad",
      prompt: "¿Podemos medir cómo usas esta app? Nos ayuda a mejorarla.",
      accept: "Permitir",
      decline: "No, gracias",
      close: "Cerrar y rechazar",
    },
    push: {
      prompt: "¿Activar las notificaciones push?",
      ask: "Avisarme",
      decline: "Ahora no",
    },
  },
  pt: {
    analytics: {
      title: "A tua privacidade",
      prompt: "Podemos medir como usas esta app? Ajuda-nos a melhorá-la.",
      accept: "Permitir",
      decline: "Não, obrigado",
      close: "Fechar e recusar",
    },
    push: {
      prompt: "Ativar as notificações push?",
      ask: "Avisar-me",
      decline: "Agora não",
    },
  },
  ja: {
    analytics: {
      title: "プライバシーについて",
      prompt: "このアプリの使われ方を計測してもよいですか？改善に役立てます。",
      accept: "許可する",
      decline: "許可しない",
      close: "閉じて許可しない",
    },
    push: {
      prompt: "プッシュ通知をオンにしますか？",
      ask: "通知する",
      decline: "今はしない",
    },
  },
  ar: {
    analytics: {
      title: "خصوصيتك",
      prompt:
        "هل تسمح لنا بقياس طريقة استخدامك لهذا التطبيق؟ يساعدنا ذلك على تحسينه.",
      accept: "سماح",
      decline: "لا، شكرًا",
      close: "إغلاق ورفض",
    },
    push: {
      prompt: "هل تريد تفعيل الإشعارات الفورية؟",
      ask: "أعلمني",
      decline: "ليس الآن",
    },
  },
}

function from(name, source) {
  return { name, from: source }
}

function language(title, texts) {
  return { title, texts }
}

export const NATIVE_UPDATE_TEXTS = {
  en: {
    title: "Time to update",
    body: "This version of the app is no longer supported. Update it to keep going.",
    bodyNoLink:
      "This version of the app is no longer supported. Update it from your app store to keep going.",
    update: "Update",
  },
  it: {
    title: "È ora di aggiornare",
    body: "Questa versione dell'app non è più supportata. Aggiornala per continuare.",
    bodyNoLink:
      "Questa versione dell'app non è più supportata. Aggiornala dal tuo store per continuare.",
    update: "Aggiorna",
  },
  fr: {
    title: "Mise à jour nécessaire",
    body: "Cette version de l'app n'est plus prise en charge. Mettez-la à jour pour continuer.",
    bodyNoLink:
      "Cette version de l'app n'est plus prise en charge. Mettez-la à jour depuis votre store pour continuer.",
    update: "Mettre à jour",
  },
  de: {
    title: "Zeit für ein Update",
    body: "Diese Version der App wird nicht mehr unterstützt. Aktualisiere sie, um weiterzumachen.",
    bodyNoLink:
      "Diese Version der App wird nicht mehr unterstützt. Aktualisiere sie in deinem App Store, um weiterzumachen.",
    update: "Aktualisieren",
  },
  es: {
    title: "Hora de actualizar",
    body: "Esta versión de la app ya no es compatible. Actualízala para continuar.",
    bodyNoLink:
      "Esta versión de la app ya no es compatible. Actualízala desde tu tienda de apps para continuar.",
    update: "Actualizar",
  },
  pt: {
    title: "Hora de atualizar",
    body: "Esta versão da app já não é suportada. Atualiza-a para continuar.",
    bodyNoLink:
      "Esta versão da app já não é suportada. Atualiza-a na tua loja de apps para continuar.",
    update: "Atualizar",
  },
  ja: {
    title: "アップデートが必要です",
    body: "このバージョンのアプリはサポートが終了しました。引き続き使うにはアップデートしてください。",
    bodyNoLink:
      "このバージョンのアプリはサポートが終了しました。引き続き使うにはアプリストアからアップデートしてください。",
    update: "アップデート",
  },
  ar: {
    title: "حان وقت التحديث",
    body: "لم يعد هذا الإصدار من التطبيق مدعومًا. حدّثه للمتابعة.",
    bodyNoLink:
      "لم يعد هذا الإصدار من التطبيق مدعومًا. حدّثه من متجر التطبيقات للمتابعة.",
    update: "تحديث",
  },
}

/** The bar that offers a new version, by language. */
export const UPDATE_TEXTS = {
  en: { ready: "New version available", apply: "Update now" },
  it: { ready: "Nuova versione disponibile", apply: "Aggiorna ora" },
  fr: { ready: "Nouvelle version disponible", apply: "Mettre à jour" },
  de: { ready: "Neue Version verfügbar", apply: "Jetzt aktualisieren" },
  es: { ready: "Nueva versión disponible", apply: "Actualizar ahora" },
  pt: { ready: "Nova versão disponível", apply: "Atualizar agora" },
  ja: { ready: "新しいバージョンがあります", apply: "今すぐ更新" },
  ar: { ready: "يتوفر إصدار جديد", apply: "تحديث الآن" },
}

export const OFFLINE_TEXTS = {
  en: "You're offline",
  it: "Sei offline",
  fr: "Vous êtes hors ligne",
  de: "Du bist offline",
  es: "Estás sin conexión",
  pt: "Estás offline",
  ja: "オフラインです",
  ar: "أنت غير متصل بالإنترنت",
}
