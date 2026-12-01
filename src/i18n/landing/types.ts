/** Translatable landing copy (paths and asset URLs are applied in the builder). */
export type LandingStrings = {
  f6sAward: { alt: string };
  stickyAnnouncement: {
    full: string;
    short: string;
    cta: string;
    ctaAriaLabel: string;
  };
  navPositioningLine: string;
  navCaseStudiesCta: string;
  navRegisterCta: string;
  navDemoCta: string;
  landingMeta: { title: string; description: string };
  heroLead: string;
  heroOnlineGateway: {
    eyebrow: string;
    title: string;
    body: string;
    cta: string;
  };
  crossChain: {
    subtitle: string;
    title: string;
    tagline: string;
    imageAlt: string;
    stablecoins: string;
    footer: string;
  };
  foundingMerchant: {
    eyebrow: string;
    titleHtml: string;
    subhead: string;
    copy: string;
    maxSpots: number;
    benefits: string[];
    availabilityNote: string;
    updatesOptIn: string;
    cta: string;
    demoCta: string;
    useSlicePayCta: string;
    riskReducers: string[];
    trustCards: { value: string; label: string }[];
    calculator: {
      eyebrow: string;
      title: string;
      volumeLabel: string;
      traditionalLabel: string;
      sliceLabel: string;
      savingsLabel: string;
      disclaimer: string;
    };
    merchantFit: { title: string; body: string }[];
  };
  navLinks: { href: string; label: string; num: string }[];
  securitySection: {
    subtitle: string;
    titleLead: string;
    titleEm: string;
    lede: string;
    points: string[];
    reportLabel: string;
    downloadLabel: string;
  };
  heroSlides: {
    subtitle: string;
    titleHtml: string;
    text: string;
    cta: { label: string };
    bgAlt: string;
  }[];
  heroStats: {
    left: { label: string; value: string };
    right: { label: string; value: string };
  };
  heroUi: {
    eyebrow: string;
    alwaysOn: string;
    feeDisclaimer: string;
    openPortalCta: string;
    howItWorksCta: string;
    contactCta: string;
    slideAriaLabel: string;
  };
  marqueeItems: string[];
  platformPillars: { n: string; title: string; body: string }[];
  slicePaySection: {
    subtitle: string;
    title: string;
    text: string;
    cta: { label: string };
  };
  howSteps: {
    step: string;
    title: string;
    body: string;
    cta: { label: string; href: string };
  }[];
  mission: {
    subtitle: string;
    title: string;
    blocks: { title: string; body: string }[];
  };
  aboutSlicePay: {
    subtitle: string;
    title: string;
    text: string;
    bannerAlt: string;
  };
  team: {
    subtitle: string;
    tagline: string;
    members: { name: string; role: string; photoPosition: string }[];
  };
  partners: {
    subtitle: string;
    title: string;
    text: string;
  };
  maps: {
    subtitle: string;
    title: string;
    text: string;
    stats: { label: string; id: string }[];
  };
  gallery: { subtitle: string; title: string };
  galleryImages: { alt: string }[];
  communityCards: { subtitle: string; title: string; hrefKey: "businessSignup" | "employeeLogin" | "businessLogin" }[];
  businesses: {
    titleHtml: string;
    lede: string;
    cta: { label: string };
    rows: { n: string; t: string; d: string; tag: string }[];
  };
  roadmap: {
    phases: {
      state: string;
      chap: string;
      era: string;
      name: string;
      items: string[];
    }[];
  };
  footer: { address: string; copyright: string };
  footerUi: {
    seoBlurb: string;
    navigate: string;
    portals: string;
    developers: string;
    platform: string;
    businessSignup: string;
    businessLogin: string;
    employeeLogin: string;
    support: string;
    payWidgetGuide: string;
    payWidgetOverview: string;
    security: string;
    securityReport: string;
    embedTestPage: string;
    contact: string;
    missionVision: string;
    about: string;
    team: string;
    howItWorks: string;
    gallery: string;
    disclaimer: string;
    terms: string;
    privacy: string;
    builtForMerchants: string;
  };
  payWidgetSection: {
    subtitle: string;
    titleHtml: string;
    lede: string;
    cta: { label: string };
    features: { n: string; t: string; d: string; tag: string }[];
    panelTitle: string;
    statScript: string;
    statScriptSub: string;
    statFee: string;
    statFeeSub: string;
    statUsdc: string;
    statUsdcSub: string;
  };
  languageSwitcher: { label: string; selectLabel: string; ariaLabel: string };
};

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Array<infer U>
    ? Array<DeepPartial<U>>
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

export type LandingStringsOverride = DeepPartial<LandingStrings>;