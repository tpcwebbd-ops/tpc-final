/*
|-----------------------------------------
| setting up data.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 August 2026
|-----------------------------------------
*/

import { courses } from "@/components/pages/home/landing/courses";

import type { MenuData, MenuLink } from "../menu-1/data";

export const demoUrl = "/#free-demo";
export const courseLinks: MenuLink[] = courses.map(({ id, title }, position) => ({
  id,
  label: title,
  url: `/#course-${id}`,
  imageUrl: `/home/assets/${id}-icon.webp`,
  showImage: true,
  imageCrop: "full",
  visible: true,
  position,
}));

export const defaultData: MenuData = {
  variant: "menu-3",
  isVisible: false,
  brand: "TestPrep Center",
  logoUrl: "/Logo.png",
  logoAlt: "TestPrep Center",
  showLogo: true,
  showBrand: false,
  brandColor: "#c41123",
  brandFontFamily: "Nunito, DM, sans-serif",
  brandFontSize: 24,
  logoPositionX: 0,
  logoPositionY: 0,
  logoDesktopPaddingX: 0,
  logoDesktopPaddingY: 0,
  logoDesktopMarginX: 0,
  logoDesktopMarginY: 0,
  logoMobilePaddingX: 0,
  logoMobilePaddingY: 0,
  logoMobileMarginX: 0,
  logoMobileMarginY: 0,
  logoAspect: "full",
  links: [
    { id: "home", label: "Home", url: "/", visible: true, position: 0 },
    {
      id: "programs",
      label: "Our Courses",
      url: "/#programs",
      visible: true,
      position: 1,
      children: [
        ...courseLinks,
        {
          id: "all-courses",
          label: "View All Courses",
          url: "/#programs",
          visible: true,
          position: courseLinks.length,
          icon: "ArrowRight",
          showIcon: true,
        },
      ],
    },
    { id: "about", label: "About Us", url: "/#about", visible: true, position: 2 },
    { id: "teachers", label: "Our Teachers", url: "/#teachers", visible: true, position: 3 },
    { id: "faq", label: "FAQ", url: "/#faq", visible: true, position: 4 },
    { id: "contact", label: "Contact Us", url: "/#contact", visible: true, position: 5 },
    { id: "login", label: "Login", url: "/login", visible: true, position: 6 },
  ],
  background: "#fffaf7",
  foreground: "#27191c",
  accent: "#c41123",
  position: "sticky",
  hideOnScroll: false,
  transparency: 97,
  fontSize: 15,
  fontFamily: "DM, Bangla, Arial, sans-serif",
  button: {
    visible: true,
    type: "custom",
    label: "Book a Free Demo Class",
    url: demoUrl,
    icon: "Play",
    showIcon: true,
    background: "#e91b25",
    foreground: "#ffffff",
    transparency: 100,
    paddingX: 18,
    paddingY: 9,
    mobilePaddingX: 12,
    mobilePaddingY: 8,
    mobileMarginX: 0,
    mobileMarginY: 0,
    desktopPaddingX: 18,
    desktopPaddingY: 9,
    desktopMarginX: 0,
    desktopMarginY: 0,
    radius: "full",
  },
  mobile: { enabled: false, layout: "grid-2-2", links: [] },
  layout: { container: "wide", linkStyle: "underline" },
};
