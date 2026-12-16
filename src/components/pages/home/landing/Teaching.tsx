/*
|-----------------------------------------
| setting up Teaching.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

/* eslint-disable @next/next/no-img-element -- The artwork uses the original responsive CSS and optimized WebP files. */
import { Icon } from "./Icon";
export function Teaching() {
  return (
    <>
      <section className="workshop fixed-paper" id="learning" aria-labelledby="teaching-title">
        <div className="wrap">
          <div className="center">
            <h2 id="teaching-title" lang="bn">
              বুঝে শেখা, অনুশীলন ও বাস্তবে প্রয়োগ
            </h2>
          </div>
          <div className="flow-track">
            <div className="flow-pin">
              <div className="method-line" role="group" aria-label="শেখার পাঁচটি ধাপ" data-select="" hidden>
                <button type="button" aria-controls="method-0" lang="en">
                  <span>
                    <i data-icon="pages">
                      <Icon name="pages" />
                    </i>
                  </span>
                  Learn
                </button>
                <button type="button" aria-controls="method-1" lang="en">
                  <span>
                    <i data-icon="chat">
                      <Icon name="chat" />
                    </i>
                  </span>
                  Understand
                </button>
                <button type="button" aria-controls="method-2" lang="en">
                  <span>
                    <i data-icon="pencil">
                      <Icon name="pencil" />
                    </i>
                  </span>
                  Practice
                </button>
                <button type="button" aria-controls="method-3" lang="en">
                  <span>
                    <i data-icon="users">
                      <Icon name="users" />
                    </i>
                  </span>
                  Apply
                </button>
                <button type="button" aria-controls="method-4" lang="en">
                  <span>
                    <i data-icon="award">
                      <Icon name="award" />
                    </i>
                  </span>
                  Improve
                </button>
              </div>
              <div className="method-stack">
                <article className="method-page" data-panel="0" id="method-0">
                  <div className="method-text">
                    <h3 lang="en">Learn</h3>
                    <h4>ছবি দেখে নতুন বাক্য শিখি</h4>
                    <p>
                      শিক্ষক পেনসিল দেখিয়ে বলেন, ‘pencil’। তারপর বন্ধুর কাছে কীভাবে পেনসিল ধার চাইতে হয়, তা বলে শোনান।
                    </p>
                    <blockquote>
                      <strong lang="en">May I borrow your pencil?</strong>
                      <span>আমি কি তোমার পেনসিলটা ধার নিতে পারি?</span>
                    </blockquote>
                  </div>
                  <div
                    className="method-print"
                    role="img"
                    aria-label="হাতে পেনসিল নিয়ে শিশুকে নতুন বাক্য শেখাচ্ছেন শিক্ষক"
                  />
                </article>
                <article className="method-page" data-panel="1" id="method-1">
                  <div className="method-text">
                    <h3 lang="en">Understand</h3>
                    <h4>প্রশ্ন করে অর্থ বুঝি</h4>
                    <p>
                      পেনসিলটা কি নিজের কাছে রেখে দেব? প্রশ্নের উত্তর খুঁজতে গিয়ে শিশুরা শেখে, ‘borrow’ মানে কিছু
                      সময়ের জন্য ধার নেওয়া।
                    </p>
                    <blockquote>
                      <strong lang="en">I’ll give it back after class.</strong>
                      <span>ক্লাস শেষে আমি এটা ফেরত দেব।</span>
                    </blockquote>
                  </div>
                  <div className="method-print" role="img" aria-label="নতুন শব্দের অর্থ নিয়ে ভাবছে এক শিক্ষার্থী" />
                </article>
                <article className="method-page" data-panel="2" id="method-2">
                  <div className="method-text">
                    <h3 lang="en">Practice</h3>
                    <h4>জোড়ায় জোড়ায় কথা বলি</h4>
                    <p>
                      একজন পেনসিল ধার চায়, অন্যজন উত্তর দেয়। এবার দুজনের ভূমিকা বদলায়। এভাবে প্রত্যেকেই প্রশ্ন ও
                      উত্তর দুটোই বলতে শেখে।
                    </p>
                    <blockquote>
                      <strong lang="en">Sure, here you are.</strong>
                      <span>অবশ্যই, এই নাও।</span>
                    </blockquote>
                  </div>
                  <div
                    className="method-print"
                    role="img"
                    aria-label="দুই সহপাঠী একসঙ্গে প্রশ্ন ও উত্তর অনুশীলন করছে"
                  />
                </article>
                <article className="method-page" data-panel="3" id="method-3">
                  <div className="method-text">
                    <h3 lang="en">Apply</h3>
                    <h4>নিজের প্রয়োজনে ইংরেজি বলি</h4>
                    <p>
                      ছবি আঁকতে হলুদ পেনসিল দরকার। শিক্ষক বলে দেওয়ার আগেই শিশুটি ‘yellow’ শব্দটা যোগ করে বন্ধুর কাছে
                      পেনসিল চায়।
                    </p>
                    <blockquote>
                      <strong lang="en">May I borrow your yellow pencil?</strong>
                      <span>আমি কি তোমার হলুদ পেনসিলটা ধার নিতে পারি?</span>
                    </blockquote>
                  </div>
                  <div
                    className="method-print"
                    role="img"
                    aria-label="বাইরে ছবি আঁকার সময় এক বন্ধু অন্য বন্ধুকে হলুদ পেনসিল দিচ্ছে"
                  />
                </article>
                <article className="method-page" data-panel="4" id="method-4">
                  <div className="method-text">
                    <h3 lang="en">Improve</h3>
                    <h4>মতামত শুনে আরও ভালো বলি</h4>
                    <p>
                      যে শব্দটি বলতে অসুবিধা হয়, শিক্ষক সেটি ধীরে উচ্চারণ করে শোনান। এবার শিশুটি ‘please’ যোগ করে আবার
                      অনুরোধ করে।
                    </p>
                    <blockquote>
                      <strong lang="en">May I borrow your pencil, please?</strong>
                      <span>তোমার পেনসিলটা কি আমাকে একটু ধার দেবে?</span>
                    </blockquote>
                  </div>
                  <div
                    className="method-print"
                    role="img"
                    aria-label="উন্নতির জন্য শিক্ষকের প্রশংসা পেয়ে খুশি শিক্ষার্থী"
                  />
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="workshop" id="classes" aria-labelledby="classes-title">
        <div className="wrap flow-track">
          <div className="flow-pin">
            <div className="center">
              <h2 id="classes-title" lang="en">
                Inside Our Classes
              </h2>
            </div>
            <div className="class-layout">
              <div className="class-content">
                <div className="class-stories">
                  <article className="class-text" data-panel="0" id="activity-0">
                    <h3 lang="en">Vocabulary</h3>
                    <h4>ছবি দেখে শব্দ শিখি</h4>
                    <p>
                      শিক্ষকের হাতে একটি ফলের ছবি। শিশুরা ফলটি চিনে ইংরেজিতে তার নাম বলে। তারপর সেই শব্দ দিয়ে একটি
                      পূর্ণ বাক্য তৈরি করে।
                    </p>
                    <p className="class-question" lang="en">
                      <i data-icon="chat">
                        <Icon name="chat" />
                      </i>
                      What is on the card?
                    </p>
                    <button type="button" className="button primary" data-lesson="0">
                      <i data-icon="play">
                        <Icon name="play" />
                      </i>
                      প্রশ্নের উত্তর দিন
                    </button>
                  </article>
                  <article className="class-text" data-panel="1" id="activity-1">
                    <h3 lang="en">Conversation</h3>
                    <h4>জোড়ায় কথা বলি</h4>
                    <p>
                      বাগানে বসে একজন ছবির কার্ড দেখিয়ে প্রশ্ন করে, আরেকজন উত্তর দেয়। একইভাবে বন্ধুর কাছে বই ধার
                      চাওয়া আর ভদ্রভাবে উত্তর দেওয়ার চর্চাও চলে।
                    </p>
                    <p className="class-question" lang="en">
                      <i data-icon="chat">
                        <Icon name="chat" />
                      </i>
                      May I borrow your book?
                    </p>
                    <button type="button" className="button primary" data-lesson="1">
                      <i data-icon="play">
                        <Icon name="play" />
                      </i>
                      প্রশ্নের উত্তর দিন
                    </button>
                  </article>
                  <article className="class-text" data-panel="2" id="activity-2">
                    <h3 lang="en">Reading</h3>
                    <h4>পড়ে বুঝতে শিখি</h4>
                    <p>
                      শিক্ষকের সঙ্গে ছবির গল্প পড়ে শিশুরা খুঁজে বের করে কে কী করল আর কখন করল। নিচের বাক্যটি পড়ে বলো
                      তো, গল্পটি কখন পড়া হয়?
                    </p>
                    <p className="class-question" lang="en">
                      <i data-icon="chat">
                        <Icon name="chat" />
                      </i>
                      We read a story together after lunch.
                    </p>
                    <button type="button" className="button primary" data-lesson="2">
                      <i data-icon="play">
                        <Icon name="play" />
                      </i>
                      প্রশ্নের উত্তর দিন
                    </button>
                  </article>
                  <article className="class-text" data-panel="3" id="activity-3">
                    <h3 lang="en">IELTS Speaking</h3>
                    <h4>কারণ ও উদাহরণ দিয়ে উত্তর সাজাই</h4>
                    <p>
                      শিক্ষক প্রশ্ন করেন, আর শিক্ষার্থী নিজের অভিজ্ঞতা থেকে উত্তর দেন। পড়তে ভালো লাগে কি না বলার পর
                      একটি কারণ আর পছন্দের বইয়ের উদাহরণ যোগ করে দেখুন।
                    </p>
                    <p className="class-question" lang="en">
                      <i data-icon="chat">
                        <Icon name="chat" />
                      </i>
                      Do you enjoy reading?
                    </p>
                    <button type="button" className="button primary" data-lesson="3">
                      <i data-icon="play">
                        <Icon name="play" />
                      </i>
                      প্রশ্নের উত্তর দিন
                    </button>
                  </article>
                </div>
                <div className="class-picks" role="group" aria-label="অনুশীলন বেছে নিন" data-select="" hidden>
                  <button type="button" aria-label="Vocabulary" title="Vocabulary" aria-controls="activity-0">
                    <img src="/home/assets/vocabulary.webp" loading="lazy" alt="" />
                  </button>
                  <button type="button" aria-label="Conversation" title="Conversation" aria-controls="activity-1">
                    <img src="/home/assets/conversation.webp" loading="lazy" alt="" />
                  </button>
                  <button type="button" aria-label="Reading" title="Reading" aria-controls="activity-2">
                    <img src="/home/assets/reading.webp" loading="lazy" alt="" />
                  </button>
                  <button type="button" aria-label="IELTS Speaking" title="IELTS Speaking" aria-controls="activity-3">
                    <img src="/home/assets/practice.webp" loading="lazy" alt="" />
                  </button>
                </div>
              </div>
              <div className="class-stack">
                <button
                  type="button"
                  data-panel="0"
                  className="class-photo"
                  data-lesson="0"
                  aria-label="Vocabulary অনুশীলন করুন"
                >
                  <img
                    src="/home/assets/vocabulary.webp"
                    width="600"
                    height="465"
                    loading="lazy"
                    alt="শিক্ষক ফলের ছবি দেখাচ্ছেন, শিশুরা ইংরেজিতে তার নাম বলছে"
                  />
                  <span>
                    <i data-icon="play">
                      <Icon name="play" />
                    </i>
                  </span>
                </button>
                <button
                  type="button"
                  data-panel="1"
                  className="class-photo"
                  data-lesson="1"
                  aria-label="Conversation অনুশীলন করুন"
                >
                  <img
                    src="/home/assets/conversation.webp"
                    width="600"
                    height="465"
                    loading="lazy"
                    alt="বাগানে শিক্ষকের সঙ্গে পাখির ছবি নিয়ে কথা বলছে শিশুরা"
                  />
                  <span>
                    <i data-icon="play">
                      <Icon name="play" />
                    </i>
                  </span>
                </button>
                <button
                  type="button"
                  data-panel="2"
                  className="class-photo"
                  data-lesson="2"
                  aria-label="Reading অনুশীলন করুন"
                >
                  <img
                    src="/home/assets/reading.webp"
                    width="600"
                    height="465"
                    loading="lazy"
                    alt="ছবির বই খুলে শিক্ষকের সঙ্গে গল্প পড়ছে তিনজন শিক্ষার্থী"
                  />
                  <span>
                    <i data-icon="play">
                      <Icon name="play" />
                    </i>
                  </span>
                </button>
                <button
                  type="button"
                  data-panel="3"
                  className="class-photo"
                  data-lesson="3"
                  aria-label="IELTS Speaking অনুশীলন করুন"
                >
                  <img
                    src="/home/assets/practice.webp"
                    width="600"
                    height="465"
                    loading="lazy"
                    alt="শিক্ষকের সঙ্গে বসে ইংরেজিতে নিজের উত্তর অনুশীলন করছেন শিক্ষার্থী"
                  />
                  <span>
                    <i data-icon="play">
                      <Icon name="play" />
                    </i>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="study" id="highlights" aria-label="Learning highlights">
        <div className="wrap chapters">
          <div className="scene-column">
            <div className="pinned">
              <div className="model-stage" id="model-stage" aria-hidden="true">
                <div className="rings" />
                <div className="plain-book">
                  <span />
                  <span />
                  <b />
                  <img src="/home/assets/kids-icon.webp" alt="" loading="lazy" />
                </div>
                <canvas />
              </div>
              <div className="chapter-dots" aria-label="Learning highlights">
                <button data-scene="0" aria-label="Kids Spoken English" aria-pressed="true" type="button" />
                <button data-scene="1" aria-label="Kids Mathematics" aria-pressed="false" type="button" />
                <button data-scene="2" aria-label="Personalized Learning" aria-pressed="false" type="button" />
                <button data-scene="3" aria-label="IELTS Preparation" aria-pressed="false" type="button" />
              </div>
            </div>
          </div>
          <div className="chapter-text">
            <article id="chapter-0" className="chapter" data-key="kids">
              <div>
                <h2 lang="bn">আপনার সন্তান ইংরেজিতে কথা বলুক আত্মবিশ্বাসের সঙ্গে</h2>
                <p lang="bn">
                  ছবি দেখে শব্দ শেখা থেকে নিজের গল্প বলা। ৬–১০ বছরের শিশুরা ২৪টি ক্লাসে ধাপে ধাপে ইংরেজিতে কথা বলার
                  চর্চা করবে।
                </p>
                <ul className="benefits">
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    ৬০০–৮০০টি শব্দ ও ১৫০টির বেশি বাক্যকাঠামো ও অভিব্যক্তি
                  </li>
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    জোড়ায় কথোপকথন, উচ্চারণ ও প্রেজেন্টেশন
                  </li>
                </ul>
                <div className="chapter-actions">
                  <button className="button primary" data-course="kids" type="button">
                    View Course Details
                  </button>
                </div>
              </div>
            </article>
            <article id="chapter-1" className="chapter" data-key="math">
              <div>
                <h2 lang="bn">গণিত হোক আনন্দের, শেখা হোক বুঝে</h2>
                <p lang="bn">একটি সমস্যার উত্তর কীভাবে পাওয়া গেল, শিশুরা খেলতে খেলতে তা ব্যাখ্যা করতে শিখবে।</p>
                <ul className="benefits">
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    সংখ্যার সম্পর্ক বোঝা ও মনে মনে হিসাব করা
                  </li>
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    যুক্তি দিয়ে বাস্তব জীবনের সমস্যা সমাধান
                  </li>
                </ul>
                <div className="chapter-actions">
                  <button className="button primary" data-course="math" type="button">
                    View Course Details
                  </button>
                </div>
              </div>
            </article>
            <article id="chapter-2" className="chapter" data-key="care">
              <div>
                <h2 lang="bn">বিশেষ যত্নে ইংরেজির শক্তিশালী ভিত্তি</h2>
                <p lang="bn">সর্বোচ্চ ১০ জনের ব্যাচে Sharif Russel-এর সঙ্গে তিন মাসের নিবিড় অনুশীলন।</p>
                <ul className="benefits">
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    সপ্তাহে ৬ দিন মিনি লেসন ও শিক্ষকের সহায়তা
                  </li>
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    প্রতি ১৫ দিনে অভিভাবক সেশন, নিয়মিত কুইজ ও মাসিক পরীক্ষা
                  </li>
                </ul>
                <div className="chapter-actions">
                  <button className="button primary" data-course="care" type="button">
                    View Course Details
                  </button>
                </div>
              </div>
            </article>
            <article id="chapter-3" className="chapter" data-key="speaking">
              <div>
                <h2 lang="en">Prepare with Purpose. Perform with Confidence.</h2>
                <p lang="bn">
                  Speaking-এর তিনটি পর্বে উত্তর সাজানো আর Writing-এ তথ্য বিশ্লেষণ ও যুক্তি দিয়ে লেখার অনুশীলন করুন।
                </p>
                <ul className="benefits">
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    Speaking-এ ২৪টি ক্লাস ও ৪ মাসের ক্লাব অ্যাক্সেস
                  </li>
                  <li>
                    <i data-icon="check">
                      <Icon name="check" />
                    </i>
                    Writing-এ Task 1, Task 2 ও ছয় ধরনের প্রবন্ধ
                  </li>
                </ul>
                <div className="chapter-actions">
                  <button className="button primary" data-course="speaking" type="button">
                    IELTS Speaking
                  </button>
                  <button className="button secondary" data-course="writing" type="button">
                    IELTS Writing
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
