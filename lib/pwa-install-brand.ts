import { bigPixInstallIcons } from "@/lib/pwa-install-icons";

export type InstallBrand = {
  name: string;
  tagline?: string;
  iconUrl?: string;
  logoUrl?: string;
  installUrl?: string;
  themeColor: string;
  backgroundColor: string;
  actionBackground?: string;
  actionInsetShadow?: string;
  actionTextColor?: string;
  instructionsBackground?: string;
  stepBackground?: string;
  stepTileBackground?: string;
  stepTileShadow?: string;
};

export const installBrandByDomain: Readonly<Record<string, Partial<Omit<InstallBrand, "installUrl">>>> = {
  "pwa.app-bigpix.com": {
    name: "BigPix",
    tagline: "Seu bingo, a qualquer hora, em qualquer lugar.",
    iconUrl: bigPixInstallIcons.icon192,
    logoUrl: "/pwa/bigpix-blue-logo.png",
    themeColor: "#0759DB",
    backgroundColor: "#F0F4FA",
    actionBackground: "linear-gradient(180deg, #0759DB 0%, #0648AF 69%, #061946 100%)",
    actionInsetShadow: "inset 0 1px 0 #00B8F4",
    actionTextColor: "#fff",
    instructionsBackground: "linear-gradient(120deg, #F0F4FA 0%, #F0F4FA 50%, #E5EDF8 100%)",
    stepBackground: "linear-gradient(135deg, #0759DB, #061946)",
    stepTileBackground: "linear-gradient(145deg, #F0F4FA, #fff)",
    stepTileShadow: "0 3px 5px #0759DB30",
  },
};
