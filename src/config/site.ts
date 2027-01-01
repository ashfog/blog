import rawConfig from "../../site.config.json";

export type PublisherType = "person" | "organization";
export type ColorMode = "system" | "light" | "dark";
type NavigationLink = { label: string; href: string };

export interface SiteConfig {
  $schema: string;
  site: {
    name: string;
    shortName: string;
    headerLabel: string;
    tagline: string;
    description: string;
    url: string;
    language: string;
    locale: string;
    timezone: string;
  };
  publisher: {
    type: PublisherType;
    name: string;
    displayName: string;
    email: string;
    showEmail: boolean;
  };
  articleAuthor: {
    name: string;
  };
  branding: {
    mark: string;
    markDark: string;
    favicon: string;
  };
  theme: {
    id: "ashfog-playroom";
    defaultColorMode: ColorMode;
    allowColorModeToggle: boolean;
    accentColor: string;
    accentColorDark: string;
  };
  navigation: NavigationLink[];
  playroomChinese?: {
    headerLabel: string;
    tagline: string;
    description: string;
    navigation: NavigationLink[];
  };
  social: {
    github: string;
    x: string;
    youtube: string;
  };
}

export const siteConfig = rawConfig as SiteConfig;
export const siteUrl = new URL(siteConfig.site.url);
export const ogLocale = siteConfig.site.locale.replaceAll("-", "_");
export const colorModeStorageKey = "publishing-workbench-color-mode";

const rtlLanguages = new Set(["ar", "arc", "ckb", "dv", "fa", "he", "ku", "nqo", "ps", "sd", "ug", "ur", "yi"]);
const rtlScripts = new Set(["Adlm", "Arab", "Hebr", "Mand", "Nkoo", "Rohg", "Syrc", "Thaa"]);

export function directionForLanguage(language: string) {
  try {
    const locale = new Intl.Locale(language);
    const withTextInfo = locale as Intl.Locale & { getTextInfo?: () => { direction?: string } };
    const detected = withTextInfo.getTextInfo?.().direction;
    if (detected === "rtl" || detected === "ltr") return detected;
    const script = locale.script ?? locale.maximize().script;
    if (script) return rtlScripts.has(script) ? "rtl" : "ltr";
    return rtlLanguages.has(locale.language) ? "rtl" : "ltr";
  } catch {
    return rtlLanguages.has(language.toLowerCase().split("-")[0]) ? "rtl" : "ltr";
  }
}


// Cloudflare Pages serves directory HTML at its trailing-slash URL.
export function pageUrl(value: string, origin: URL = siteUrl) {
  const result = new URL(value, origin);
  if (result.origin === origin.origin && !result.pathname.endsWith("/") && !/\.[a-z0-9]+$/i.test(result.pathname)) {
    result.pathname += "/";
  }
  return result;
}
