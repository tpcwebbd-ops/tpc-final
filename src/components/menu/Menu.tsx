/*
|-----------------------------------------
| setting up Menu.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 14 August 2026
|-----------------------------------------
*/

import { menuCollection } from "@/lib/models/site-settings";
import { defaults, ids, serializeMenu, type MenuRecord } from "@/lib/services/menu";

import MenuClient from "./MenuClient";

export async function Menu() {
  const menus = menuCollection<MenuRecord>();
  const saved =
    (await menus.findOne(
      { variant: { $in: ids }, "data.isVisible": true },
      { sort: { position: 1, updatedAt: -1 } },
    )) ?? (await menus.findOne({ key: "site" }));
  const data = saved ? serializeMenu(saved).data : defaults["menu-1"];
  if (!data.isVisible) return null;
  return <MenuClient data={data} />;
}
