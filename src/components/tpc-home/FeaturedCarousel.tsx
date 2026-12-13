/*
|-----------------------------------------
| setting up FeaturedCarousel.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 13 December, 2026
|-----------------------------------------
*/

/*
|-----------------------------------------
| Featured courses for TestPrep Center
|-----------------------------------------
*/

"use client";

import { ChevronLeft, ChevronRight, Copy, Pause, Play, Share2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FaFacebookF, FaWhatsapp } from "react-icons/fa";

const slides = [
  { title: "Kids Spoken English", description: "শিশুদের ইংরেজিতে কথা বলা ও আত্মবিশ্বাস গড়ে তোলার অনুশীলন।", image: "/images/home/KidsHero.webp", href: "#kids-showcase", cta: "Explore Kids Spoken English" },
  { title: "IELTS Speaking", description: "কাঠামোবদ্ধ অনুশীলনের মাধ্যমে IELTS Speaking প্রস্তুতি।", image: "/images/home/SecondaryIeltsHero.webp", href: "#ielts", cta: "Explore IELTS Speaking" },
  { title: "English Intensive Care Program", description: "অতিরিক্ত অনুশীলন ও শিক্ষক নির্দেশনায় ইংরেজি শেখা।", image: "/images/home/PracticalVocabularySection.webp", href: "#intensive-showcase", cta: "View Intensive Care Program" },
];

export function FeaturedCarousel({ origin }: { origin: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);
  const slide = slides[index];
  const url = `${origin}/${slide.href}`;
  const move = (delta: number) => setIndex((i) => (i + delta + slides.length) % slides.length);
  useEffect(() => { const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting)); if (host.current) observer.observe(host.current); return () => observer.disconnect(); }, []);
  useEffect(() => { if (paused || interacting || !visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const id = window.setInterval(() => move(1), 5500); return () => window.clearInterval(id); }, [paused, interacting, visible, index]);
  async function copy() { try { await navigator.clipboard.writeText(url); setCopied("Link copied"); } catch { setCopied("Could not copy link"); } }
  async function share() { if (navigator.share) { try { await navigator.share({ title: slide.title, url }); } catch { /* User cancelled. */ } } else await copy(); }
  return <div className="featured-carousel" ref={host} role="region" aria-roledescription="carousel" aria-label="Featured courses" tabIndex={0} onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocus={() => setInteracting(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false); }} onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }} onTouchStart={(e) => { startX.current = e.touches[0].clientX; setInteracting(true); }} onTouchEnd={(e) => { if (startX.current !== null) { const distance = e.changedTouches[0].clientX - startX.current; if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1); } startX.current = null; setInteracting(false); }}>
    <div className="featured-share" aria-label="Share this course"><a aria-label="Share on Facebook" title="Share on Facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer"><FaFacebookF size={17}/></a><a aria-label="Share on WhatsApp" title="Share on WhatsApp" href={`https://wa.me/?text=${encodeURIComponent(`${slide.title} ${url}`)}`} target="_blank" rel="noreferrer"><FaWhatsapp size={18}/></a><button aria-label="Share" title="Share" onClick={share}><Share2 size={17}/></button><button aria-label="Copy link" title="Copy link" onClick={copy}><Copy size={17}/></button><span role="status">{copied}</span></div>
    <div className="featured-slide" key={slide.title}><div className="featured-image"><Image src={slide.image} alt={`${slide.title} learning programme`} fill sizes="(max-width: 800px) 90vw, 540px" priority={index === 0} /></div><div className="featured-content"><span>FEATURED LEARNING</span><h2>{slide.title}</h2><p>{slide.description}</p><a className="tpc-button" href={slide.href}>{slide.cta} ↗</a></div></div>
    <div className="featured-controls"><button onClick={() => move(-1)} aria-label="Previous course"><ChevronLeft size={18}/></button><span>{index + 1} / {slides.length}</span><button onClick={() => move(1)} aria-label="Next course"><ChevronRight size={18}/></button><button onClick={() => setPaused(!paused)} aria-label={paused ? "Play carousel" : "Pause carousel"}>{paused ? <Play size={16}/> : <Pause size={16}/>}</button></div><div className="featured-progress" key={`${index}-${paused}-${interacting}`}><span style={{ animationPlayState: paused || interacting || !visible ? "paused" : "running" }}/></div>
  </div>;
}
