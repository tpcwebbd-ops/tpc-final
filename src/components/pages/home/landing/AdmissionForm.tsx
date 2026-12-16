/*
|-----------------------------------------
| setting up AdmissionForm.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

/* eslint-disable @next/next/no-img-element -- Pre-sized course thumbnails. */
import { useState, type FormEvent } from "react";

import { courses, findCourse, amount } from "./courses";
import { Icon } from "./Icon";
const requests = {
  join: [
    "Enroll Now",
    "ভর্তির আবেদন",
    "কোর্সের তথ্য মিলিয়ে নিন। WhatsApp-এ বার্তা পাঠালে ভর্তি ও পরবর্তী ব্যাচের বিষয়ে টিমের সঙ্গে কথা বলতে পারবেন।",
  ],
  ask: [
    "Free Class Availability",
    "ফ্রি ক্লাসের খোঁজ",
    "এই কোর্সে ফ্রি ক্লাসের সুযোগ ও সময় জানতে আমাদের WhatsApp-এ জিজ্ঞেস করুন।",
  ],
  demo: [
    "Book a Free Demo Class",
    "ফ্রি ডেমো ক্লাসের আবেদন",
    "ডেমো ক্লাসের সময় জেনে নিন। শিশুদের ক্ষেত্রে ফর্মটি অভিভাবক পূরণ করবেন।",
  ],
  enroll: [
    "Course Enquiry",
    "কোর্সের তথ্য ও ভর্তি",
    "কোর্স বেছে নিয়ে আমাদের কাছে ফি ও পরবর্তী ব্যাচের সময় জেনে নিন।",
  ],
  contact: ["Contact Us", "যোগাযোগ", "কোর্স, ডেমো ক্লাস বা ভর্তি নিয়ে প্রশ্ন লিখুন।"],
  feedback: [
    "Share Your Feedback",
    "ক্লাস সম্পর্কে মতামত",
    "একজন শিক্ষার্থী বা অভিভাবক হিসেবে ক্লাসের অভিজ্ঞতা জানান।",
  ],
};
const labels = {
  student: "শিক্ষার্থী",
  guardian: "অভিভাবক",
  age: "বয়স",
  name: "নাম",
  phone: "ফোন",
  whatsapp: "WhatsApp",
  email: "ইমেইল",
  subject: "বিষয়",
  message: "বার্তা",
};

