/*
|-----------------------------------------
| setting up Header.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 13 December, 2026
|-----------------------------------------
*/

"use client";

import { Menu, X, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const announcements = ["Kids Spoken English – Level 1 · ৳5,000", "IELTS Speaking Course · ৳4,000", "IELTS Writing Full Course · ৳4,000", "English Intensive Care Program · ৳15,000"];
const links = [["Home", "#home"], ["Our Courses", "#courses"], ["About Us", "#why"], ["Our Teachers", "#teachers"], ["FAQ", "#faq"], ["Contact Us", "#contact"]];

export function Header() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (paused || interacting || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const id = window.setInterval(() => setIndex(i => (i + 1) % announcements.length), 5000); return () => window.clearInterval(id); }, [paused, interacting]);
  useEffect(() => { const node = dialog.current; if (!node) return; if (open && !node.open) node.showModal(); if (!open && node.open) node.close(); }, [open]);
  const nav = links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>);
  const desktopNav = links.map(([label, href]) => label === "Our Courses" ? <details className="course-menu" key={href}><summary>Our Courses</summary><div className="course-dropdown"><span>EXPLORE OUR COURSES</span>{[["Kids Spoken English – Level 1", "kids-english"], ["Kids Mathematics", "kids-math"], ["English Intensive Care Program", "intensive"], ["General Spoken English", "spoken"], ["IELTS Speaking Course", "ielts-speaking"], ["IELTS Writing Full Course", "ielts-writing"]].map(([title,id]) => <a href={`#course-${id}`} key={id}>{title} <ArrowUpRight size={14}/></a>)}<a href="#courses">View all courses →</a></div></details> : <a key={href} href={href}>{label}</a>);
  return <><div className="tpc-announcement" onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocus={() => setInteracting(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false); }}><div className="tpc-container tpc-announcement-inner"><span className="announcement-label">EXPLORE YOUR POTENTIAL <span>✦</span></span><div className="announcement-message" key={index} aria-live="off">{announcements[index]} <a href="#courses">Explore courses <ArrowUpRight size={13}/></a></div><div className="announcement-controls"><button aria-label="Previous announcement" onClick={() => setIndex((index + announcements.length - 1) % announcements.length)}><ChevronLeft size={15}/></button><button aria-label={paused ? "Play announcements" : "Pause announcements"} onClick={() => setPaused(!paused)}>{paused ? <Play size={12}/> : <Pause size={12}/>}</button><button aria-label="Next announcement" onClick={() => setIndex((index + 1) % announcements.length)}><ChevronRight size={15}/></button></div></div></div>
    <header className="tpc-header"><div className="tpc-container tpc-nav"><a href="#home" className="tpc-brand" aria-label="TestPrep Center home"><Image src="/testprep-center-logo.webp" width={208} height={94} alt="TestPrep Center" className="official-logo" /></a><nav className="desktop-nav" aria-label="Main navigation">{desktopNav}<Link href="/login">Login</Link></nav><a className="tpc-button nav-cta" href="#demo">Book a Free Demo <ArrowUpRight size={16}/></a><button className="mobile-menu-button" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu/></button></div></header>
    <dialog ref={dialog} className="tpc-drawer" onClose={() => setOpen(false)} onCancel={() => setOpen(false)}><div className="drawer-top"><Image src="/testprep-center-logo.webp" width={180} height={81} alt="TestPrep Center" className="official-logo" /><button onClick={() => setOpen(false)} aria-label="Close navigation"><X/></button></div><nav aria-label="Mobile navigation">{nav}<Link href="/login">Login</Link><a href="#demo" onClick={() => setOpen(false)}>Book a Free Demo ↗</a></nav></dialog></>;
}
