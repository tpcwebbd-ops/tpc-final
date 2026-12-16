/*
|-----------------------------------------
| setting up Mutation.tsx for the App
|-----------------------------------------
*/

import type { MenuData } from "../menu-1/data";

import { defaultData } from "./data";

type MenuPatch = Partial<Omit<MenuData, "button" | "mobile">> & {
  button?: Partial<MenuData["button"]>;
  mobile?: Partial<MenuData["mobile"]>;
};

export const mutateMenuThree = (data: MenuData, patch: MenuPatch): MenuData => ({
  ...data,
  ...patch,
  variant: "menu-3",
  button: { ...data.button, ...patch.button },
  mobile: { ...data.mobile, ...patch.mobile },
});

// Upgrade the old templates before editing. Saving the current link style
// keeps subsequent edits from being mistaken for an old template.
export function resolveMenuThree(data: MenuData): MenuData {
  const layout = data.layout as { linkStyle?: string } | undefined;
  if (layout?.linkStyle !== "pill") {
    // Saved copies retain template IDs. Links added in the editor have their own IDs.
    const links = data.links.filter(
      (link) =>
        !(link.id === "faq" && link.url === "/#faq" && link.label === "FAQ") &&
        !(link.id === "login" && link.url === "/login" && link.label === "Login"),
    );
    if (links.length === data.links.length) return data;
    return { ...data, links: links.map((link, position) => ({ ...link, position })) };
  }

  const paths = data.links.map((link) => link.url).join("|");
  const dashboard = paths === "/|/dashboard|/contact" && data.button.url === "/dashboard/my-course";
  const original =
    paths === "/|/ielts-preparation|/kids-spoken-english|/contact-us" && data.button.label === "Free Consultation";
  if ((!dashboard && !original) || data.links.some((link) => !link.visible)) return data;

  return mutateMenuThree(data, {
    layout: { ...layout, linkStyle: "underline" },
    links: defaultData.links,
    button: { ...defaultData.button, visible: data.button.visible !== false },
    background: data.background === "#ffffff" ? defaultData.background : data.background,
    foreground: data.foreground === "#334155" ? defaultData.foreground : data.foreground,
    accent: data.accent === "#fbbf24" ? defaultData.accent : data.accent,
    fontFamily: data.fontFamily === "inherit" ? defaultData.fontFamily : data.fontFamily,
    brandFontFamily: data.brandFontFamily === "inherit" ? defaultData.brandFontFamily : data.brandFontFamily,
  });
}
