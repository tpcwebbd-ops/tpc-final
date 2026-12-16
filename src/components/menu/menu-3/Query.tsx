/*
|-----------------------------------------
| setting up Query.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: TestPrep Center, August, 2026
|-----------------------------------------
*/
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";

import { Icon, iconMap } from "@/components/all-icons/all-icons";
import CroppedLogo from "@/components/menu/CroppedLogo";
import type { MenuButton, MenuData, MenuLink } from "@/components/menu/menu-1/data";
import { normalizeSearchQuery, useSiteSearch } from "@/components/search/use-site-search";

import { courseLinks, defaultData, demoUrl } from "./data";

const borderClass: Record<NonNullable<MenuButton["border"]>, string> = {
  none: "border-0",
  xs: "border",
  sm: "border",
  md: "border-2",
  xl: "border-4",
};
const radiusClass: Record<MenuButton["radius"], string> = {
  none: "rounded-none",
  xs: "rounded-sm",
  sm: "rounded",
  md: "rounded-md",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};
const imageRadiusClass = {
  none: "rounded-none",
  xs: "rounded-xs",
  sm: "rounded-sm",
  md: "rounded-md",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};

// Use the existing home dialogs so the course, comparison and admission flows
// all share the same state, focus handling and form validation.
function openHomeDialog(url: string) {
  const course = courseLinks.find((link) => link.url === url);
  const selector = course
    ? `#programs button[data-course="${course.id}"]`
    : url === demoUrl
      ? '#contact button[data-admission="demo"]'
      : null;
  const trigger = selector && document.querySelector<HTMLButtonElement>(selector);
  if (!trigger) return false;
  trigger.click();
  return true;
}

