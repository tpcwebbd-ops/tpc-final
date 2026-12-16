/*
|-----------------------------------------
| setting up Information.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

import { Icon } from "./Icon";
export const examples = [
  <>
    <h2 id="dialog-title" lang="en">
      What’s your favourite fruit?
    </h2>
    <p className="j-answer" lang="en">
      My favourite fruit is mango. I like it because it’s sweet.
    </p>
    <h3 lang="en">English &amp; Communication Skills</h3>
    <ul className="benefits">
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Speaking Fluency
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Practical Vocabulary
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Grammar Accuracy
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Clear Pronunciation
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Reading Fluency
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Conversation Skills
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Presentation Skills
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Communication Confidence
      </li>
    </ul>
  </>,
  <>
    <h2 id="dialog-title" lang="en">
      12 ÷ 3 = ?
    </h2>
    <p className="j-answer" lang="bn">
      প্রত্যেকে ৪টি করে ব্লক পাবে। তিনটি দলে ৪টি করে রাখলে ৪ + ৪ + ৪ = ১২।
    </p>
    <h3 lang="en">Mathematical &amp; Thinking Skills</h3>
    <ul className="benefits">
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Mathematical Understanding
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Numerical Skills
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Logical Thinking
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Analytical Thinking
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Problem-Solving Skills
      </li>
    </ul>
    <small className="j-soon" lang="en">
      Kids Mathematics · Coming Soon
    </small>
  </>,
  <>
    <h2 id="dialog-title" lang="en">
      Let me tell you about my picture.
    </h2>
    <p className="j-answer" lang="en">
      I drew a house. I used red for the roof. My favourite part is the big green tree.
    </p>
    <h3 lang="en">Personal Development</h3>
    <ul className="benefits">
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Confidence Building
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Independent Thinking
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Learning Discipline
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Active Participation
      </li>
      <li>
        <i data-icon="check">
          <Icon name="check" />
        </i>
        Effective Communication
      </li>
    </ul>
  </>,
];
export function About() {
  return (
    <>
      <h2 id="dialog-title" lang="en">
        Empowering Learners.
        <br />
        Building Confidence.
      </h2>
      <p>
        TestPrep Center একটি দক্ষতাভিত্তিক শিক্ষাপ্রতিষ্ঠান, যেখানে শিক্ষার্থীদের বাস্তব জ্ঞান, ইংরেজি, গণিত, যোগাযোগ
        দক্ষতা এবং আত্মবিশ্বাস উন্নয়নে গুরুত্ব দেওয়া হয়।
      </p>
      <div>
        <h3 lang="bn">শেখার উদ্দেশ্য</h3>
        <p>
          সহজ, আনন্দময় ও কার্যকর শিক্ষার মাধ্যমে শিক্ষার্থীদের জ্ঞান, দক্ষতা, চিন্তাশক্তি এবং আত্মবিশ্বাস বিকাশে
          সহায়তা করা।
        </p>
      </div>
      <div>
        <h3 lang="bn">আমাদের স্বপ্ন</h3>
        <p>
          এমন একটি শিক্ষার পরিবেশ তৈরি করা, যেখানে শিক্ষার্থীরা প্রশ্ন করতে, ভুল থেকে শিখতে, নিজের দক্ষতা উন্নত করতে এবং
          আত্মবিশ্বাসের সঙ্গে সামনে এগিয়ে যেতে পারে।
        </p>
      </div>
      <div>
        <h3>Our Core Values</h3>
        <details>
          <summary>
            Learning with Understanding
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>মুখস্থ করার পরিবর্তে বিষয়গুলো বুঝে শেখার ওপর গুরুত্ব দেওয়া।</p>
          </div>
        </details>
        <details>
          <summary>
            Practical Education
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>শেখা জ্ঞান বাস্তব জীবনে ব্যবহার করার অভ্যাস তৈরি করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Continuous Improvement
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>নিয়মিত অনুশীলনের মাধ্যমে ধাপে ধাপে দক্ষতা উন্নয়ন করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Respect &amp; Responsibility
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>শিক্ষার্থীদের প্রতি সম্মান প্রদর্শন এবং দায়িত্বশীল শিক্ষার পরিবেশ তৈরি করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Student-Centered Learning
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>শিক্ষার্থীদের শেখার প্রয়োজন ও অগ্রগতিকে গুরুত্ব দেওয়া।</p>
          </div>
        </details>
        <details>
          <summary>
            Confidence Through Practice
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>অনুশীলন ও অংশগ্রহণের মাধ্যমে আত্মবিশ্বাস গড়ে তুলতে সহায়তা করা।</p>
          </div>
        </details>
      </div>
      <div>
        <h3>Why TestPrep?</h3>
        <details>
          <summary>
            Structured Curriculum
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>পরিকল্পিত সিলেবাস ও ধাপে ধাপে পাঠদানের মাধ্যমে শিক্ষার্থীদের শেখার ভিত্তি শক্তিশালী করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Interactive Learning
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>প্রশ্নোত্তর, কথোপকথন, বাস্তব উদাহরণ ও অংশগ্রহণমূলক কার্যক্রমের মাধ্যমে শেখাকে আরও আনন্দময় করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Practical Skills Development
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>মুখস্থনির্ভর শিক্ষার পরিবর্তে বাস্তব জীবনে জ্ঞান ও দক্ষতা ব্যবহারের ওপর গুরুত্ব দেওয়া।</p>
          </div>
        </details>
        <details>
          <summary>
            Regular Practice
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>নিয়মিত অনুশীলনের মাধ্যমে শেখা বিষয়গুলো আরও ভালোভাবে বুঝতে এবং মনে রাখতে সহায়তা করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Teacher Guidance
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>শিক্ষার্থীদের শেখার সমস্যা ও দুর্বলতা বুঝে প্রয়োজনীয় দিকনির্দেশনা প্রদান করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Confidence Building
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>ভুল থেকে শেখা, প্রশ্ন করা এবং আত্মবিশ্বাসের সঙ্গে নিজের ভাবনা প্রকাশ করার অভ্যাস গড়ে তোলা।</p>
          </div>
        </details>
        <details>
          <summary>
            Supportive Learning Environment
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>শিক্ষার্থীরা যেন নির্ভয়ে শেখার কার্যক্রমে অংশগ্রহণ করতে পারে, সে জন্য উৎসাহব্যঞ্জক পরিবেশ তৈরি করা।</p>
          </div>
        </details>
        <details>
          <summary>
            Learning Progress
            <i data-icon="plus">
              <Icon name="plus" />
            </i>
          </summary>
          <div className="expand">
            <p>শিক্ষার্থীদের শেখার অগ্রগতি পর্যবেক্ষণ ও উন্নয়নের সুযোগ তৈরি করা।</p>
          </div>
        </details>
      </div>
      <div className="modal-actions">
        <button className="button primary" data-compare="">
          Our Courses
        </button>
        <button className="button secondary" data-admission="demo">
          Book a Free Demo
        </button>
      </div>
    </>
  );
}
