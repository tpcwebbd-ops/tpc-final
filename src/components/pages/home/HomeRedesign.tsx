/*
|-----------------------------------------
| setting up HomeRedesign.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 15 December, 2026
|-----------------------------------------
*/

"use client";

import { useEffect } from "react";

const base = "/homepage-redesign/";
const styles = ["style.scoped.css", "brand.scoped.css", "hero.scoped.css", "deck.scoped.css", "teaching.scoped.css", "journey.scoped.css"];
const scripts = ["content.js", "main.js", "deck.js", "teaching.js", "journey.js", "smooth.js"];

export default function HomeRedesign({ markup }: { markup: string }) {
  useEffect(() => {
    let disposed = false;
    const elements: HTMLElement[] = [];
    document.body.classList.add("front");
    document.body.id = "home";
    document.body.dataset.route = "";
    const home = document.querySelector<HTMLElement>(".home-redesign");
    const menu = document.querySelector<HTMLElement>("[data-site-menu]");
    const banner = document.querySelector<HTMLElement>("[data-site-banner]");
    const measureChrome = () => {
      if (!home) return;
      const menuHeight = menu?.getBoundingClientRect().height ?? 0;
      const bannerContent = banner?.firstElementChild as HTMLElement | null;
      const bannerHeight = bannerContent?.getBoundingClientRect().height ?? 0;
      const bars = `${menuHeight + bannerHeight}px`;
      const menuSize = `${menuHeight}px`;
      if (home.style.getPropertyValue("--bars") === bars && home.style.getPropertyValue("--site-menu-height") === menuSize) return;
      home.style.setProperty("--bars", bars);
      home.style.setProperty("--site-menu-height", menuSize);
      window.dispatchEvent(new Event("resize"));
    };
    const chromeObserver = new ResizeObserver(measureChrome);
    if (menu) chromeObserver.observe(menu);
    if (banner?.firstElementChild) chromeObserver.observe(banner.firstElementChild);
    measureChrome();
    for (const name of styles) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = base + name;
      document.head.appendChild(link);
      elements.push(link);
    }

    // The supplied design uses document-wide scripts. Load them in order after
    // hydration, and use document navigation when leaving this page so their
    // listeners and animation loops cannot leak into other application routes.
    const load = (index: number) => {
      if (disposed || index === scripts.length) return;
      const script = document.createElement("script");
      script.src = base + scripts[index];
      script.onload = () => load(index + 1);
      document.body.appendChild(script);
      elements.push(script);
    };
    const timer = window.setTimeout(() => load(0), 0);
    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      event.preventDefault();
      location.assign(url.href);
    };
    document.addEventListener("click", navigate, true);
    const reloadOnHistoryNavigation = () => {
      if (location.pathname !== "/") location.reload();
    };
    window.addEventListener("popstate", reloadOnHistoryNavigation);
    return () => {
      disposed = true;
      chromeObserver.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("click", navigate, true);
      window.removeEventListener("popstate", reloadOnHistoryNavigation);
      elements.forEach((element) => element.remove());
      document.body.classList.remove("front");
      document.body.removeAttribute("id");
      delete document.body.dataset.route;
    };
  }, []);

  return <div className="home-redesign" dangerouslySetInnerHTML={{ __html: markup }} />;
}