function useActiveLink(links: MenuLink[], pathname: string) {
  const [active, setActive] = useState("/");

  useEffect(() => {
    if (pathname !== "/") return;
    openHomeDialog("/" + window.location.hash);
    const sections = links.filter((link) => link.visible && link.url.startsWith("/#"));
    function update() {
      let current = "/";
      let closest = -Infinity;
      for (const link of sections) {
        const top = document.getElementById(link.url.slice(2))?.getBoundingClientRect().top;
        if (top !== undefined && top <= window.innerHeight * 0.35 && top > closest) {
          current = link.url;
          closest = top;
        }
      }
      setActive(current);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname, links]);

  return pathname === "/" ? active : pathname;
}

export default function MenuThreeQuery({
  data,
  pending,
  staticPreview = false,
}: {
  data: MenuData;
  pending: boolean;
  staticPreview?: boolean;
}) {
  const { button, mobile } = data;
  const pathname = usePathname();
  const active = useActiveLink(data.links, pathname);
  const header = useRef<HTMLElement>(null);
  const id = useId();
  const [panel, setPanel] = useState<"search" | "mobile" | null>(null);
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const search = useSiteSearch(query, panel === "search", 6);
  const links = data.links.filter((item) => item.visible);
  const mobileLinks = mobile.enabled ? mobile.links.filter((item) => item.visible) : links;
  const hideOnScroll = data.hideOnScroll === true && !staticPreview;
  const position = staticPreview
    ? "relative"
    : data.position === "scroll"
      ? hideOnScroll
        ? "sticky"
        : "relative"
      : data.position;
  const hasPanel = panel !== null || openItemId !== null;

  const close = useCallback(() => {
    setOpenItemId(null);
    setPanel(null);
    setQuery("");
  }, []);

  useEffect(() => {
    const menu = header.current;
    if (!hideOnScroll || !menu) return;

    // Ignore elastic overscroll at both ends of the page on touch screens.
    function scrollPosition() {
      const bottom = document.documentElement.scrollHeight - window.innerHeight;
      return Math.max(0, Math.min(window.scrollY, bottom));
    }
    let previous = scrollPosition();
    const onScroll = () => {
      const current = scrollPosition();
      if (current === previous) return;
      const hide = current > previous;
      previous = current;
      if (menu.hasAttribute("data-scroll-hidden") === hide) return;
      if (hide) close();
      menu.toggleAttribute("data-scroll-hidden", hide);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      menu.removeAttribute("data-scroll-hidden");
    };
  }, [close, hideOnScroll, pathname]);

  useEffect(() => {
    if (!hasPanel) return;
    function dismiss(event: Event) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [close, hasPanel]);

  const demo = button.url === demoUrl && button.label === defaultData.button.label;
  return (
    <header
      ref={header}
      data-site-menu
      className="@container z-50 w-full border-b border-[#ecc4bf90] shadow-[0_2px_13px_#75321405] backdrop-blur-lg transition-[translate,opacity] duration-200 ease-out data-[scroll-hidden]:pointer-events-none data-[scroll-hidden]:-translate-y-full data-[scroll-hidden]:opacity-0 motion-reduce:transition-none"
      onFocusCapture={(event) => event.currentTarget.removeAttribute("data-scroll-hidden")}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !hasPanel) return;
        header.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
        close();
      }}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) close();
      }}
      style={
        {
          ...logoSpacingStyle(data),
          "--menu-font-size": `${data.fontSize}px`,
          "--menu-accent": data.accent,
          background: rgba(data.background, data.transparency),
          color: data.foreground,
          fontFamily: data.fontFamily,
          position,
          top: position === "relative" ? undefined : 0,
        } as CSSProperties
      }
    >
      <div className="mx-auto flex min-h-[clamp(3.5rem,4.38vw,4.05rem)] w-[94%] max-w-[86rem] items-center justify-between gap-2 @min-[1100px]:w-[92%]">
        {(data.showLogo && data.logoUrl) || data.showBrand ? (
          <Link
            className="flex min-w-0 items-center gap-1 px-[var(--logo-padding-x-mobile)] py-[var(--logo-padding-y-mobile)] mx-[var(--logo-margin-x-mobile)] my-[var(--logo-margin-y-mobile)] md:px-[var(--logo-padding-x-desktop)] md:py-[var(--logo-padding-y-desktop)] md:mx-[var(--logo-margin-x-desktop)] md:my-[var(--logo-margin-y-desktop)]"
            href="/"
          >
            {data.showLogo && data.logoUrl ? (
              <span className="flex h-12 min-w-0 items-center overflow-hidden mix-blend-multiply">
                <CroppedLogo
                  data={data}
                  heightClassName={
                    data.logoUrl === defaultData.logoUrl && data.logoAspect === "full"
                      ? "h-20 @min-[1100px]:h-24"
                      : "h-9 @min-[1100px]:h-11"
                  }
                />
              </span>
            ) : null}
            {data.showBrand ? (
              <span
                className="truncate font-bold leading-tight tracking-tight"
                style={{ color: data.brandColor, fontFamily: data.brandFontFamily, fontSize: data.brandFontSize }}
              >
                {data.brand}
              </span>
            ) : null}
          </Link>
        ) : null}

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-[clamp(.75rem,1.55vw,1.5rem)] @min-[840px]:flex @min-[1100px]:gap-[clamp(1.25rem,2.2vw,2.5rem)]"
        >
          {links.map((item, index) => {
            const children = item.children?.filter((child) => child.visible) ?? [];
            const isOpen = openItemId === item.id;
            const current = active === item.url;
            const dropdownId = `${id}-links-${index}`;
            return (
              <div
                className="relative"
                key={item.id}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse" && !panel && children.length) setOpenItemId(item.id);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse") setOpenItemId(null);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setOpenItemId(null);
                }}
              >
                <div
                  className={`flex items-center whitespace-nowrap font-bold tracking-[-.015em] transition-colors hover:text-[var(--menu-accent)] ${current || isOpen ? "text-[var(--menu-accent)]" : ""}`}
                >
                  <Link
                    aria-current={current ? (item.url.startsWith("/#") ? "location" : "page") : undefined}
                    className="relative flex items-center gap-1.5 py-4 text-[length:var(--menu-font-size)] leading-5 after:absolute after:inset-x-0 after:bottom-2 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-current after:transition-transform hover:after:scale-x-100 aria-[current]:after:scale-x-100"
                    href={item.url}
                  >
                    <MenuLinkVisual item={item} size="main" />
                    {item.label}
                  </Link>
                  {children.length ? (
                    <button
                      type="button"
                      className="grid h-10 w-5 cursor-pointer place-items-center"
                      aria-expanded={isOpen}
                      aria-controls={dropdownId}
                      aria-label={`${item.label} submenu`}
                      onClick={() => {
                        close();
                        setOpenItemId(isOpen ? null : item.id);
                      }}
                    >
                      <Icon
                        name="ChevronDown"
                        className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  ) : null}
                </div>
                {isOpen ? (
                  <div
                    id={dropdownId}
                    className={`absolute top-full z-10 max-h-[70dvh] w-80 overflow-auto rounded-2xl border border-[#efc9c3] bg-[#fffdfc] p-2 shadow-[0_14px_30px_-10px_#75321440] ${index >= links.length / 2 ? "-right-4" : "-left-4"}`}
                  >
                    {children.map((child) => (
                      <DropdownCard item={child} key={child.id} />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 @min-[450px]:gap-3">
          <button
            aria-controls={`${id}-search`}
            aria-expanded={panel === "search"}
            aria-label={panel === "search" ? "Close search" : "Open search"}
            className="grid size-9 cursor-pointer place-items-center rounded-full border border-[#f1c8c3] bg-linear-to-br from-[#fffdfa] to-[#ffede9] transition hover:text-[var(--menu-accent)]"
            onClick={() => {
              close();
              if (panel !== "search") setPanel("search");
            }}
            type="button"
          >
            <Icon name={panel === "search" ? "X" : "Search"} className="size-[18px]" />
          </button>
          {pending ? (
            <span className="h-9 w-20 animate-pulse rounded-full bg-[#ffede9]" />
          ) : button.visible !== false ? (
            <Link
              className={`menu-action-button inline-flex max-w-[40cqw] items-center gap-1.5 text-sm font-bold leading-5 transition hover:brightness-105 @min-[840px]:max-w-[18cqw] @min-[1100px]:max-w-[22cqw] ${borderClass[button.border ?? "none"]} ${radiusClass[button.radius]}`}
              href={button.url}
              onNavigate={(event) => {
                if (openHomeDialog(button.url)) event.preventDefault();
              }}
              style={{
                ...buttonSpacingStyle(button),
                background: button.transparentBackground
                  ? rgba(button.background, button.transparency)
                  : button.background === defaultData.button.background
                    ? "linear-gradient(165deg,#fa4139 -15%,#e91b25 48%,#c30c24)"
                    : button.background,
                boxShadow: demo
                  ? "0 4px 9px #a00b201a, inset 0 1px 1px #ffe7e65c, inset 0 -1px 2px #9c00102b"
                  : undefined,
                borderColor: button.foreground,
                color: button.foreground,
              }}
            >
              {button.showIcon && button.icon ? (
                <Icon name={button.icon} className="hidden size-4 shrink-0 @min-[400px]:block" />
              ) : null}
              {demo ? <span className="@min-[1100px]:hidden">Free Demo</span> : null}
              <span className={demo ? "hidden @min-[1100px]:inline" : "truncate"}>{button.label}</span>
            </Link>
          ) : null}
          <button
            aria-controls={`${id}-mobile`}
            aria-expanded={panel === "mobile"}
            aria-label={panel === "mobile" ? "Close mobile menu" : "Open mobile menu"}
            className="grid size-9 cursor-pointer place-items-center rounded-full text-[var(--menu-accent)] hover:bg-[#ffede9] @min-[840px]:hidden"
            onClick={() => {
              close();
              if (panel !== "mobile") setPanel("mobile");
            }}
            type="button"
          >
            <Icon name={panel === "mobile" ? "X" : "Menu"} className="size-5" />
          </button>
        </div>
      </div>

      {panel === "search" ? (
        <MenuSearchPanel
          accent={data.accent}
          id={`${id}-search`}
          onClear={() => setQuery("")}
          onQueryChange={setQuery}
          query={query}
          search={search}
        />
      ) : null}

      {panel === "mobile" ? (
        <nav
          id={`${id}-mobile`}
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full grid max-h-[75dvh] gap-1 overflow-auto border-y border-[#efc9c3] bg-[inherit] px-[4%] py-3 shadow-lg @min-[840px]:hidden"
        >
          {mobileLinks
            .slice(0, mobile.enabled && mobile.layout === "flex" ? (mobile.flexItems ?? 4) : undefined)
            .map((item) => (
              <MobileLink
                align={mobile.enabled && mobile.layout === "flex" ? (mobile.flexTextAlign ?? "center") : undefined}
                item={item}
                key={item.id}
              />
            ))}
        </nav>
      ) : null}
    </header>
  );
}

function MenuSearchPanel({
  accent,
  id,
  onClear,
  onQueryChange,
  query,
  search,
}: {
  accent: string;
  id: string;
  onClear: () => void;
  onQueryChange: (query: string) => void;
  query: string;
  search: ReturnType<typeof useSiteSearch>;
}) {
  const hasSearchQuery = query.trim().length >= 3;
  return (
    <section
      aria-label="Site search"
      className="absolute inset-x-0 top-full z-20 max-h-[70dvh] overflow-auto border-b border-[#efc9c3] bg-white px-4 py-3 shadow-[0_14px_24px_rgba(15,23,42,0.06)]"
      id={id}
      role="search"
    >
      <div className="mx-auto w-full max-w-2xl">
        <form
          action="/search"
          className="flex items-center gap-2 rounded-full focus-within:ring-2 focus-within:ring-[var(--menu-accent)] border border-[#efc9c3] bg-[#fffaf7] p-1.5"
        >
          <span className="pl-2">
            <Icon name="Search" />
          </span>
          <label className="sr-only" htmlFor={`${id}-input`}>
            Search site
          </label>
          <input
            autoFocus
            className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-slate-400"
            id={`${id}-input`}
            onChange={(event) => onQueryChange(event.target.value)}
            name="q"
            required
            minLength={3}
            placeholder="Search courses and pages"
            type="text"
            value={query}
          />
          {query ? (
            <button
              aria-label="Clear search text"
              className="grid size-8 shrink-0 place-items-center rounded-md transition hover:bg-slate-200"
              onClick={onClear}
              style={{ color: accent }}
              type="button"
            >
              <Icon name="X" />
            </button>
          ) : null}
        </form>
        {hasSearchQuery ? <MenuSearchResults query={query} search={search} /> : null}
      </div>
    </section>
  );
}

function MenuSearchResults({ query, search }: { query: string; search: ReturnType<typeof useSiteSearch> }) {
  const normalizedQuery = normalizeSearchQuery(query);
  const destination = `/search?q=${encodeURIComponent(normalizedQuery)}`;
  return (
    <div className="mt-2 rounded-lg border border-[#efc9c3] bg-white p-2 text-sm text-slate-700 shadow-sm">
      {search.isLoading ? <p className="px-2 py-1.5">Searching…</p> : null}
      {!search.isLoading && search.error ? <p className="px-2 py-1.5 text-red-700">{search.error}</p> : null}
      {!search.isLoading && !search.error && !search.items.length ? (
        <p className="px-2 py-1.5 text-slate-500">No results found.</p>
      ) : null}
      {!search.isLoading && !search.error
        ? search.items.slice(0, 6).map((item) => (
            <Link
              className="block rounded-md px-2 py-2 transition hover:bg-[#fff0eb]"
              href={
                item.scope === "page"
                  ? `/search/result?page=${encodeURIComponent(item.pageId)}&scope=page&q=${encodeURIComponent(normalizedQuery)}`
                  : `/search/result?page=${encodeURIComponent(item.pageId)}&block=${encodeURIComponent(item.blockId ?? "")}&q=${encodeURIComponent(normalizedQuery)}`
              }
              key={item.id}
            >
              <span className="block font-medium text-slate-900">{item.pageTitle}</span>
              <span className="block truncate text-xs text-slate-500">{item.excerpt}</span>
            </Link>
          ))
        : null}
      {!search.isLoading && !search.error && search.total > 6 ? (
        <Link
          className="mt-1 block rounded-md bg-[#fff0eb] px-3 py-2 text-center font-medium hover:bg-slate-200"
          href={destination}
        >
          Search Page
        </Link>
      ) : null}
    </div>
  );
}

function DropdownCard({ item }: { item: MenuLink }) {
  const children = item.children?.filter((child) => child.visible) ?? [];
  return (
    <div>
      <Link
        className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-[#fff0eb] hover:text-[var(--menu-accent)] ${item.id === "all-courses" ? "font-bold text-[var(--menu-accent)]" : "font-medium"}`}
        href={item.url}
        onNavigate={(event) => {
          if (openHomeDialog(item.url)) event.preventDefault();
        }}
      >
        <MenuLinkVisual item={item} size="card" />
        {item.label}
      </Link>
      {children.length ? (
        <div className="ml-5 border-l border-[#efc9c3] pl-1">
          {children.map((child) => (
            <DropdownCard item={child} key={child.id} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MobileLink({ item, align }: { item: MenuLink; align?: "left" | "center" | "right" }) {
  const [open, setOpen] = useState(false);
  const children = item.children?.filter((child) => child.visible) ?? [];
  const hasChildren = children.length > 0;
  const alignment = align
    ? { left: "justify-start text-left", center: "justify-center text-center", right: "justify-end text-right" }[align]
    : "justify-start text-left";
  return (
    <div className="w-full">
      <div className="flex w-full items-center rounded-lg font-bold">
        <Link
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-3 text-sm transition-colors hover:bg-[#fff0eb] hover:text-[var(--menu-accent)] ${alignment}`}
          href={item.url}
          onNavigate={(event) => {
            if (openHomeDialog(item.url)) event.preventDefault();
          }}
        >
          <MenuLinkVisual item={item} size="sub" />
          <span className="min-w-0 truncate">{item.label}</span>
        </Link>
        {hasChildren ? (
          <button
            aria-expanded={open}
            aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`}
            className="grid size-10 shrink-0 place-items-center rounded-lg text-[var(--menu-accent)] transition-colors hover:bg-[#fff0eb] hover:text-[var(--menu-accent)]"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            <Icon name={open ? "ChevronDown" : "ChevronRight"} />
          </button>
        ) : null}
      </div>
      {hasChildren ? (
        <div
          inert={!open}
          className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out ${open ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="ml-3 border-l border-[#efc9c3] pl-2 pt-1">
              {children.map((child) => (
                <MobileLink item={child} key={child.id} />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MenuLinkVisual({ item, size }: { item: MenuLink; size: "main" | "card" | "sub" }) {
  const dimensions = {
    main:
      item.imageCrop === "16:9"
        ? { className: "h-4 w-7", height: 16, width: 28 }
        : { className: "size-4", height: 16, width: 16 },
    card:
      item.imageCrop === "16:9"
        ? { className: "h-6 w-10", height: 24, width: 40 }
        : { className: "size-6", height: 24, width: 24 },
    sub:
      item.imageCrop === "16:9"
        ? { className: "h-4 w-7", height: 16, width: 28 }
        : { className: "size-4", height: 16, width: 16 },
  }[size];
  if (item.showImage && item.imageUrl)
    return (
      <Image
        alt=""
        className={`shrink-0 ${dimensions.className} ${item.imageCrop === "full" ? "object-contain" : "object-cover"} ${imageRadiusClass[item.imageRadius ?? "none"]}`}
        height={dimensions.height}
        src={item.imageUrl}
        width={dimensions.width}
      />
    );
  if (item.showIcon && item.icon && iconMap[item.icon])
    return (
      <span className="grid shrink-0 place-items-center">
        <Icon name={item.icon} />
      </span>
    );
  return null;
}

function rgba(color: string, opacity: number) {
  const hex = color.replace("#", "");
  if (hex.length !== 6) return color;
  const value = Number.parseInt(hex, 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity / 100})`;
}
function logoSpacingStyle(data: MenuData): CSSProperties {
  return {
    "--logo-padding-x-mobile": `${data.logoMobilePaddingX ?? data.logoPaddingX ?? 0}px`,
    "--logo-padding-y-mobile": `${data.logoMobilePaddingY ?? data.logoPaddingY ?? 0}px`,
    "--logo-margin-x-mobile": `${data.logoMobileMarginX ?? data.logoMarginX ?? 0}px`,
    "--logo-margin-y-mobile": `${data.logoMobileMarginY ?? data.logoMarginY ?? 0}px`,
    "--logo-padding-x-desktop": `${data.logoDesktopPaddingX ?? data.logoPaddingX ?? 0}px`,
    "--logo-padding-y-desktop": `${data.logoDesktopPaddingY ?? data.logoPaddingY ?? 0}px`,
    "--logo-margin-x-desktop": `${data.logoDesktopMarginX ?? data.logoMarginX ?? 0}px`,
    "--logo-margin-y-desktop": `${data.logoDesktopMarginY ?? data.logoMarginY ?? 0}px`,
  } as CSSProperties;
}
function buttonSpacingStyle(button: MenuButton): CSSProperties {
  return {
    "--button-padding-x-mobile": `${button.mobilePaddingX ?? button.paddingX}px`,
    "--button-padding-y-mobile": `${button.mobilePaddingY ?? button.paddingY}px`,
    "--button-margin-x-mobile": `${button.mobileMarginX ?? button.marginX ?? 0}px`,
    "--button-margin-y-mobile": `${button.mobileMarginY ?? button.marginY ?? 0}px`,
    "--button-padding-x-desktop": `${button.desktopPaddingX ?? button.paddingX}px`,
    "--button-padding-y-desktop": `${button.desktopPaddingY ?? button.paddingY}px`,
    "--button-margin-x-desktop": `${button.desktopMarginX ?? button.marginX ?? 0}px`,
    "--button-margin-y-desktop": `${button.desktopMarginY ?? button.marginY ?? 0}px`,
  } as CSSProperties;
}
