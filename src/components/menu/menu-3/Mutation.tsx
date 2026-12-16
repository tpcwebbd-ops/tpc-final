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

// Older records contain a complete copy of the template, so changing defaultData
// alone cannot update them. Only adapt the original link sets at render time.
export function resolveMenuThree(data: MenuData): MenuData {
  const layout = data.layout as { linkStyle?: string } | undefined;
  if (layout?.linkStyle !== "pill") return data;

  const paths = data.links.map((link) => link.url).join("|");
  const dashboard = paths === "/|/dashboard|/contact" && data.button.url === "/dashboard/my-course";
  const original =
    paths === "/|/ielts-preparation|/kids-spoken-english|/contact-us" && data.button.label === "Free Consultation";
  if ((!dashboard && !original) || data.links.some((link) => !link.visible)) return data;

  const links = defaultData.links.map((link) => {
    if (!dashboard || link.id !== "login") return link;
    return {
      ...data.links[1],
      position: link.position,
      children: [{ id: "my-courses", label: "My Courses", url: data.button.url, visible: true, position: 0 }],
    };
  });

  return mutateMenuThree(data, {
    links,
    button: data.button.visible === false ? data.button : defaultData.button,
    background: data.background === "#ffffff" ? defaultData.background : data.background,
    foreground: data.foreground === "#334155" ? defaultData.foreground : data.foreground,
    accent: data.accent === "#fbbf24" ? defaultData.accent : data.accent,
    fontFamily: data.fontFamily === "inherit" ? defaultData.fontFamily : data.fontFamily,
    brandFontFamily: data.brandFontFamily === "inherit" ? defaultData.brandFontFamily : data.brandFontFamily,
  });
}
