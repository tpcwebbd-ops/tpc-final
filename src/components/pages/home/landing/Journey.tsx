/*
|-----------------------------------------
| setting up Journey.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

/* eslint-disable @next/next/no-img-element -- The artwork uses the original responsive CSS and optimized WebP files. */
import { Icon } from "./Icon";
import { Questions } from "./Questions";
export function Journey() {
  return (
    <>
      <section id="teachers" className="mentor j-section" aria-labelledby="mentor-title">
        <div className="wrap j-width">
          <div className="center">
            <h2 id="mentor-title" lang="bn">
              সঠিক দিকনির্দেশনায় এগিয়ে যাক শেখার যাত্রা
            </h2>
          </div>
          <article className="j-pair" data-float="">
            <div className="j-art">
              <div className="j-frame">
                <div className="j-image" role="img" aria-label="শিক্ষক দুই শিক্ষার্থীর সঙ্গে বই পড়ছেন" />
              </div>
              <div className="j-badge">
                <i data-icon="users">
                  <Icon name="users" />
                </i>
                <span>
                  প্রতি ব্যাচে<strong>সর্বোচ্চ ১০ জন</strong>
                </span>
              </div>
            </div>
            <div className="j-copy">
              <h3 lang="en">Sharif Russel</h3>
              <strong lang="en">English Intensive Care Program</strong>
              <p>
                ইংরেজিতে কথা বলার সময় কোন শব্দটি বেছে নেব, বাক্যটি কীভাবে সাজাব? ছোট ব্যাচে শরীফ স্যার প্রত্যেকের কথা
                শোনেন। কথোপকথন ও ব্যাকরণের পাশাপাশি তিনি Spelling Bee ও English Olympiad-এর প্রস্তুতিতেও সাহায্য করেন।
              </p>
              <ul className="j-support">
                <li>
                  <i data-icon="pages">
                    <Icon name="pages" />
                  </i>
                  <span>
                    <b>সপ্তাহে ৬ দিন</b> মিনি লেসন ও শিক্ষকের সহায়তা
                  </span>
                </li>
                <li>
                  <i data-icon="calendar">
                    <Icon name="calendar" />
                  </i>
                  <span>
                    <b>প্রতি ১৫ দিনে</b> অভিভাবকদের সঙ্গে অগ্রগতি নিয়ে আলোচনা
                  </span>
                </li>
              </ul>
              <div className="j-actions">
                <button className="button primary" data-profile="" type="button">
                  View Teacher Profile{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
                <button className="text-link" data-course="care" type="button">
                  কোর্সের বিস্তারিত{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
      <section id="outcomes" className="workshop fixed-paper" aria-labelledby="outcomes-title">
        <div className="wrap">
          <div className="center">
            <h2 lang="bn" id="outcomes-title">
              দক্ষতা বাড়ুক ধাপে ধাপে
            </h2>
            <p>ক্লাসে শেখা বিষয়গুলো ঘরে চর্চা করতে এই তিনটি ছোট কাজ করে দেখুন।</p>
          </div>
          <div className="flow-track">
            <div className="flow-pin">
              <div className="method-line" role="group" aria-label="দক্ষতা বেছে নিন" data-select="" hidden>
                <button aria-controls="outcome-0" lang="en" type="button">
                  <span>
                    <i data-icon="chat">
                      <Icon name="chat" />
                    </i>
                  </span>
                  English
                </button>
                <button aria-controls="outcome-1" lang="en" type="button">
                  <span>
                    <i data-icon="cube">
                      <Icon name="cube" />
                    </i>
                  </span>
                  Maths
                </button>
                <button aria-controls="outcome-2" lang="en" type="button">
                  <span>
                    <i data-icon="award">
                      <Icon name="award" />
                    </i>
                  </span>
                  Life Skills
                </button>
              </div>
              <div className="method-stack">
                <article data-panel="0" className="method-page" id="outcome-0">
                  <div className="method-text">
                    <h3 lang="en">Conversation</h3>
                    <h4>বন্ধুকে প্রশ্ন করি</h4>
                    <p>
                      বইয়ের ছবি দেখে বন্ধুকে তার প্রিয় ফলের কথা জিজ্ঞেস করো। এবার পালা বদলে নিজের পছন্দের কথা বলো।
                    </p>
                    <blockquote>
                      <strong lang="en">What’s your favourite fruit?</strong>
                    </blockquote>
                    <button className="text-link" data-example="0" type="button">
                      নমুনা উত্তর দেখুন{" "}
                      <i data-icon="right">
                        <Icon name="right" />
                      </i>
                    </button>
                  </div>
                  <div className="method-print" role="img" aria-label="ছবির বই নিয়ে দুজন শিক্ষার্থী কথা বলছে" />
                </article>
                <article data-panel="1" className="method-page" id="outcome-1">
                  <div className="method-text">
                    <h3 lang="en">Problem Solving</h3>
                    <h4>রঙিন ব্লকে ভাগ শিখি</h4>
                    <p>
                      ১২টি ব্লক তিন বন্ধুর মধ্যে সমান করে ভাগ করো। একজন কতটি পাবে? এবার গুনে দেখো, সব মিলিয়ে ১২টি হয়
                      কি না।
                    </p>
                    <blockquote>
                      <strong lang="en">12 ÷ 3 = ?</strong>
                    </blockquote>
                    <button className="text-link" data-example="1" type="button">
                      সমাধান দেখুন{" "}
                      <i data-icon="right">
                        <Icon name="right" />
                      </i>
                    </button>
                    <small className="j-soon" lang="en">
                      Kids Mathematics · Coming Soon
                    </small>
                  </div>
                  <div className="method-print" role="img" aria-label="একটি শিশু রঙিন ব্লক দিয়ে ঘর বানাচ্ছে" />
                </article>
                <article data-panel="2" className="method-page" id="outcome-2">
                  <div className="method-text">
                    <h3 lang="en">Presentation</h3>
                    <h4>নিজের আঁকা ছবি নিয়ে বলি</h4>
                    <p>
                      ছবিটা সবাইকে দেখাও। কী এঁকেছ, কোন রং ব্যবহার করেছ আর ছবির কোন অংশটি তোমার সবচেয়ে ভালো লাগে, তিনটি
                      বাক্যে বলো।
                    </p>
                    <blockquote>
                      <strong lang="en">Let me tell you about my picture.</strong>
                    </blockquote>
                    <button className="text-link" data-example="2" type="button">
                      নমুনা উত্তর দেখুন{" "}
                      <i data-icon="right">
                        <Icon name="right" />
                      </i>
                    </button>
                  </div>
                  <div
                    className="method-print"
                    role="img"
                    aria-label="একজন শিক্ষার্থী নিজের আঁকা বাড়ি ও গাছের ছবি দেখাচ্ছে"
                  />
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="voices" className="j-section" aria-labelledby="voices-title">
        <div className="wrap j-width j-pair" data-float="">
          <div className="j-copy">
            <h2 lang="bn" id="voices-title">
              শিক্ষার্থী ও অভিভাবকদের অভিজ্ঞতা
            </h2>
            <p>প্রথমবার ইংরেজিতে প্রশ্ন করা কিংবা নিজের মতো করে গল্প বলা, কোন মুহূর্তটি আপনার মনে আছে?</p>
            <div className="j-switch" role="group" aria-label="কার অভিজ্ঞতা জানাবেন">
              <button aria-pressed="true" aria-controls="prompt-0" type="button">
                শিক্ষার্থী
              </button>
              <button aria-pressed="false" aria-controls="prompt-1" type="button">
                অভিভাবক
              </button>
            </div>
            <div className="j-prompts" aria-live="polite">
              <p id="prompt-0">
                ক্লাসের কোন কাজটি করে সবচেয়ে মজা পেয়েছ? আগে কঠিন লাগত, এখন নিজে করতে পারো এমন একটি কাজের কথা বলো।
              </p>
              <p id="prompt-1" hidden>
                বাসায় কখন আপনার সন্তান নিজে থেকে ইংরেজি বলে? একটি উদাহরণ দিন। আর কোথায় শিক্ষকের সহায়তা দরকার?
              </p>
            </div>
            <button className="button primary" data-feedback="" type="button">
              <i data-icon="pencil">
                <Icon name="pencil" />
              </i>{" "}
              মতামত লিখুন
            </button>
          </div>
          <div className="j-art">
            <div className="j-frame">
              <div className="j-image" role="img" aria-label="মা ও ছেলে একসঙ্গে ট্যাবলেটে পাঠ দেখছেন" />
            </div>
            <span className="j-badge" aria-hidden="true">
              <i data-icon="chat">
                <Icon name="chat" />
              </i>
            </span>
          </div>
        </div>
      </section>
      <section id="admission" className="fixed-paper j-section" aria-labelledby="admit-title">
        <div className="wrap j-width j-road">
          <div className="j-guide">
            <h2 lang="bn" id="admit-title">
              সহজ কয়েকটি ধাপে শুরু করুন
            </h2>
            <div className="j-art" aria-hidden="true">
              <div className="j-frame">
                <div className="j-image" />
              </div>
            </div>
            <div role="navigation" className="j-waypoints" aria-label="ভর্তির পাঁচটি ধাপ">
              <strong aria-hidden="true">
                <b>01</b> / 05
              </strong>
              <a href="#admission-1" aria-label="Choose Your Course" />
              <a href="#admission-2" aria-label="Contact Our Team" />
              <a href="#admission-3" aria-label="Attend a Demo Class" />
              <a href="#admission-4" aria-label="Complete Enrollment" />
              <a href="#admission-5" aria-label="Start Learning" />
            </div>
          </div>
          <ol>
            <li id="admission-1">
              <span className="j-node" aria-hidden="true">
                01
              </span>
              <div className="j-step">
                <h3 lang="en">Choose Your Course</h3>
                <p>বয়স, শেখার লক্ষ্য ও সময় মিলিয়ে দেখুন। একই সঙ্গে কয়েকটি কোর্সের মেয়াদ আর ফি তুলনা করতে পারেন।</p>
                <button className="text-link" data-compare="" type="button">
                  কোর্স তুলনা করুন{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
              </div>
            </li>
            <li id="admission-2">
              <span className="j-node" aria-hidden="true">
                02
              </span>
              <div className="j-step">
                <h3 lang="en">Contact Our Team</h3>
                <p>শিক্ষার্থী এখন কী কী পারে আর কোথায় সাহায্য দরকার, আমাদের জানান। পরের ব্যাচের সময় জেনে নিন।</p>
                <button className="text-link" data-admission="contact" type="button">
                  প্রশ্ন করুন{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
              </div>
            </li>
            <li id="admission-3">
              <span className="j-node" aria-hidden="true">
                03
              </span>
              <div className="j-step">
                <h3 lang="en">Attend a Demo Class</h3>
                <p>
                  Kids Spoken English, IELTS Speaking বা IELTS Writing বেছে নিয়ে ফ্রি ডেমোর সময় জানতে অনুরোধ পাঠান।
                </p>
                <button className="text-link" data-admission="demo" type="button">
                  ফ্রি ডেমোর অনুরোধ করুন{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
              </div>
            </li>
            <li id="admission-4">
              <span className="j-node" aria-hidden="true">
                04
              </span>
              <div className="j-step">
                <h3 lang="en">Complete Enrollment</h3>
                <p>
                  পছন্দের ব্যাচে আসন আছে কি না জেনে নিন। কোর্স ফি ও পরিশোধের নিয়ম বুঝে টিমের সহায়তায় ভর্তি সম্পন্ন
                  করুন।
                </p>
                <button className="text-link" data-admission="join" type="button">
                  ভর্তি নিয়ে কথা বলুন{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
              </div>
            </li>
            <li id="admission-5">
              <span className="j-node" aria-hidden="true">
                05
              </span>
              <div className="j-step">
                <h3 lang="en">Start Learning</h3>
                <p>প্রথম ক্লাসের সময় লিখে রাখুন। এর মধ্যেই ছবির সাহায্যে একটি নতুন ইংরেজি শব্দ শিখে নিন।</p>
                <button className="text-link" data-lesson="0" type="button">
                  অনুশীলন শুরু করুন{" "}
                  <i data-icon="right">
                    <Icon name="right" />
                  </i>
                </button>
              </div>
            </li>
          </ol>
        </div>
      </section>
      <section id="faq" className="wrap faq">
        <div>
          <h2 lang="bn">আপনার প্রশ্ন, আমাদের উত্তর</h2>
          <p>আরও কিছু জানতে চান?</p>
          <a className="text-link" href="https://wa.me/8801786558855" target="_blank" rel="noopener">
            <i data-icon="whatsapp">
              <Icon name="whatsapp" />
            </i>
            Ask Us on WhatsApp
          </a>
        </div>
        <div>
          <Questions />
        </div>
      </section>
      <section id="contact" className="wrap contact">
        <div className="banner-picture">
          <img alt="" src="/home/assets/banner.webp" loading="lazy" width="1254" height="564" />
        </div>
        <div className="banner-copy">
          <h2 lang="bn">শেখার যাত্রা শুরু হোক আজই</h2>
          <p lang="bn">
            কোন কোর্সটি মানাবে বুঝতে পারছেন না? শেখার লক্ষ্য নিয়ে কথা বলুন অথবা ফ্রি ডেমোর সময় জেনে নিন।
          </p>
          <div className="banner-actions">
            <button data-admission="demo" className="button ivory" type="button">
              Book a Free Demo
            </button>
            <a className="button ghost" href="tel:+8801786558855">
              <i data-icon="phone">
                <Icon name="phone" />
              </i>
              Talk to Our Team
            </a>
          </div>
        </div>
      </section>
      <section className="j-section j-social wrap j-width">
        <div className="center">
          <h2 lang="bn">শেখা চলুক, সংযুক্ত থাকুন</h2>
        </div>
        <ul>
          <li>
            <a href="https://www.facebook.com/groups/tpckids" target="_blank" rel="noopener">
              <i data-icon="facebook">
                <Icon name="facebook" />
              </i>
              <span>
                <strong lang="en">TPC Kids</strong>শিশুদের ইংরেজি চর্চা ও ক্লাসের খবর
              </span>
              <i data-icon="right">
                <Icon name="right" />
              </i>
            </a>
          </li>
          <li>
            <a href="https://www.facebook.com/TestPrepCenter.BD/" target="_blank" rel="noopener">
              <i data-icon="facebook">
                <Icon name="facebook" />
              </i>
              <span>
                <strong lang="en">TestPrep Center</strong>স্পোকেন ইংলিশ ও IELTS কোর্সের খবর
              </span>
              <i data-icon="right">
                <Icon name="right" />
              </i>
            </a>
          </li>
          <li>
            <a href="https://www.youtube.com/results?search_query=TestPrep+Center" target="_blank" rel="noopener">
              <i data-icon="video">
                <Icon name="video" />
              </i>
              <span>
                <strong lang="en">YouTube</strong>TestPrep Center-এর ভিডিও খুঁজুন
              </span>
              <i data-icon="right">
                <Icon name="right" />
              </i>
            </a>
          </li>
          <li>
            <a href="https://wa.me/8801786558855" target="_blank" rel="noopener">
              <i data-icon="whatsapp">
                <Icon name="whatsapp" />
              </i>
              <span>
                <strong lang="en">WhatsApp</strong>ব্যাচ ও ভর্তি নিয়ে সরাসরি কথা বলুন
              </span>
              <i data-icon="right">
                <Icon name="right" />
              </i>
            </a>
          </li>
        </ul>
      </section>
    </>
  );
}