export type RequestType = keyof typeof requests;
export function isRequest(value?: string): value is RequestType {
  return !!value && Object.hasOwn(requests, value);
}
export function AdmissionForm({ type, id, prompt }: { type: RequestType; id?: string; prompt?: string }) {
  const demo = type === "demo",
    contact = type === "contact",
    feedback = type === "feedback";
  const options = courses.filter((c) =>
    demo ? c.demo : type === "ask" ? !c.demo : type === "join" || feedback ? c.id !== "math" : true,
  );
  const [selected, setSelected] = useState<string>(
    options.find((c) => c.id === id)?.id ?? (contact ? "" : options[0].id),
  );
  const course = findCourse(selected);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const lines = ["আসসালামু আলাইকুম।", requests[type][1], course?.title];
    for (const [key, label] of Object.entries(labels)) {
      const value = data.get(key)?.toString().trim();
      if (value) lines.push(label + " – " + value);
    }
    if (type === "demo") lines.push("পরবর্তী ডেমো ক্লাসের সময় জানাবেন কি?");
    if (type === "join")
      lines.push("আমি এই কোর্সে ভর্তি হতে চাই। পরবর্তী ব্যাচে আসন ও ভর্তির প্রক্রিয়া সম্পর্কে জানাবেন কি?");
    if (type === "ask") lines.push("এই কোর্সে কি ফ্রি ক্লাস করার সুযোগ আছে? থাকলে কীভাবে অংশ নিতে পারি জানাবেন কি?");
    if (type === "enroll") lines.push("কোর্সের ফি ও পরবর্তী ব্যাচের সময় জানাবেন কি?");
    window.open(
      "https://wa.me/8801786558855?text=" + encodeURIComponent(lines.filter(Boolean).join("\n")),
      "_blank",
      "noopener,noreferrer",
    );
  }
  return (
    <>
      <h2 id="dialog-title">{requests[type][0]}</h2>
      <form className="message-form" onSubmit={submit} lang="bn">
        <p>{requests[type][2]}</p>
        <label>
          কোর্স নির্বাচন করুন
          <div className="select-box">
            <select name="course" value={selected} onChange={(e) => setSelected(e.target.value)}>
              {contact && <option value="">সাধারণ প্রশ্ন</option>}
              {options.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <Icon name="down" />
          </div>
        </label>
        {course && (
          <div className="current-choice" aria-live="polite">
            <img alt="" src={"/home/assets/" + course.id + ".webp"} />
            <div>
              <strong>
                {demo
                  ? "ফ্রি ডেমো ক্লাস"
                  : course.id === "math"
                    ? "Coming Soon"
                    : course.fee
                      ? "কোর্স ফি " + amount(course)
                      : "ফি ও মেয়াদ জানতে যোগাযোগ করুন"}
              </strong>
              {course.months && (
                <>
                  <span>
                    {course.months} মাস · {course.count}
                  </span>
                  <span>{course.schedule}</span>
                </>
              )}
            </div>
          </div>
        )}
        <div className="form-grid">
          {demo && (
            <>
              <label>
                শিক্ষার্থীর নাম
                <input name="student" maxLength={100} required />
              </label>
              <label>
                শিক্ষার্থীর বয়স
                <input name="age" type="number" min={1} max={100} required />
              </label>
              {selected === "kids" && (
                <label>
                  অভিভাবকের নাম
                  <input name="guardian" maxLength={100} required />
                </label>
              )}
            </>
          )}
          {type === "join" && (
            <label>
              শিক্ষার্থী বা অভিভাবকের নাম (ঐচ্ছিক)
              <input name="name" maxLength={100} />
            </label>
          )}
          {(contact || feedback) && (
            <label>
              {feedback ? "শিক্ষার্থী বা অভিভাবকের নাম" : "আপনার নাম"}
              <input name="name" maxLength={100} required />
            </label>
          )}
          {(contact || demo) && (
            <label>
              যোগাযোগের নম্বর
              <input name="phone" type="tel" pattern="[+০-৯0-9 ]{8,20}" title="সঠিক ফোন নম্বর লিখুন" required />
            </label>
          )}
          {demo && (
            <label>
              WhatsApp নম্বর (ভিন্ন হলে)
              <input name="whatsapp" type="tel" pattern="[+০-৯0-9 ]{8,20}" />
            </label>
          )}
          {contact && (
            <>
              <label>
                ইমেইল (ঐচ্ছিক)
                <input type="email" name="email" maxLength={100} />
              </label>
              <label>
                বিষয়
                <input name="subject" required maxLength={100} />
              </label>
            </>
          )}
        </div>
        <label>
          {feedback ? "আপনার অভিজ্ঞতা" : contact ? "আপনার বার্তা" : "অতিরিক্ত তথ্য (ঐচ্ছিক)"}
          <textarea name="message" rows={2} maxLength={600} required={feedback || contact} placeholder={prompt} />
        </label>
        {demo && (
          <label className="agree">
            <input type="checkbox" required />
            কোর্স ও ডেমো ক্লাসের জন্য এই তথ্য ব্যবহার করে আমার সঙ্গে যোগাযোগ করতে সম্মতি দিচ্ছি।
          </label>
        )}
        <div className="modal-actions">
          <button type="submit" className="button primary">
            <Icon name="whatsapp" />
            WhatsApp-এ বার্তা প্রস্তুত করুন
          </button>
          <a className="button secondary" href="tel:+8801786558855">
            <Icon name="phone" />
            01786 558855
          </a>
        </div>
        <p className="fine">WhatsApp খুললে বার্তা দেখে Send চাপুন। এই সাইটে ফর্মের তথ্য সংরক্ষণ করা হয় না।</p>
      </form>
    </>
  );
}
