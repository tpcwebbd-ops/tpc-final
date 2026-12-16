/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 15 December, 2026
|-----------------------------------------
*/

import type { Metadata, ResolvingMetadata } from "next";

import HomeRedesign from "@/components/pages/home/HomeRedesign";
import { Journey } from "@/components/pages/home/landing/Journey";
import { Programs } from "@/components/pages/home/landing/Programs";
import { Spotlight } from "@/components/pages/home/landing/Spotlight";
import { Teaching } from "@/components/pages/home/landing/Teaching";
import { getPublishedPageSeoMetadata } from "@/lib/pages/seo-metadata";
import { getPublishedPage } from "@/lib/pages/server";

export async function generateMetadata(_props: object, parent: ResolvingMetadata): Promise<Metadata> {
  const page = await getPublishedPage("/");
  return page ? getPublishedPageSeoMetadata(page, parent) : {};
}

export default function Home() {
  return (
    <>
      {["style", "brand", "hero", "deck", "teaching", "journey"].map((name) => (
        <link key={name} rel="stylesheet" href={`/home/${name}.scoped.css`} precedence="default" />
      ))}
      <HomeRedesign>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <main id="main">
          <Spotlight />
          <Programs />
          <Teaching />
          <Journey />
        </main>
      </HomeRedesign>
    </>
  );
}
