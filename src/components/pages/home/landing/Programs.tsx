/*
|-----------------------------------------
| setting up Programs.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

/* eslint-disable @next/next/no-img-element -- The artwork uses the original responsive CSS and optimized WebP files. */
import { Icon } from "./Icon";
export function Programs() {
  return (
    <>
      <section className="wrap programs" id="programs" aria-labelledby="program-title">
        <div className="deck-track">
          <div className="deck-pin">
            <div className="program-head">
              <div>
                <h2 id="program-title" lang="bn">
                  সঠিক কোর্স বেছে নিন,
                  <br />
                  দক্ষতার সঙ্গে এগিয়ে যান
                </h2>
              </div>
              <p lang="bn">
                শিশু থেকে IELTS পরীক্ষার্থী, সবার জন্যই রয়েছে বয়স ও শেখার প্রয়োজন অনুযায়ী সাজানো কোর্স।
              </p>
              <button className="button secondary" data-compare="" type="button">
                <i data-icon="compare">
                  <Icon name="compare" />
                </i>
                Compare Courses
              </button>
            </div>
            <div className="deck-body">
              <div className="course-pile">
                <button className="course-sheet" data-key="kids" data-course="kids" type="button">
                  <div className="sheet-photo" aria-hidden="true">
                    <img src="/home/assets/kids.webp" alt="" width="650" height="433" decoding="async" loading="lazy" />
                  </div>
                  <div className="sheet-copy">
                    <h3 lang="en">
                      Kids Spoken <span>English – Level 1</span>
                    </h3>
                    <p>খেলা, গল্প ও কথোপকথনে ইংরেজিতে নিজের কথা বলার অভ্যাস।</p>
                    <div className="sheet-facts">
                      <span>
                        <i data-icon="calendar">
                          <Icon name="calendar" />
                        </i>
                        ৩ মাস
                      </span>
                      <span>
                        <i data-icon="users">
                          <Icon name="users" />
                        </i>
                        ২৪টি ক্লাস
                      </span>
                      <strong>
                        <span>কোর্স ফি</span>৳৫,০০০
                      </strong>
                    </div>
                    <span className="button primary">কোর্সের বিস্তারিত দেখুন</span>
                  </div>
                  <span className="sheet-object" aria-hidden="true">
                    <img src="/home/assets/kids-icon.webp" alt="" decoding="async" loading="lazy" />
                  </span>{" "}
                </button>
                <button className="course-sheet" data-key="math" data-course="math" type="button">
                  <div className="sheet-photo" aria-hidden="true">
                    <img src="/home/assets/math.webp" alt="" width="650" height="433" decoding="async" loading="lazy" />
                  </div>
                  <div className="sheet-copy">
                    <h3 lang="en">
                      Kids <span>Mathematics</span>
                    </h3>
                    <p>খেলার মাধ্যমে সংখ্যা চেনা, মনে মনে হিসাব ও সমস্যা সমাধান।</p>
                    <div className="sheet-facts">
                      <strong lang="en">
                        <i data-icon="calendar">
                          <Icon name="calendar" />
                        </i>
                        Coming Soon
                      </strong>
                    </div>
                    <span className="button primary">কোর্সের বিস্তারিত দেখুন</span>
                  </div>
                  <span className="sheet-object" aria-hidden="true">
                    <img src="/home/assets/math-icon.webp" alt="" decoding="async" loading="lazy" />
                  </span>{" "}
                </button>
                <button className="course-sheet" data-key="care" data-course="care" type="button">
                  <div className="sheet-photo" aria-hidden="true">
                    <img src="/home/assets/care.webp" alt="" width="650" height="433" decoding="async" loading="lazy" />
                  </div>
                  <div className="sheet-copy">
                    <h3 lang="en">
                      English Intensive <span>Care Program</span>
                    </h3>
                    <p>ছোট ব্যাচে ব্যাকরণ, বানান, কথা বলা ও অলিম্পিয়াডের প্রস্তুতি।</p>
                    <div className="sheet-facts">
                      <span>
                        <i data-icon="calendar">
                          <Icon name="calendar" />
                        </i>
                        ৩ মাস
                      </span>
                      <span>
                        <i data-icon="users">
                          <Icon name="users" />
                        </i>
                        সর্বোচ্চ ১০ জন
                      </span>
                      <strong>
                        <span>কোর্স ফি</span>৳১৫,০০০
                      </strong>
                    </div>
                    <span className="button primary">কোর্সের বিস্তারিত দেখুন</span>
                  </div>
                  <span className="sheet-object" aria-hidden="true">
                    <img src="/home/assets/care-icon.webp" alt="" decoding="async" loading="lazy" />
                  </span>{" "}
                </button>
                <button className="course-sheet" data-key="general" data-course="general" type="button">
                  <div className="sheet-photo" aria-hidden="true">
                    <img
                      src="/home/assets/general.webp"
                      alt=""
                      width="650"
                      height="433"
                      decoding="async"
                      loading="lazy"
                    />
                  </div>
                  <div className="sheet-copy">
                    <h3 lang="en">
                      General <span>Spoken English</span>
                    </h3>
                    <p>পড়াশোনা, কর্মক্ষেত্র ও দৈনন্দিন জীবনে সাবলীল কথোপকথন।</p>
                    <div className="sheet-facts">
                      <span>
                        <i data-icon="phone">
                          <Icon name="phone" />
                        </i>
                        ফি জানতে যোগাযোগ করুন
                      </span>
                    </div>
                    <span className="button primary">কোর্সের বিস্তারিত দেখুন</span>
                  </div>
                  <span className="sheet-object" aria-hidden="true">
                    <img src="/home/assets/general-icon.webp" alt="" decoding="async" loading="lazy" />
                  </span>{" "}
                </button>
                <button className="course-sheet" data-key="speaking" data-course="speaking" type="button">
                  <div className="sheet-photo" aria-hidden="true">
                    <img
                      src="/home/assets/speaking.webp"
                      alt=""
                      width="650"
                      height="433"
                      decoding="async"
                      loading="lazy"
                    />
                  </div>
                  <div className="sheet-copy">
                    <h3 lang="en">
                      IELTS <span>Speaking Course</span>
                    </h3>
                    <p>তিনটি পর্বের অনুশীলন ও চার মাসের স্পিকিং ক্লাব।</p>
                    <div className="sheet-facts">
                      <span>
                        <i data-icon="calendar">
                          <Icon name="calendar" />
                        </i>
                        ২ মাস
                      </span>
                      <span>
                        <i data-icon="users">
                          <Icon name="users" />
                        </i>
                        ২৪টি ক্লাস
                      </span>
                      <strong>
                        <span>কোর্স ফি</span>৳৪,০০০
                      </strong>
                    </div>
                    <span className="button primary">কোর্সের বিস্তারিত দেখুন</span>
                  </div>
                  <span className="sheet-object" aria-hidden="true">
                    <img src="/home/assets/speaking-icon.webp" alt="" decoding="async" loading="lazy" />
                  </span>{" "}
                </button>
                <button className="course-sheet" data-key="writing" data-course="writing" type="button">
                  <div className="sheet-photo" aria-hidden="true">
                    <img
                      src="/home/assets/writing.webp"
                      alt=""
                      width="650"
                      height="433"
                      decoding="async"
                      loading="lazy"
                    />
                  </div>
                  <div className="sheet-copy">
                    <h3 lang="en">
                      IELTS Writing <span>Full Course</span>
                    </h3>
                    <p>Task 1, Task 2 ও ছয় ধরনের প্রবন্ধ লেখার অনুশীলন।</p>
                    <div className="sheet-facts">
                      <span>
                        <i data-icon="calendar">
                          <Icon name="calendar" />
                        </i>
                        ২ মাস
                      </span>
                      <span>
                        <i data-icon="users">
                          <Icon name="users" />
                        </i>
                        সপ্তাহে ৩–৪টি ক্লাস
                      </span>
                      <strong>
                        <span>কোর্স ফি</span>৳৪,০০০
                      </strong>
                    </div>
                    <span className="button primary">কোর্সের বিস্তারিত দেখুন</span>
                  </div>
                  <span className="sheet-object" aria-hidden="true">
                    <img src="/home/assets/writing-icon.webp" alt="" decoding="async" loading="lazy" />
                  </span>
                </button>
              </div>
              <div className="deck-tools" hidden>
                <span className="deck-index" aria-hidden="true">
                  <b>01</b> / 06
                </span>
                <div className="deck-select" role="group" aria-label="কোর্স বেছে নিন">
                  <button
                    type="button"
                    aria-label="Kids Spoken English – Level 1"
                    title="Kids Spoken English – Level 1"
                  />
                  <button type="button" aria-label="Kids Mathematics" title="Kids Mathematics" />
                  <button
                    type="button"
                    aria-label="English Intensive Care Program"
                    title="English Intensive Care Program"
                  />
                  <button type="button" aria-label="General Spoken English" title="General Spoken English" />
                  <button type="button" aria-label="IELTS Speaking Course" title="IELTS Speaking Course" />
                  <button type="button" aria-label="IELTS Writing Full Course" title="IELTS Writing Full Course" />
                </div>
                <span className="deck-cue" aria-hidden="true">
                  <svg viewBox="0 0 20 28" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="1" width="16" height="26" rx="8" />
                    <path d="M10 7v5" strokeLinecap="round" />
                  </svg>
                  স্ক্রল করুন
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap why" id="about">
        <div className="why-picture">
          <img src="/home/assets/conversation.webp" loading="lazy" alt="শিক্ষকের সঙ্গে শিশুদের কথোপকথন" />
          <span className="photo-note">
            <i data-icon="cap">
              <Icon name="cap" />
            </i>
            Excel with TestPrep
          </span>
        </div>
        <div>
          <h2 lang="bn">শেখা হোক বাস্তব জীবনের দক্ষতায়</h2>
          <p>আমরা চাই শিক্ষার্থীরা প্রশ্ন করুক, ভুল থেকে শিখুক এবং শেখা বিষয়গুলো দৈনন্দিন জীবনে ব্যবহার করুক।</p>
          <div className="why-features">
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Structured Curriculum
            </span>
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Interactive Learning
            </span>
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Practical Skills Development
            </span>
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Regular Practice
            </span>
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Teacher Guidance
            </span>
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Confidence Building
            </span>
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Supportive Learning Environment
            </span>
            <span>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Learning Progress
            </span>
          </div>
          <button className="text-link" data-about="" type="button">
            About TestPrep Center{" "}
            <i data-icon="right">
              <Icon name="right" />
            </i>
          </button>
        </div>
      </section>
    </>
  );
}
