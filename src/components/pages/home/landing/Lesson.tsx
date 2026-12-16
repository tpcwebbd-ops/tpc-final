/*
|-----------------------------------------
| setting up Lesson.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

/* eslint-disable @next/next/no-img-element -- Pre-sized lesson thumbnails. */
import { useState } from "react";

import { Icon } from "./Icon";
const lessons = [
  {
    id: "vocabulary",
    title: "Vocabulary",
    bn: "ছবি দেখে শব্দ শিখি",
    question: "What is on the card?",
    hint: "শিক্ষকের হাতের কার্ডটি দেখুন।",
    options: ["A mango", "An apple", "A banana"],
    answer: 1,
    why: "কার্ডে একটি আপেল আছে। “Apple” শব্দের শুরুতে স্বরধ্বনি থাকায় এর আগে “an” বসে।",
  },
  {
    id: "conversation",
    title: "Conversation",
    bn: "জোড়ায় কথা বলি",
    question: "May I borrow your book?",
    hint: "বইটি দিতে রাজি হলে কী বলবেন?",
    options: ["Sure, here you are.", "I am fine, thank you.", "It is sunny today."],
    answer: 0,
    why: "“Sure, here you are.” অর্থ “অবশ্যই, এই নাও।” কারও হাতে কোনো জিনিস দেওয়ার সময় এভাবে বলা যায়।",
  },
  {
    id: "reading",
    title: "Reading",
    bn: "পড়ে বুঝতে শিখি",
    question: "We read a story together after lunch.",
    hint: "বাক্যটি পড়ুন। গল্পটি কখন পড়া হয়?",
    options: ["Before school", "At bedtime", "After lunch"],
    answer: 2,
    why: "“After lunch” অর্থ দুপুরের খাবারের পর। বাক্যের শেষ অংশ থেকে সময়টি জানা যায়।",
  },
  {
    id: "practice",
    title: "IELTS Speaking",
    bn: "উত্তর সাজাই",
    question: "Do you enjoy reading?",
    hint: "কোন উত্তরে মতামতের সঙ্গে একটি কারণও আছে?",
    options: ["Yes, I do.", "Yes, because stories help me relax.", "My sister has a book."],
    answer: 1,
    why: "“Because” দিয়ে কেন পড়তে ভালো লাগে তা বলা হয়েছে। নিজের একটি ছোট উদাহরণ যোগ করেও উত্তরটি বাড়াতে পারেন।",
  },
];

export function Lesson({ index }: { index: number }) {
  const [choice, setChoice] = useState<number>();
  const item = lessons[index],
    last = index === lessons.length - 1;
  return (
    <>
      <div className="lesson-hero">
        <img alt="" src={"/home/assets/" + item.id + ".webp"} />
        <div>
          <h2 id="dialog-title">{item.title}</h2>
          <span lang="bn">
            {item.bn} · {index + 1} / {lessons.length}
          </span>
        </div>
      </div>
      <h3>{item.question}</h3>
      <p lang="bn">{item.hint}</p>
      <div className="answers">
        {item.options.map((answer, i) => (
          <button
            key={answer}
            className={choice === undefined ? "" : i === item.answer ? "correct" : i === choice ? "incorrect" : ""}
            aria-pressed={choice === i}
            onClick={() => setChoice(i)}
          >
            <b>{"ABC"[i]}</b>
            {answer}
          </button>
        ))}
      </div>
      <div className="feedback" lang="bn" role="status">
        {choice !== undefined && (
          <>
            <b>{choice === item.answer ? "সঠিক উত্তর!" : "সঠিক উত্তর " + item.options[item.answer]}</b> {item.why}
          </>
        )}
      </div>
      <div className="modal-actions">
        <button className="button primary" data-lesson={last ? 0 : index + 1}>
          {last ? "First Lesson" : "Next Lesson"}
          <Icon name="right" />
        </button>
        <button className="button secondary" data-admission="demo" data-id={index === 3 ? "speaking" : "kids"}>
          Book a Demo
        </button>
      </div>
    </>
  );
}
