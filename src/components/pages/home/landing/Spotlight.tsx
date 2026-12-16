/*
|-----------------------------------------
| setting up Spotlight.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

/* eslint-disable @next/next/no-img-element -- The artwork uses the original responsive CSS and optimized WebP files. */
import type { CSSProperties } from "react";

import { Icon } from "./Icon";
export function Spotlight() {
  return (
    <>
      <section className="intro spotlight-home" aria-labelledby="headline">
        <div
          className="spotlight"
          id="hero-scene"
          role="region"
          aria-roledescription="কোর্স স্লাইডার"
          aria-label="সকল কোর্স"
          data-course-id="kids"
        >
          <div className="spot-frame">
            <div className="spot-intro">
              <div className="spot-tag" lang="en">
                <span data-feature="kids" aria-hidden="false">
                  <i data-icon="cap">
                    <Icon name="cap" />
                  </i>
                  Kids Course
                </span>
                <span data-feature="math" aria-hidden="true">
                  <i data-icon="cap">
                    <Icon name="cap" />
                  </i>
                  Kids Course
                </span>
                <span data-feature="care" aria-hidden="true">
                  <i data-icon="cap">
                    <Icon name="cap" />
                  </i>
                  Kids Course
                </span>
                <span data-feature="general" aria-hidden="true">
                  <i data-icon="cap">
                    <Icon name="cap" />
                  </i>
                  Spoken English
                </span>
                <span data-feature="speaking" aria-hidden="true">
                  <i data-icon="cap">
                    <Icon name="cap" />
                  </i>
                  IELTS Course
                </span>
                <span data-feature="writing" aria-hidden="true">
                  <i data-icon="cap">
                    <Icon name="cap" />
                  </i>
                  IELTS Course
                </span>
                <svg className="spot-rays" viewBox="0 0 56 52" aria-hidden="true">
                  <path
                    d="M4 24Q-2 -4 6 1T9 24Z M16 30Q28 -4 35 8T21 33Z M26 39Q55 20 54 31Q54 37 28 44Z"
                    fill="url(#sunny)"
                  />
                </svg>
              </div>
              <h1 className="spot-title" id="headline" lang="en">
                <span data-feature="kids" aria-hidden="false">
                  <span>Kids Spoken</span>
                  <em>
                    English – Level 1
                    <svg viewBox="0 0 310 21" aria-hidden="true">
                      <path d="M4 12Q132 -10 305 14Q313 16 306 18Q152 2 5 20C-1 21-1 14 4 12Z" fill="url(#sunny)" />
                    </svg>
                  </em>
                </span>
                <span data-feature="math" aria-hidden="true">
                  <span>Kids</span>
                  <em>
                    Mathematics
                    <svg viewBox="0 0 310 21" aria-hidden="true">
                      <path d="M4 12Q132 -10 305 14Q313 16 306 18Q152 2 5 20C-1 21-1 14 4 12Z" fill="url(#sunny)" />
                    </svg>
                  </em>
                </span>
                <span data-feature="care" aria-hidden="true">
                  <span>English Intensive</span>
                  <em>
                    Care Program
                    <svg viewBox="0 0 310 21" aria-hidden="true">
                      <path d="M4 12Q132 -10 305 14Q313 16 306 18Q152 2 5 20C-1 21-1 14 4 12Z" fill="url(#sunny)" />
                    </svg>
                  </em>
                </span>
                <span data-feature="general" aria-hidden="true">
                  <span>General</span>
                  <em>
                    Spoken English
                    <svg viewBox="0 0 310 21" aria-hidden="true">
                      <path d="M4 12Q132 -10 305 14Q313 16 306 18Q152 2 5 20C-1 21-1 14 4 12Z" fill="url(#sunny)" />
                    </svg>
                  </em>
                </span>
                <span data-feature="speaking" aria-hidden="true">
                  <span>IELTS</span>
                  <em>
                    Speaking Course
                    <svg viewBox="0 0 310 21" aria-hidden="true">
                      <path d="M4 12Q132 -10 305 14Q313 16 306 18Q152 2 5 20C-1 21-1 14 4 12Z" fill="url(#sunny)" />
                    </svg>
                  </em>
                </span>
                <span data-feature="writing" aria-hidden="true">
                  <span>IELTS Writing</span>
                  <em>
                    Full Course
                    <svg viewBox="0 0 310 21" aria-hidden="true">
                      <path d="M4 12Q132 -10 305 14Q313 16 306 18Q152 2 5 20C-1 21-1 14 4 12Z" fill="url(#sunny)" />
                    </svg>
                  </em>
                </span>
              </h1>
              <div className="spot-summary">
                <p data-feature="kids" aria-hidden="false">
                  ছবি দেখে গল্প বলা আর জোড়ায় কথোপকথনের মাধ্যমে শিশুরা শিখবে কীভাবে আত্মবিশ্বাসের সঙ্গে ইংরেজিতে কথা
                  বলতে হয়।
                </p>
                <p data-feature="math" aria-hidden="true">
                  খেলা ও বাস্তব উদাহরণ দিয়ে শিশুরা সংখ্যা চিনবে, মনে মনে হিসাব করবে আর ধাপে ধাপে অঙ্কের সমাধান বুঝিয়ে
                  বলতে শিখবে।
                </p>
                <p data-feature="care" aria-hidden="true">
                  ছোট ব্যাচে কথোপকথন, ব্যাকরণ ও বানানের নিয়মিত চর্চা। সঙ্গে থাকছে Spelling Bee ও English Olympiad-এর
                  প্রস্তুতি।
                </p>
                <p data-feature="general" aria-hidden="true">
                  কথা বলতে গিয়ে সঠিক শব্দ খুঁজে পান না? দৈনন্দিন আলাপ থেকে অফিসের মিটিং পর্যন্ত নানা পরিস্থিতিতে ইংরেজি
                  বলার চর্চা করুন।
                </p>
                <p data-feature="speaking" aria-hidden="true">
                  পরিচিত প্রশ্নের উত্তর থেকে Cue Card ও বিস্তারিত আলোচনা। নিয়মিত ফিডব্যাক নিয়ে স্পিকিং টেস্টের তিন
                  পর্বের জন্য প্রস্তুত হোন।
                </p>
                <p data-feature="writing" aria-hidden="true">
                  বাক্য ও অনুচ্ছেদ লেখা থেকে শুরু করে Task 1 ও Task 2-এর পূর্ণাঙ্গ উত্তর তৈরি করুন। যুক্তি সাজিয়ে ছয়
                  ধরনের প্রবন্ধ লিখতে শিখুন।
                </p>
              </div>
            </div>
            <div className="spot-stage">
              <div className="spot-pictures">
                <div data-slide="kids" className="spot-art on" aria-hidden="false">
                  <img
                    src="/home/assets/courses/kids.webp"
                    width="885"
                    height="887"
                    alt="Kids Spoken English – Level 1"
                    fetchPriority="high"
                  />
                </div>
                <div data-slide="math" className="spot-art" aria-hidden="true">
                  <img
                    src="/home/assets/courses/math.webp"
                    width="885"
                    height="887"
                    alt="Kids Mathematics"
                    decoding="async"
                    fetchPriority="low"
                  />
                </div>
                <div data-slide="care" className="spot-art" aria-hidden="true">
                  <img
                    src="/home/assets/courses/care.webp"
                    width="885"
                    height="887"
                    alt="English Intensive Care Program"
                    decoding="async"
                    fetchPriority="low"
                  />
                </div>
                <div data-slide="general" className="spot-art" aria-hidden="true">
                  <img
                    src="/home/assets/courses/general.webp"
                    width="885"
                    height="887"
                    alt="General Spoken English"
                    decoding="async"
                    fetchPriority="low"
                  />
                </div>
                <div data-slide="speaking" className="spot-art" aria-hidden="true">
                  <img
                    src="/home/assets/courses/speaking.webp"
                    width="885"
                    height="887"
                    alt="IELTS Speaking Course"
                    decoding="async"
                    fetchPriority="low"
                  />
                </div>
                <div data-slide="writing" className="spot-art" aria-hidden="true">
                  <img
                    src="/home/assets/courses/writing.webp"
                    width="885"
                    height="887"
                    alt="IELTS Writing Full Course"
                    decoding="async"
                    fetchPriority="low"
                  />
                </div>
              </div>
              <div className="spot-orbit" role="group" aria-label="কোর্স বদলান" hidden>
                <span className="orbit-arc" aria-hidden="true" />
                <button
                  type="button"
                  data-thumb="kids"
                  data-place="current"
                  tabIndex={-1}
                  aria-label="Kids Spoken English – Level 1"
                  aria-controls="headline"
                >
                  <span>
                    <img alt="" src="/home/assets/courses/kids.webp" width="885" height="887" fetchPriority="low" />
                  </span>
                  <i aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-thumb="math"
                  data-place="next"
                  tabIndex={-1}
                  aria-label="Kids Mathematics"
                  aria-controls="headline"
                >
                  <span>
                    <img alt="" src="/home/assets/courses/math.webp" width="885" height="887" fetchPriority="low" />
                  </span>
                  <i aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-thumb="care"
                  data-place="out"
                  tabIndex={-1}
                  aria-label="English Intensive Care Program"
                  aria-controls="headline"
                >
                  <span>
                    <img alt="" src="/home/assets/courses/care.webp" width="885" height="887" fetchPriority="low" />
                  </span>
                  <i aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-thumb="general"
                  data-place="out"
                  tabIndex={-1}
                  aria-label="General Spoken English"
                  aria-controls="headline"
                >
                  <span>
                    <img alt="" src="/home/assets/courses/general.webp" width="885" height="887" fetchPriority="low" />
                  </span>
                  <i aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-thumb="speaking"
                  data-place="out"
                  tabIndex={-1}
                  aria-label="IELTS Speaking Course"
                  aria-controls="headline"
                >
                  <span>
                    <img alt="" src="/home/assets/courses/speaking.webp" width="885" height="887" fetchPriority="low" />
                  </span>
                  <i aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-thumb="writing"
                  data-place="previous"
                  tabIndex={-1}
                  aria-label="IELTS Writing Full Course"
                  aria-controls="headline"
                >
                  <span>
                    <img alt="" src="/home/assets/courses/writing.webp" width="885" height="887" fetchPriority="low" />
                  </span>
                  <i aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="spot-facts">
              <dl data-feature="kids" aria-hidden="false">
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-cal" />
                  </svg>
                  <div>
                    <dt>কোর্সের মেয়াদ</dt>
                    <dd>৩ মাস</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-group" />
                  </svg>
                  <div>
                    <dt>মোট ক্লাস</dt>
                    <dd>২৪টি ক্লাস</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-fee" />
                  </svg>
                  <div>
                    <dt>কোর্স ফি</dt>
                    <dd>৳৫,০০০</dd>
                  </div>
                </div>
              </dl>
              <div data-feature="math" aria-hidden="true" className="spot-enquiry" lang="en">
                <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                  <use href="#spot-cal" />
                </svg>
                <strong style={{ font: "700 1.25em/1.2 var(--spot-face)", color: "var(--red)" }}>Coming Soon</strong>
              </div>
              <dl data-feature="care" aria-hidden="true">
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-cal" />
                  </svg>
                  <div>
                    <dt>কোর্সের মেয়াদ</dt>
                    <dd>৩ মাস</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-group" />
                  </svg>
                  <div>
                    <dt>প্রতি ব্যাচে</dt>
                    <dd>সর্বোচ্চ ১০ জন</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-fee" />
                  </svg>
                  <div>
                    <dt>কোর্স ফি</dt>
                    <dd>৳১৫,০০০</dd>
                  </div>
                </div>
              </dl>
              <div data-feature="general" aria-hidden="true" className="spot-enquiry">
                <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                  <use href="#spot-cal" />
                </svg>
                <span>কোর্সের মেয়াদ, ক্লাস সংখ্যা ও ফি</span>
                <button type="button" data-id="general" data-admission="enroll">
                  জেনে নিন{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
              </div>
              <dl data-feature="speaking" aria-hidden="true">
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-cal" />
                  </svg>
                  <div>
                    <dt>কোর্সের মেয়াদ</dt>
                    <dd>২ মাস</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-group" />
                  </svg>
                  <div>
                    <dt>মোট ক্লাস</dt>
                    <dd>২৪টি ক্লাস</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-fee" />
                  </svg>
                  <div>
                    <dt>কোর্স ফি</dt>
                    <dd>৳৪,০০০</dd>
                  </div>
                </div>
              </dl>
              <dl data-feature="writing" aria-hidden="true">
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-cal" />
                  </svg>
                  <div>
                    <dt>কোর্সের মেয়াদ</dt>
                    <dd>২ মাস</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-group" />
                  </svg>
                  <div>
                    <dt>প্রতি সপ্তাহে</dt>
                    <dd>৩–৪টি ক্লাস</dd>
                  </div>
                </div>
                <div>
                  <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                    <use href="#spot-fee" />
                  </svg>
                  <div>
                    <dt>কোর্স ফি</dt>
                    <dd>৳৪,০০০</dd>
                  </div>
                </div>
              </dl>
            </div>
            <div className="spot-lessons">
              <div data-feature="kids" aria-hidden="false">
                <p>কোর্সে যা শিখবে</p>
                <ul lang="en">
                  <li style={{ "--n": 0 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-book" />
                    </svg>
                    <span>
                      600–800
                      <br />
                      Words
                    </span>
                  </li>
                  <li style={{ "--n": 1 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-bubbles" />
                    </svg>
                    <span>
                      150+
                      <br />
                      Phrases
                    </span>
                  </li>
                  <li style={{ "--n": 2 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-layers" />
                    </svg>
                    <span>Grammar</span>
                  </li>
                  <li style={{ "--n": 3 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-mic" />
                    </svg>
                    <span>Pronunciation</span>
                  </li>
                  <li style={{ "--n": 4 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-read" />
                    </svg>
                    <span>Reading</span>
                  </li>
                  <li style={{ "--n": 5 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-talk" />
                    </svg>
                    <span>Conversation</span>
                  </li>
                  <li style={{ "--n": 6 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-present" />
                    </svg>
                    <span>
                      Presentation
                      <br />
                      Skills
                    </span>
                  </li>
                </ul>
              </div>
              <div data-feature="math" aria-hidden="true">
                <p>প্রস্তাবিত পাঠ্যসূচি</p>
                <ul lang="en">
                  <li style={{ "--n": 0 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-calc" />
                    </svg>
                    <span>
                      Basic
                      <br />
                      Maths
                    </span>
                  </li>
                  <li style={{ "--n": 1 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-numbers" />
                    </svg>
                    <span>
                      Number
                      <br />
                      Sense
                    </span>
                  </li>
                  <li style={{ "--n": 2 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-bulb" />
                    </svg>
                    <span>
                      Mental
                      <br />
                      Maths
                    </span>
                  </li>
                  <li style={{ "--n": 3 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-layers" />
                    </svg>
                    <span>
                      Logical
                      <br />
                      Thinking
                    </span>
                  </li>
                  <li style={{ "--n": 4 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-puzzle" />
                    </svg>
                    <span>
                      Problem
                      <br />
                      Solving
                    </span>
                  </li>
                  <li style={{ "--n": 5 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-award" />
                    </svg>
                    <span>
                      Maths
                      <br />
                      Confidence
                    </span>
                  </li>
                </ul>
              </div>
              <div data-feature="care" aria-hidden="true">
                <p>কোর্সে যা থাকছে</p>
                <ul lang="en">
                  <li style={{ "--n": 0 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-mic" />
                    </svg>
                    <span>
                      Spoken
                      <br />
                      English
                    </span>
                  </li>
                  <li style={{ "--n": 1 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-layers" />
                    </svg>
                    <span>Grammar</span>
                  </li>
                  <li style={{ "--n": 2 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-blocks" />
                    </svg>
                    <span>
                      Spelling
                      <br />
                      Bee
                    </span>
                  </li>
                  <li style={{ "--n": 3 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-award" />
                    </svg>
                    <span>
                      English
                      <br />
                      Olympiad
                    </span>
                  </li>
                  <li style={{ "--n": 4 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-book" />
                    </svg>
                    <span>
                      Mini
                      <br />
                      Lessons
                    </span>
                  </li>
                  <li style={{ "--n": 5 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-checklist" />
                    </svg>
                    <span>
                      Class
                      <br />
                      Quizzes
                    </span>
                  </li>
                  <li style={{ "--n": 6 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-talk" />
                    </svg>
                    <span>
                      Teacher
                      <br />
                      Support
                    </span>
                  </li>
                </ul>
              </div>
              <div data-feature="general" aria-hidden="true">
                <p>প্রস্তাবিত পাঠ্যসূচি</p>
                <ul lang="en">
                  <li style={{ "--n": 0 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-talk" />
                    </svg>
                    <span>
                      Daily
                      <br />
                      English
                    </span>
                  </li>
                  <li style={{ "--n": 1 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-book" />
                    </svg>
                    <span>Vocabulary</span>
                  </li>
                  <li style={{ "--n": 2 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-bubbles" />
                    </svg>
                    <span>
                      Sentence
                      <br />
                      Building
                    </span>
                  </li>
                  <li style={{ "--n": 3 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-layers" />
                    </svg>
                    <span>Grammar</span>
                  </li>
                  <li style={{ "--n": 4 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-mic" />
                    </svg>
                    <span>Pronunciation</span>
                  </li>
                  <li style={{ "--n": 5 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-present" />
                    </svg>
                    <span>
                      Speaking
                      <br />
                      Fluency
                    </span>
                  </li>
                </ul>
              </div>
              <div data-feature="speaking" aria-hidden="true">
                <p>কোর্সে যা শিখবেন</p>
                <ul lang="en">
                  <li style={{ "--n": 0 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-mic" />
                    </svg>
                    <span>
                      Parts
                      <br />
                      1, 2 &amp; 3
                    </span>
                  </li>
                  <li style={{ "--n": 1 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-bulb" />
                    </svg>
                    <span>
                      Building
                      <br />
                      Ideas
                    </span>
                  </li>
                  <li style={{ "--n": 2 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-layers" />
                    </svg>
                    <span>Cue Cards</span>
                  </li>
                  <li style={{ "--n": 3 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-book" />
                    </svg>
                    <span>Vocabulary</span>
                  </li>
                  <li style={{ "--n": 4 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-talk" />
                    </svg>
                    <span>Fluency</span>
                  </li>
                  <li style={{ "--n": 5 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-checklist" />
                    </svg>
                    <span>
                      Practice &amp;
                      <br />
                      Feedback
                    </span>
                  </li>
                </ul>
              </div>
              <div data-feature="writing" aria-hidden="true">
                <p>কোর্সে যা শিখবেন</p>
                <ul lang="en">
                  <li style={{ "--n": 0 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-pencil" />
                    </svg>
                    <span>
                      Writing
                      <br />
                      Basics
                    </span>
                  </li>
                  <li style={{ "--n": 1 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-book" />
                    </svg>
                    <span>Vocabulary</span>
                  </li>
                  <li style={{ "--n": 2 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-layers" />
                    </svg>
                    <span>
                      Paragraph
                      <br />
                      Structure
                    </span>
                  </li>
                  <li style={{ "--n": 3 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-graph" />
                    </svg>
                    <span>
                      Writing
                      <br />
                      Task 1
                    </span>
                  </li>
                  <li style={{ "--n": 4 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-checklist" />
                    </svg>
                    <span>
                      Writing
                      <br />
                      Task 2
                    </span>
                  </li>
                  <li style={{ "--n": 5 } as CSSProperties}>
                    <svg className="spot-glyph" aria-hidden="true" viewBox="0 0 32 32">
                      <use href="#spot-read" />
                    </svg>
                    <span>
                      6 Types of
                      <br />
                      Essays
                    </span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="spot-actions">
              <button type="button" data-hero-action="demo" data-admission="demo" data-id="kids">
                <i data-icon="play">
                  <Icon name="play" />
                </i>
                <span>ফ্রি ডেমো ক্লাসে অংশ নিন</span>
                <span className="spot-short">ফ্রি ডেমো ক্লাস</span>
              </button>
              <button type="button" data-hero-action="enroll" data-admission="join" data-id="kids">
                এখনই ভর্তি হন
              </button>
              <button data-hero-action="details" data-course="kids" type="button">
                বিস্তারিত{" "}
                <i data-icon="right">
                  <Icon name="right" />
                </i>
              </button>
            </div>
          </div>
          <svg width="0" height="0" className="spot-defs" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="sunny" x2="0" y2="1">
                <stop stopColor="#ffdf0a" />
                <stop offset="1" stopColor="#ff9400" />
              </linearGradient>
              <linearGradient id="cherry" x2=".3" y2="1">
                <stop stopColor="#ff5034" />
                <stop offset="1" stopColor="#da000d" />
              </linearGradient>
              <linearGradient id="berry" x2=".2" y2="1">
                <stop stopColor="#e973ff" />
                <stop offset="1" stopColor="#9322e4" />
              </linearGradient>
              <symbol id="spot-cal" viewBox="0 0 32 32">
                <rect x="3" y="6" width="26" height="23" rx="4" fill="none" strokeWidth="2.6" />
                <path d="M4 8h24v5H4z" stroke="none" />
                <path d="M10 3v6m12-6v6" stroke="#fff6ea" strokeWidth="5" />
                <path d="M10 3v6m12-6v6" strokeWidth="3.3" />
                <path strokeWidth="3" d="M10 17.5h.2m5.8 0h.2m5.8 0h.2M10 23h.2m5.8 0h.2" />
              </symbol>
              <symbol id="spot-group" viewBox="0 0 32 32">
                <g stroke="none">
                  <circle cx="16" cy="9" r="5" />
                  <circle cx="5.6" cy="12" r="3.6" />
                  <circle cx="26.4" cy="12" r="3.6" />
                  <path d="M7.7 27v-2.4a8.3 8.3 0 0 1 16.6 0V27zM6 25H0v-2a6 6 0 0 1 9-5q-3 2-3 7m20 0h6v-2a6 6 0 0 0-9-5q3 2 3 7" />
                </g>
              </symbol>
              <symbol id="spot-fee" viewBox="0 0 32 32">
                <path
                  stroke="none"
                  d="M3.1 18.1Q1.3 16 3.3 14L15 3.5Q16 2.5 18 2.6l9.3 1.1q2.2.2 2.1 2.6l-.7 9.3q-.1 1.4-1 2.4L16 29q-2 2-4 0Z"
                />
                <circle fill="#fff8ef" stroke="none" cx="22" cy="10" r="2.6" />
                <path fill="none" d="M23 10q6-10 8-7 1 2-2 4" strokeWidth="1.5" />
              </symbol>
              <symbol id="spot-book" viewBox="0 0 32 32">
                <path fill="none" d="M1.5 8v20q7-2 14.5 1 8-3 14.5-1V8" />
                <path stroke="none" d="M4 4q6-1 11 2v20q-4-3-11-2zm24 0q-6-1-11 2v20q4-3 11-2Z" />
                <path
                  stroke="#fff9f1"
                  fill="none"
                  strokeWidth="1.45"
                  d="M7 9q3 0 5 1M7 13q3 0 5 1M7 17q3 0 5 1M25 9q-3 0-5 1m5 3q-3 0-5 1m5 3q-3 0-5 1"
                />
              </symbol>
              <symbol id="spot-read" viewBox="0 0 32 32">
                <path fill="none" d="M16 8Q9 4 2 6v20q7-2 14 2 7-4 14-2V6Q23 4 16 8v20" />
                <path
                  fill="none"
                  opacity=".4"
                  strokeWidth="1.4"
                  d="M6 10q4 0 6 1m-6 3q4 0 6 1m-6 3q4 0 6 1m14-9q-4 0-6 1m6 3q-4 0-6 1m6 3q-4 0-6 1"
                />
              </symbol>
              <symbol id="spot-bubbles" viewBox="0 0 32 32">
                <path fill="url(#berry)" stroke="none" d="M2 15a14 12.3 0 1 1 14 12q-3 0-6-1L4 29l1.4-6Q2 20 2 15Z" />
                <path stroke="#fff" strokeWidth="4" d="M9.5 15h.1m6.4 0h.1m6.4 0h.1" />
              </symbol>
              <symbol id="spot-layers" viewBox="0 0 32 32">
                <path fill="none" strokeWidth="2.9" d="m16 2 14 7-14 7L2 9Zm-14 14 14 7 14-7M2 23l14 7 14-7" />
              </symbol>
              <symbol id="spot-mic" viewBox="0 0 32 32">
                <rect x="10" y="1" width="12" height="19" rx="6" stroke="none" />
                <path stroke="#fff4df" strokeWidth="1.4" d="M13 7h6m-6 4h6m-6 4h6" />
                <path fill="none" strokeWidth="2.6" d="M5 13a11 11 0 0 0 22 0M16 24v5m-5 1h10" />
              </symbol>
              <symbol id="spot-talk" viewBox="0 0 32 32">
                <path
                  stroke="none"
                  fill="url(#sunny)"
                  d="M1 13a11.5 10 0 1 1 7 9.2l-6 3 1.2-6A10 10 0 0 1 1 13M25 12q8 3 6 11l-1.8 3L30 30l-5-2q-6 2-11-3 11-2 11-13"
                />
                <path stroke="#fff" strokeWidth="3" d="M7 13h.1m5.3 0h.1m5.4 0h.1" />
              </symbol>
              <symbol id="spot-present" viewBox="0 0 32 32">
                <path fill="none" d="M2 5h28M4 5v17h24V5M16 22v7m-7 1 7-6 7 6" />
                <circle cx="16" cy="13.5" r="6.6" stroke="none" />
                <path fill="#fff" stroke="none" d="M14.3 10v7l5.3-3.5Z" />
              </symbol>
              <symbol id="spot-checklist" viewBox="0 0 32 32">
                <rect x="5" y="5" width="22" height="25" rx="3" fill="none" />
                <rect x="11" y="2" width="10" height="6" rx="2" stroke="none" />
                <path fill="none" d="m9 15 2 2 4-5m-6 10 2 2 4-5m3-4h5m-5 7h5" />
              </symbol>
              <symbol id="spot-calc" viewBox="0 0 32 32">
                <rect x="4" y="2" width="24" height="28" rx="4" stroke="none" />
                <rect x="8" y="6" width="16" height="6" rx="1" stroke="none" fill="#fff" />
                <path stroke="#fff" d="M9 18h5m-2.5-2.5v5m7-2.5h5M9 23l4 4m0-4-4 4m10-4h4m-4 3h4" />
              </symbol>
              <symbol id="spot-numbers" viewBox="0 0 32 32">
                <path
                  fill="none"
                  stroke="url(#berry)"
                  strokeWidth="3.2"
                  d="m1 12 4-3v15m5-11c0-5 8-6 8 0q0 3-8 11h8m5-14q7-2 7 3 0 3-5 3 5 0 5 4 0 6-8 3"
                />
              </symbol>
              <symbol id="spot-bulb" viewBox="0 0 32 32">
                <path fill="url(#sunny)" stroke="none" d="M11 23q0-2-3-6a10 10 0 1 1 16 0q-3 4-3 6z" />
                <path fill="none" stroke="white" d="m12 12 4 4 4-4m-4 4v6" />
                <path d="M12 26h8m-6 4h4" />
              </symbol>
              <symbol id="spot-puzzle" viewBox="0 0 32 32">
                <path
                  stroke="none"
                  fill="url(#berry)"
                  d="M4 7h7c-4-9 11-9 7 0h7v7c9-4 9 11 0 7v8h-8c4-9-11-9-7 0H3v-9c9 4 9-10 0-6V8Z"
                />
              </symbol>
              <symbol id="spot-award" viewBox="0 0 32 32">
                <path stroke="none" fill="url(#sunny)" d="M7 3h18v6q0 9-7 11v5h6v4H8v-4h6v-5q-7-2-7-11Z" />
                <path stroke="url(#sunny)" fill="none" d="M7 6H2q0 10 9 10M25 6h5q0 10-9 10" />
                <path
                  fill="#fff"
                  stroke="none"
                  d="m16 6 1.5 3 3.6.6-2.6 2.4.6 3.5-3.1-1.7-3.1 1.7.6-3.5-2.6-2.4 3.6-.6Z"
                />
              </symbol>
              <symbol id="spot-blocks" viewBox="0 0 32 32">
                <rect x="9" y="1" width="14" height="14" rx="2" stroke="none" />
                <rect x="1" y="16" width="14" height="14" fill="url(#berry)" rx="2" stroke="none" />
                <rect x="17" y="16" width="14" height="14" fill="url(#sunny)" rx="2" stroke="none" />
                <path
                  fill="none"
                  stroke="white"
                  strokeWidth="1.7"
                  d="m13 12 3-8 3 8m-5-3h4M5 27v-8h3q5 2 0 4 6 2 0 4h-3m0-4h3m19-3a4 4 0 1 0 0 6"
                />
              </symbol>
              <symbol id="spot-graph" viewBox="0 0 32 32">
                <path stroke="none" d="M3 18h6v10H3zm10-7h6v17h-6zm10-8h6v25h-6Z" />
              </symbol>
              <symbol id="spot-pencil" viewBox="0 0 32 32">
                <path stroke="none" d="m3 22 16-16 7 7-16 16-8 1zm18-18q4-7 9 0 3 3-2 7Z" />
                <path stroke="#fff" d="m5 22 5 5m-1-5L20 11" />
              </symbol>
            </defs>
          </svg>
          <svg className="spot-swoop" viewBox="0 0 270 64" preserveAspectRatio="none" aria-hidden="true">
            <path fill="url(#cherry)" d="M0 0Q88 57 270 64H0Z" />
          </svg>
        </div>
        <div className="wrap highlights">
          <div>
            <i data-icon="cap">
              <Icon name="cap" />
            </i>
            <span>
              <strong>6 Courses</strong>
              <small>Kids to IELTS</small>
            </span>
          </div>
          <div className="tour">
            <a href="#highlights">
              <i data-icon="cube">
                <Icon name="cube" />
              </i>
              <span>
                <strong>Course Tour</strong>
                <small>Explore in 3D</small>
              </span>
            </a>
          </div>
          <div>
            <i data-icon="pages">
              <Icon name="pages" />
            </i>
            <span>
              <strong>Structured</strong>
              <small>Curriculum</small>
            </span>
          </div>
          <div>
            <i data-icon="chat">
              <Icon name="chat" />
            </i>
            <span>
              <strong>Regular</strong>
              <small>Practice</small>
            </span>
          </div>
          <div>
            <i data-icon="award">
              <Icon name="award" />
            </i>
            <span>
              <strong>Confidence</strong>
              <small>Building</small>
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
