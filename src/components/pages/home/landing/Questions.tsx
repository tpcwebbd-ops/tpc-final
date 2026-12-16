/*
|-----------------------------------------
| setting up Questions.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

"use client";
import { useState, useEffect } from "react";

import { Icon } from "./Icon";
const faq = [
  ["Kids Spoken English Course কোন বয়সের শিশুদের জন্য?", "এই কোর্সটি ৬–১০ বছর বয়সী শিশুদের জন্য তৈরি করা হয়েছে।"],
  ["Kids Spoken English Course-এর মেয়াদ কত?", "কোর্সটির মেয়াদ ৩ মাস।"],
  ["Kids Spoken English Course-এ মোট কতটি ক্লাস রয়েছে?", "কোর্সটিতে মোট ২৪টি ক্লাস রয়েছে।"],
  ["Kids Spoken English Course-এর ফি কত?", "সম্পূর্ণ কোর্সের ফি ৫,০০০ টাকা।"],
  [
    "এই কোর্সে কি Grammar শেখানো হয়?",
    "হ্যাঁ। বাস্তব জীবনের উদাহরণ ও কথোপকথনের মাধ্যমে প্রয়োজনীয় Grammar, Sentence Structure এবং Tenses-এর ব্যবহার শেখানো হয়।",
  ],
  [
    "শিশুদের কি Vocabulary শেখানো হয়?",
    "কোর্সে ৬০০–৮০০টি দৈনন্দিন ইংরেজি শব্দ এবং ১৫০টির বেশি প্রয়োজনীয় Phrase ও Sentence Structure শেখানোর লক্ষ্য রয়েছে।",
  ],
  [
    "ক্লাসের বাইরেও কি অনুশীলনের সুযোগ রয়েছে?",
    "হ্যাঁ। Kids Spoken English Course-এ Speaking Homework, Practice Task, Video Activity এবং Learning Materials প্রদান করা হয়।",
  ],
  [
    "ভর্তির আগে কি ডেমো ক্লাস করা যাবে?",
    "Kids Spoken English, IELTS Speaking ও IELTS Writing কোর্সের ডেমো ক্লাস সম্পর্কে বিস্তারিত জানতে আমাদের সঙ্গে যোগাযোগ করুন।",
  ],
  [
    "English Intensive Care Program কী?",
    "যেসব শিক্ষার্থীর ইংরেজিতে বিশেষ দিকনির্দেশনা ও অতিরিক্ত অনুশীলন প্রয়োজন, তাদের জন্য ছোট ব্যাচে নিবিড় পাঠদানের একটি প্রোগ্রাম।",
  ],
  ["English Intensive Care Program-এ কতজন শিক্ষার্থী থাকে?", "প্রতি ব্যাচে সর্বোচ্চ ১০ জন শিক্ষার্থী থাকে।"],
  ["English Intensive Care Program-এর ফি কত?", "তিন মাসের মোট কোর্স ফি ১৫,০০০ টাকা।"],
  [
    "কোর্স ফি কি কিস্তিতে পরিশোধ করা যাবে?",
    "English Intensive Care Program-এর ফি দুই কিস্তিতে পরিশোধ করা যায়। অন্যান্য কোর্সের পেমেন্টসংক্রান্ত তথ্য জানতে যোগাযোগ করুন।",
  ],
  ["IELTS Speaking Course-এর মেয়াদ ও ফি কত?", "কোর্সের মেয়াদ ২ মাস এবং মোট কোর্স ফি ৪,০০০ টাকা।"],
  [
    "IELTS Speaking Club-এর সুবিধা কত দিনের?",
    "IELTS Speaking Course-এর শিক্ষার্থীরা ৪ মাসের Speaking Club Access পাবেন।",
  ],
  ["IELTS Writing Course-এর মেয়াদ ও ফি কত?", "কোর্সের মেয়াদ ২ মাস এবং মোট কোর্স ফি ৪,০০০ টাকা।"],
  ["কীভাবে কোর্সে ভর্তি হতে পারব?", "ভর্তিসংক্রান্ত তথ্য জানতে 01786558855 নম্বরে WhatsApp-এর মাধ্যমে যোগাযোগ করুন।"],
  ["আরও কোনো প্রশ্ন রয়েছে?", "আমাদের সঙ্গে সরাসরি যোগাযোগ করুন। আমরা কোর্সসংক্রান্ত তথ্য দিয়ে সহায়তা করব।"],
  [
    "Kids Mathematics-এ ভর্তি কি শুরু হয়েছে?",
    "কোর্সটি এখনো চালু হয়নি। চালুর সময় জানতে WhatsApp-এ আমাদের সঙ্গে যোগাযোগ করতে পারেন।",
  ],
  [
    "সন্তানের অগ্রগতি কীভাবে জানব?",
    "প্রতি ক্লাসের পর ৫০ নম্বরের কুইজ ও প্রতি মাসে ২০০ নম্বরের পরীক্ষা হয়। প্রতি ১৫ দিনে অভিভাবক সেশনে অগ্রগতি নিয়ে আলোচনা হয়।",
  ],
  [
    "Writing কোর্সে কী ধরনের লেখা চর্চা করব?",
    "Task 1 ও Task 2 নিয়ে কাজ করবেন। এর মধ্যে ছয় ধরনের প্রবন্ধ লেখার অনুশীলন রয়েছে।",
  ],
  [
    "ডেমো ফর্ম পূরণের পর কী করতে হবে?",
    "WhatsApp খুললে খসড়াটি পড়ে Send চাপুন। টিমের সঙ্গে কথা বলে ডেমোর তারিখ ও সময় নিশ্চিত করুন। শিশুদের জন্য অভিভাবক ফর্মটি পূরণ করবেন।",
  ],
];
const faqGroups = [
  [0, 1, 2, 3, 4, 5, 6, 17],
  [8, 9, 10, 11, 18],
  [12, 13, 14, 19],
  [7, 20, 15, 16],
];

export function Questions() {
  const [group, setGroup] = useState(0);
  useEffect(() => {
    const match = location.hash.match(/^#question-(\d+)$/);
    if (!match) return;
    const n = Number(match[1]),
      index = faqGroups.findIndex((ids) => ids.includes(n));
    if (index < 0) return;
    const frame = requestAnimationFrame(() => {
      if (index !== group) {
        setGroup(index);
        return;
      }
      const item = document.querySelector<HTMLDetailsElement>("#question-" + n);
      if (item) {
        item.open = true;
        item.scrollIntoView({ block: "center" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [group]);
  return (
    <>
      <div className="faq-tabs" role="group" aria-label="FAQ categories">
        {["Kids", "Intensive Care", "IELTS", "Admission"].map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={group === i}
            data-faq={i}
            onClick={() => {
              if (location.hash.startsWith("#question-"))
                history.replaceState(history.state, "", location.pathname + location.search);
              setGroup(i);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div id="faq-list">
        {faqGroups[group].map((n) => (
          <details lang="bn" key={n} id={"question-" + n}>
            <summary>
              {faq[n][0]}
              <Icon name="plus" />
            </summary>
            <p>{faq[n][1]}</p>
          </details>
        ))}
      </div>
    </>
  );
}
