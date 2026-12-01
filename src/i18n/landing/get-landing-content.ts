import { payWidgetSectionAnchor } from "@/content/pay-widget-content";
import { payWidgetSection as payWidgetSectionEn } from "@/content/pay-widget-content";
import type { MarketingLocale } from "@/i18n/marketing-locales";
import { localizeMarketingPath } from "@/i18n/localize-marketing-path";
import { defaultLandingStrings } from "./extract-en-strings";
import { mergeLandingStrings } from "./merge-strings";
import { overridesDe } from "./overrides/de";
import { overridesEs } from "./overrides/es";
import { overridesFr } from "./overrides/fr";
import { overridesAr } from "./overrides/ar";
import { overridesHa } from "./overrides/ha";
import { overridesHe } from "./overrides/he";
import { overridesHi } from "./overrides/hi";
import { overridesJa } from "./overrides/ja";
import { overridesPt } from "./overrides/pt";
import { overridesZhCn } from "./overrides/zh-cn";
import {
  aboutBanner,
  communityCardImages,
  crossChainImage,
  f6sAwardAssets,
  galleryImageSrcs,
  heroSlideBackgrounds,
  landingAssetPaths,
  partnerItems,
  socialLinks,
  supportedChainLogos,
  teamPhotos,
} from "./shared-assets";
import type { LandingStrings } from "./types";

const LOCALE_OVERRIDES: Partial<Record<MarketingLocale, LandingStrings>> = {
  "zh-cn": mergeLandingStrings(defaultLandingStrings, overridesZhCn),
  es: mergeLandingStrings(defaultLandingStrings, overridesEs),
  fr: mergeLandingStrings(defaultLandingStrings, overridesFr),
  de: mergeLandingStrings(defaultLandingStrings, overridesDe),
  pt: mergeLandingStrings(defaultLandingStrings, overridesPt),
  ja: mergeLandingStrings(defaultLandingStrings, overridesJa),
  ha: mergeLandingStrings(defaultLandingStrings, overridesHa),
  he: mergeLandingStrings(defaultLandingStrings, overridesHe),
  hi: mergeLandingStrings(defaultLandingStrings, overridesHi),
  ar: mergeLandingStrings(defaultLandingStrings, overridesAr),
};

function stringsForLocale(locale: MarketingLocale): LandingStrings {
  return LOCALE_OVERRIDES[locale] ?? defaultLandingStrings;
}

