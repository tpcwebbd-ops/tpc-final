/*
|-----------------------------------------
| setting up courses.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

export const courses = [
  {
    id: "kids",
    title: "Kids Spoken English – Level 1",
    months: "৩",
    count: "২৪টি ক্লাস · ৬–১০ বছর",
    fee: "৫,০০০",
    schedule: "ব্যাচের সময় জানতে যোগাযোগ করুন।",
    topics: [
      "Practical Vocabulary",
      "Sentence Building",
      "Everyday Conversation",
      "Grammar for Speaking",
      "Pronunciation & Reading",
      "Presentation Skills",
      "Confidence Building",
    ],
    subtitle: "English Speaking Course for Kids",
    intro:
      "খেলা, গল্প, কথোপকথন ও আনন্দময় কার্যক্রমের মাধ্যমে শিশুদের ইংরেজিতে কথা বলার দক্ষতা এবং আত্মবিশ্বাস গড়ে তুলতে সহায়তা করা হবে।",
    demo: true,
  },
  {
    id: "math",
    title: "Kids Mathematics",
    months: "",
    count: "",
    fee: "",
    schedule: "বয়সসীমা, সময়সূচি ও ফি জানতে যোগাযোগ করুন।",
    topics: [
      "Basic Mathematical Concepts",
      "Number Sense",
      "Mental Mathematics",
      "Logical Thinking",
      "Problem-Solving Skills",
      "Mathematical Confidence",
    ],
    subtitle: "Learn Mathematics with Understanding",
    intro:
      "সহজ উদাহরণ, আনন্দময় অনুশীলন এবং বাস্তব জীবনের সমস্যা সমাধানের মাধ্যমে শিশুদের গণিতের ধারণা, যুক্তি ও চিন্তাশক্তি বিকাশে সহায়তা করা।",
    demo: false,
  },
  {
    id: "care",
    title: "English Intensive Care Program",
    months: "৩",
    count: "সর্বোচ্চ ১০ জন · দুই কিস্তি",
    fee: "১৫,০০০",
    schedule: "শনি, সোম ও বুধবার · রাত ৮:৩০–৯:৩০",
    topics: [
      "Spoken English",
      "English Grammar",
      "Spelling Bee",
      "English Olympiad",
      "Small Batch Learning",
      "Regular Assessment",
      "Guardian Sessions",
    ],
    subtitle: "Personalized Guidance for English Development",
    intro:
      "যেসব শিক্ষার্থীর ইংরেজি শেখার ক্ষেত্রে অতিরিক্ত অনুশীলন ও বিশেষ দিকনির্দেশনা প্রয়োজন, তাদের জন্য ছোট ব্যাচে নিবিড় পরিচর্যাভিত্তিক একটি কোর্স।",
    demo: false,
  },
  {
    id: "general",
    title: "General Spoken English",
    months: "",
    count: "",
    fee: "",
    schedule: "সিলেবাস, সময়সূচি ও ফি জানতে যোগাযোগ করুন।",
    topics: [
      "Everyday English Conversation",
      "Practical Vocabulary",
      "Sentence Building",
      "Grammar for Speaking",
      "Pronunciation",
      "Speaking Fluency",
      "Communication Skills",
    ],
    subtitle: "Speak English with Confidence",
    intro:
      "ইংরেজি বুঝতে পারলেও কথা বলার সময় আটকে যান? বাস্তব জীবনের কথোপকথন, প্রয়োজনীয় শব্দভান্ডার এবং নিয়মিত অনুশীলনের মাধ্যমে ইংরেজিতে যোগাযোগের দক্ষতা উন্নয়ন করুন।",
    demo: false,
  },
  {
    id: "speaking",
    title: "IELTS Speaking Course",
    months: "২",
    count: "২৪টি ক্লাস · ২৪টি লেকচার শিট",
    fee: "৪,০০০",
    schedule: "রবি, মঙ্গল ও বৃহস্পতিবার · রাত ৯:৩০–১০:৩০",
    topics: [
      "IELTS Speaking Part 1, 2 & 3",
      "Idea Development",
      "Cue Card Preparation",
      "Vocabulary Development",
      "Fluency & Pronunciation",
      "Speaking Practice & Feedback",
    ],
    subtitle: "Speak Naturally. Prepare Confidently.",
    intro:
      "IELTS Speaking-এর তিনটি Part-এর কাঠামোবদ্ধ অনুশীলন, উত্তর সাজানোর কৌশল এবং কার্যকর ফিডব্যাকের মাধ্যমে পরীক্ষার প্রস্তুতি নিন।",
    demo: true,
  },
  {
    id: "writing",
    title: "IELTS Writing Full Course",
    months: "২",
    count: "সপ্তাহে ৩–৪টি ক্লাস",
    fee: "৪,০০০",
    schedule: "শনি, সোম ও বুধবার · রাত ৯:৩০–১০:৩০",
    topics: [
      "Writing Foundation",
      "Vocabulary Development",
      "Sentence & Paragraph Structure",
      "IELTS Writing Task 1",
      "IELTS Writing Task 2",
      "Six Major Essay Types",
    ],
    subtitle: "Write Clearly. Structure Effectively.",
    intro:
      "Writing Foundation, Vocabulary, Task 1 এবং Task 2-এর কাঠামোবদ্ধ পাঠদান ও অনুশীলনের মাধ্যমে IELTS Writing-এর প্রস্তুতি নিন।",
    demo: true,
  },
] as const;
export type Course = (typeof courses)[number];
export function findCourse(id?: string) {
  return courses.find((course) => course.id === id);
}
export const amount = (course: Course) => (course.fee ? "৳" + course.fee : "জানুন");
