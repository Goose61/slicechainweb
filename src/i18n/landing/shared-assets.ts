const A = "/landing-assets/images";
const V = "/landing-assets/videos";

export const landingAssetPaths = {
  demoVideo: `${V}/slicepay-demo.mp4`,
  foundingMerchantHero: `${A}/slicepay-merchant-hero.webp`,
  logo: `${A}/pizza/pizzaimages/main_logo.webp`,
  securityReportPdf: "/slicepay-gateway-security-recheck.pdf",
  securityReportMarkdown: "/security.md",
} as const;

export const f6sAwardAssets = {
  href: "https://www.f6s.com/slicechain-holdings-inc",
  image: `${A}/f6s-badge.png`,
} as const;

export const socialLinks = {
  telegram: "https://t.me/+PrL-wbxrW39kODBk",
  linkedin: "https://www.linkedin.com/company/slicepay-io",
  twitter: "https://x.com/slice__pay",
  emailUser: "slicepay",
  emailDomain: "slicechain.io",
  email: "mailto:slicepay@slicechain.io",
  emailDisplay: "slicepay@slicechain.io",
} as const;

export const supportedChainLogos = [
  { name: "Ethereum", logo: `${A}/chains/ethereum.png` },
  { name: "Solana", logo: `${A}/chains/solana.png` },
  { name: "Monad", logo: `${A}/chains/monad.png` },
  { name: "Stellar", logo: `${A}/chains/stellar.png` },
  { name: "Polygon", logo: `${A}/chains/polygon.png` },
  { name: "Avalanche", logo: `${A}/chains/avalanche.png` },
  { name: "Arbitrum", logo: `${A}/chains/arbitrum.png` },
  { name: "Base", logo: `${A}/chains/base.png` },
  { name: "Optimism", logo: `${A}/chains/optimism.png` },
  { name: "HyperEVM", logo: `${A}/chains/hyperevm.png` },
  { name: "BNB Chain", logo: `${A}/chains/bnb.png` },
  { name: "Linea", logo: `${A}/chains/linea.png` },
] as const;

export const crossChainImage = `${A}/multi-chain.jpg`;

export const aboutBanner = `${A}/about-banner.webp`;

export const teamPhotos = [
  { photo: `${A}/ab-headshot.jpg`, linkedin: "https://www.linkedin.com/in/aseemmba" },
  { photo: `${A}/gustav-headshot.jpg`, linkedin: "https://www.linkedin.com/in/gustav-eigenhuis-b28a712a9" },
] as const;

export const partnerItems = [
  { href: "https://www.instagram.com/tastee_pizza1982/?hl=en", img: `${A}/pizza/partners/87223338_205483950838711_1360256017119576064_n.jpg`, alt: "Tastee Pizza" },
  { href: "https://m.facebook.com/JJs.Best.Pizza.Wyandotte/", img: `${A}/pizza/partners/492551658_1237382775056532_8825129307267605937_n.jpg`, alt: "JJ's Best Pizza" },
  { href: "https://haledonpizza.com/", img: `${A}/pizza/partners/logo.png`, alt: "Haledon Pizza" },
  { href: "https://www.rocknthegrill.com/", img: `${A}/pizza/partners/rocknthegrillh.png`, alt: "Rock'n The Grill" },
  { href: "https://www.dominos.com/", img: `${A}/pizza/partners/dominos_social_logo.jpg`, alt: "Domino's Pizza" },
] as const;

export const galleryImageSrcs = [
  `${A}/bft.jpg`,
  `${A}/blockfest1.jpg`,
  `${A}/blockfest2.jpg`,
  `${A}/steve.jpg`,
  `${A}/xeus.jpg`,
  `${A}/stablecon.jpg`,
  `${A}/blockchain_conf.jpg`,
  `${A}/slicepay_showcase.jpg`,
  `${A}/stablecoin_summit.jpg`,
  `${A}/pizza/campaign-gallery/photo_2026-07-30_22-02-38.jpg`,
] as const;

export const communityCardImages = [
  `${A}/event-1.jpg`,
  `${A}/event-2.jpg`,
  `${A}/photo_2025-08-05_18-45-59.jpg`,
  `${A}/photo_2025-08-05_18-45-58.jpg`,
] as const;

export const heroSlideBackgrounds = [
  `${A}/hero-slider-1.jpg`,
  `${A}/hero-slider-2.jpg`,
  `${A}/hero-slider-3.jpg`,
] as const;