export function getLandingContent(locale: MarketingLocale) {
  const s = stringsForLocale(locale);
  const lp = (path: string) => localizeMarketingPath(locale, path);

  const portalPath = lp("/portal/");
  const businessDemoPath = lp("/business/demo/");
  const businessLoginPath = lp("/business/login/");
  const businessSignupPath = lp("/?founding-signup=1#founding-merchant");
  const employeeLoginPath = lp("/employee/login/");
  const termsPath = lp("/terms/");
  const privacyPath = lp("/privacy/");
  const securityReportPath = lp("/security/");
  const payWidgetGuidePath = lp("/website-pay-widget/");
  const contactPath = lp("/contact/");
  const caseStudiesPath = lp("/case-studies/");

  const hrefForCommunity = (key: (typeof s.communityCards)[0]["hrefKey"]) => {
    switch (key) {
      case "businessSignup":
        return businessSignupPath;
      case "employeeLogin":
        return employeeLoginPath;
      case "businessLogin":
        return businessLoginPath;
    }
  };

  return {
    locale,
    demoVideoPath: landingAssetPaths.demoVideo,
    portalPath,
    businessDemoPath,
    businessLoginPath,
    businessSignupPath,
    employeeLoginPath,
    termsPath,
    privacyPath,
    securityReportPath,
    securityReportPdfPath: landingAssetPaths.securityReportPdf,
    securityReportMarkdownPath: landingAssetPaths.securityReportMarkdown,
    payWidgetGuidePath,
    contactPath,
    caseStudiesPath,
    payWidgetSectionAnchor,

    f6sAward: {
      href: f6sAwardAssets.href,
      image: f6sAwardAssets.image,
      alt: s.f6sAward.alt,
    },
    stickyAnnouncement: s.stickyAnnouncement,
    navPositioningLine: s.navPositioningLine,
    navCaseStudiesCta: s.navCaseStudiesCta,
    navRegisterCta: s.navRegisterCta,
    navDemoCta: s.navDemoCta,
    landingMeta: s.landingMeta,
    heroLead: s.heroLead,
    heroOnlineGateway: {
      ...s.heroOnlineGateway,
      href: payWidgetSectionAnchor,
    },
    supportedChainLogos: [...supportedChainLogos],
    supportedChains: supportedChainLogos.map((c) => c.name),
    crossChain: {
      subtitle: s.crossChain.subtitle,
      title: s.crossChain.title,
      tagline: s.crossChain.tagline,
      image: crossChainImage,
      imageAlt: s.crossChain.imageAlt,
      stablecoins: s.crossChain.stablecoins,
      footer: s.crossChain.footer,
    },
    brandName: "SlicePay",
    brandMark: "SlicePay™",
    logo: landingAssetPaths.logo,
    social: { ...socialLinks },
    foundingMerchantHeroImage: landingAssetPaths.foundingMerchantHero,
    foundingMerchant: s.foundingMerchant,
    navLinks: s.navLinks.map((link) => ({
      ...link,
      href: link.href.startsWith("#") ? link.href : lp(link.href),
    })),
    securitySection: {
      ...s.securitySection,
      reportHref: securityReportPath,
      downloadHref: landingAssetPaths.securityReportPdf,
    },
    heroSlides: s.heroSlides.map((slide, i) => ({
      subtitle: slide.subtitle,
      titleHtml: slide.titleHtml,
      text: slide.text,
      cta: { label: slide.cta.label, href: portalPath },
      bg: heroSlideBackgrounds[i],
      bgAlt: slide.bgAlt,
    })),
    heroStats: s.heroStats,
    heroUi: s.heroUi,
    marqueeItems: [...s.marqueeItems],
    platformPillars: s.platformPillars,
    slicePaySection: {
      ...s.slicePaySection,
      cta: { label: s.slicePaySection.cta.label, href: portalPath },
    },
    howSteps: s.howSteps.map((step) => ({
      step: step.step,
      title: step.title,
      body: step.body,
      cta: {
        label: step.cta.label,
        href: step.cta.href.startsWith("#") ? step.cta.href : lp(step.cta.href),
      },
    })),
    mission: s.mission,
    aboutSlicePay: {
      subtitle: s.aboutSlicePay.subtitle,
      title: s.aboutSlicePay.title,
      text: s.aboutSlicePay.text,
      banner: aboutBanner,
      bannerAlt: s.aboutSlicePay.bannerAlt,
    },
    team: {
      subtitle: s.team.subtitle,
      tagline: s.team.tagline,
      members: s.team.members.map((member, i) => ({
        name: member.name,
        role: member.role,
        photo: teamPhotos[i].photo,
        photoPosition: member.photoPosition,
        linkedin: teamPhotos[i].linkedin,
      })),
    },
    partners: {
      subtitle: s.partners.subtitle,
      title: s.partners.title,
      text: s.partners.text,
      items: [...partnerItems],
    },
    maps: s.maps,
    gallery: s.gallery,
    galleryImages: s.galleryImages.map((img, i) => ({
      src: galleryImageSrcs[i],
      alt: img.alt,
    })),
    communityCards: s.communityCards.map((card, i) => ({
      href: hrefForCommunity(card.hrefKey),
      img: communityCardImages[i],
      subtitle: card.subtitle,
      title: card.title,
    })),
    businesses: {
      titleHtml: s.businesses.titleHtml,
      lede: s.businesses.lede,
      cta: { label: s.businesses.cta.label, href: businessSignupPath },
      rows: s.businesses.rows,
    },
    roadmap: s.roadmap,
    footer: s.footer,
    footerUi: s.footerUi,
    payWidgetSection: {
      subtitle: s.payWidgetSection.subtitle,
      titleHtml: s.payWidgetSection.titleHtml,
      lede: s.payWidgetSection.lede,
      cta: { label: s.payWidgetSection.cta.label, href: payWidgetGuidePath },
      features: s.payWidgetSection.features,
      panelTitle: s.payWidgetSection.panelTitle,
      stats: {
        script: { value: s.payWidgetSection.statScript, label: s.payWidgetSection.statScriptSub },
        fee: { value: s.payWidgetSection.statFee, label: s.payWidgetSection.statFeeSub },
        usdc: { value: s.payWidgetSection.statUsdc, label: s.payWidgetSection.statUsdcSub },
      },
      checkoutUrl: payWidgetSectionEn.checkoutUrl,
      embedUrl: payWidgetSectionEn.embedUrl,
      testPageUrl: payWidgetSectionEn.testPageUrl,
    },
    languageSwitcher: s.languageSwitcher,
  };
}

export type LandingContent = ReturnType<typeof getLandingContent>;