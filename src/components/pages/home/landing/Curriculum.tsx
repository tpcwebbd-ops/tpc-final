/*
|-----------------------------------------
| setting up Curriculum.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

import { Icon } from "./Icon";
export const curriculum = {
  kids: (
    <>
      <h2>Course Curriculum</h2>
      <details>
        <summary>
          Course Overview
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            ইংরেজি শেখার ক্ষেত্রে শুধু শব্দ ও ব্যাকরণের নিয়ম মুখস্থ করা যথেষ্ট নয়। শেখা বিষয়গুলো বাস্তব কথোপকথনে
            ব্যবহার করার অভ্যাসও গুরুত্বপূর্ণ।
          </p>
          <p>
            আমাদের Kids Spoken English Course-এ শিশুরা বয়সোপযোগী উদাহরণ, প্রশ্নোত্তর, আনন্দময় কার্যক্রম এবং নিয়মিত
            অনুশীলনের মাধ্যমে ইংরেজিতে যোগাযোগ করতে শিখবে।
          </p>
          <p>
            কোর্সটি এমনভাবে সাজানো হয়েছে, যাতে শিশুরা ধাপে ধাপে শব্দ শেখা থেকে শুরু করে বাক্য তৈরি, কথোপকথন এবং নিজের
            ভাবনা উপস্থাপনের অনুশীলন করতে পারে।
          </p>
        </div>
      </details>
      <details>
        <summary>
          Who Is This Course For?
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              ৬–১০ বছর বয়সী শিশু।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা ইংরেজি শেখা শুরু করছে।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা ইংরেজি বুঝতে পারে, কিন্তু কথা বলতে দ্বিধা বোধ করে।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা ইংরেজিতে বাক্য তৈরি ও প্রশ্নের উত্তর দেওয়ার অনুশীলন করতে চায়।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা Vocabulary, Grammar ও Pronunciation উন্নত করতে চায়।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা ইংরেজিতে নিজের পরিচয় ও ভাবনা উপস্থাপন করতে চায়।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা আনন্দময় পরিবেশে ইংরেজি শেখার অভ্যাস তৈরি করতে চায়।
            </li>
          </ul>
        </div>
      </details>
      <details>
        <summary>
          Practical Vocabulary Development
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Learn Words. Use Them in Real Life.</p>
          <p>
            শিশুরা ৬০০–৮০০টি দৈনন্দিন ইংরেজি শব্দ শিখবে এবং সেগুলো বাস্তব জীবনের কথোপকথনে ব্যবহার করার অনুশীলন করবে।
          </p>
          <p>
            শব্দ শেখানো হবে পরিচিত পরিবেশ ও বিষয়ের মাধ্যমে, যেমন পরিবার, স্কুল, বন্ধুবান্ধব, দৈনন্দিন কাজ এবং শিশুর
            পছন্দের বিষয়।
          </p>
          <h4>Learning Process</h4>
          <p>01. Listen &amp; Understand</p>
          <p>02. Learn &amp; Remember</p>
          <p>03. Use in Sentences</p>
          <p>04. Speak with Confidence</p>
          <p>Learning Outcome: দৈনন্দিন কথোপকথনে প্রয়োজনীয় শব্দ ব্যবহার করার দক্ষতা।</p>
        </div>
      </details>
      <details>
        <summary>
          Sentence Building &amp; Useful Expressions
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Build Sentences. Express Your Ideas.</p>
          <p>
            শিশুরা ১৫০টির বেশি প্রয়োজনীয় Phrase ও Sentence Structure-এর মাধ্যমে বাক্য তৈরি, প্রশ্ন করা, উত্তর দেওয়া
            এবং নিজের অনুভূতি প্রকাশ করার অনুশীলন করবে।
          </p>
          <h4>Examples</h4>
          <p>What do you like?</p>
          <p>I like playing football.</p>
          <p>How are you today?</p>
          <p>I am happy today.</p>
          <p>May I come in?</p>
          <p>Can you help me?</p>
          <p>Learning Outcome: সহজ ও অর্থপূর্ণ ইংরেজি বাক্য তৈরি করার দক্ষতা।</p>
        </div>
      </details>
      <details>
        <summary>
          Real-Life Conversation Practice
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Learn English Through Conversation.</p>
          <p>
            বাস্তব জীবনের বিভিন্ন পরিস্থিতিতে ইংরেজিতে প্রশ্ন করা, উত্তর দেওয়া এবং কথোপকথন চালিয়ে যাওয়ার অনুশীলন করবে
            শিশুরা।
          </p>
          <h4>Learning Activities</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Question &amp; Answer
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Pair Conversation
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Role-Playing
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Situation-Based Speaking
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Interactive Activities
            </li>
          </ul>
          <h4>Example Situations</h4>
          <p>At School</p>
          <p>At Home</p>
          <p>With Friends</p>
          <p>At a Shop</p>
          <p>Introducing Yourself</p>
          <p>Learning Outcome: পরিচিত পরিস্থিতিতে ইংরেজিতে যোগাযোগ করার দক্ষতা।</p>
        </div>
      </details>
      <details>
        <summary>
          Practical Grammar &amp; Tenses
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Learn Grammar Through Speaking.</p>
          <p>
            শিশুরা কঠিন নিয়ম মুখস্থ করার পরিবর্তে বাস্তব উদাহরণ ও কথোপকথনের মাধ্যমে Present, Past এবং Future Tense-এর
            ব্যবহার শিখবে।
          </p>
          <h4>Present Tense</h4>
          <p>I play football every day.</p>
          <h4>Past Tense</h4>
          <p>I played football yesterday.</p>
          <h4>Future Tense</h4>
          <p>I will play football tomorrow.</p>
          <p>Learning Outcome: দৈনন্দিন কথোপকথনে প্রয়োজনীয় Grammar ও Tense ব্যবহার করা।</p>
        </div>
      </details>
      <details>
        <summary>
          Natural Word Combinations
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Use the Right Words Together.</p>
          <p>
            কোন শব্দের সঙ্গে কোন শব্দ ব্যবহার করলে ইংরেজি আরও স্বাভাবিক শোনায়, তা বয়সোপযোগী উদাহরণের মাধ্যমে শেখানো
            হবে।
          </p>
          <h4>Examples</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Do homework
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Make friends
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Take a break
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Read a book
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Have breakfast
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Play a game
            </li>
          </ul>
          <p>Learning Outcome: স্বাভাবিক ও প্রাসঙ্গিক শব্দের সমন্বয়ে ইংরেজি বলার দক্ষতা।</p>
        </div>
      </details>
      <details>
        <summary>
          Natural Speaking &amp; Contractions
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Speak Naturally and Clearly.</p>
          <p>
            দৈনন্দিন ইংরেজি কথোপকথনে প্রচলিত Contractions-এর ব্যবহার শিখে শিশুরা আরও সহজ ও স্বাভাবিকভাবে কথা বলার
            অনুশীলন করবে।
          </p>
          <h4>Examples</h4>
          <p>I am → I&apos;m</p>
          <p>I will → I&apos;ll</p>
          <p>Do not → Don&apos;t</p>
          <p>Cannot → Can&apos;t</p>
          <p>We are → We&apos;re</p>
          <p>Learning Outcome: ইংরেজিতে স্বাভাবিকভাবে কথা বলার অভ্যাস তৈরি করা।</p>
        </div>
      </details>
      <details>
        <summary>
          Presentation &amp; Public Speaking
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Express Yourself with Confidence.</p>
          <p>
            শিশুরা নিজের পরিচয়, পরিবার, স্কুল, প্রিয় বিষয় এবং দৈনন্দিন অভিজ্ঞতা নিয়ে ইংরেজিতে ভাবনা সাজিয়ে
            উপস্থাপনের অনুশীলন করবে।
          </p>
          <h4>Presentation Topics</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              About Myself
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              My Family
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              My School
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              My Best Friend
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              My Favourite Hobby
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              My Daily Routine
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              My Favourite Activity
            </li>
          </ul>
          <p>Learning Outcome: শ্রোতার সামনে নিজের বক্তব্য স্পষ্টভাবে উপস্থাপন করার আত্মবিশ্বাস।</p>
        </div>
      </details>
      <details>
        <summary>
          Reading Fluency &amp; Pronunciation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Read Clearly. Speak Naturally.</p>
          <p>
            নিয়মিত Reading Practice-এর মাধ্যমে শিশুরা শব্দের উচ্চারণ, বাক্যের ছন্দ এবং স্বাভাবিক গতিতে পড়ার অনুশীলন
            করবে।
          </p>
          <h4>Learning Focus</h4>
          <ul className="benefits">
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
              Word Stress
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Sentence Rhythm
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Natural Reading Flow
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Reading Fluency
            </li>
          </ul>
          <p>Learning Outcome: আরও স্পষ্ট উচ্চারণে ও স্বাভাবিক গতিতে ইংরেজি পড়ার দক্ষতা।</p>
        </div>
      </details>
      <details>
        <summary>
          Situational &amp; Spontaneous Speaking
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Think. Respond. Speak.</p>
          <p>
            পরিচিত বিষয়, ব্যক্তিগত অভিজ্ঞতা এবং বাস্তব জীবনের পরিস্থিতি নিয়ে তাৎক্ষণিকভাবে ইংরেজিতে কথা বলার অনুশীলন
            করবে শিশুরা।
          </p>
          <h4>Practice Topics</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              School Activities
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Personal Achievements
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Everyday Experiences
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Favourite Things
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Familiar Situations
            </li>
          </ul>
          <p>Learning Outcome: পরিচিত বিষয় নিয়ে কম প্রস্তুতিতে ইংরেজিতে নিজের ভাবনা প্রকাশ করার দক্ষতা।</p>
        </div>
      </details>
      <details>
        <summary>
          Camera Confidence &amp; Video Presentation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Feel Comfortable Presenting on Camera.</p>
          <p>
            ছোট Speaking Task এবং Video Presentation-এর মাধ্যমে শিশুরা ক্যামেরার সামনে স্পষ্টভাবে কথা বলা ও নিজের ভাবনা
            উপস্থাপন করার অনুশীলন করবে।
          </p>
          <h4>Learning Activities</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Self-Introduction
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Short Speaking Tasks
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Topic-Based Presentation
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Video Homework
            </li>
          </ul>
          <p>শিশুদের ভিডিও কার্যক্রম অভিভাবকের সম্মতি ও তত্ত্বাবধানে পরিচালিত হবে।</p>
          <p>Learning Outcome: ক্যামেরার সামনে স্বচ্ছন্দভাবে ইংরেজিতে কথা বলার অভ্যাস।</p>
        </div>
      </details>
      <details>
        <summary>
          Home Practice &amp; Learning Support
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            শিশুদের ইংরেজি শেখার ধারাবাহিকতা বজায় রাখতে নিয়মিত বাড়ির অনুশীলন ও Learning Materials প্রদান করা হবে।
          </p>
          <h4>Learning Support Includes</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Weekly Speaking Homework
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Practice Tasks
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Video Activities
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Learning Materials
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              WhatsApp Group Support
            </li>
          </ul>
          <p>
            অভিভাবকদের মাধ্যমে প্রয়োজনীয় নির্দেশনা ও অনুশীলনের উপকরণ পৌঁছে দেওয়া হবে, যাতে শিশুরা বাড়িতেও ইংরেজি
            ব্যবহারের অভ্যাস তৈরি করতে পারে।
          </p>
        </div>
      </details>
      <details>
        <summary>
          Expected Learning Outcomes
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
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
              Sentence Building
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
              Situational Speaking
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Camera Confidence
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Overall Communication Confidence
            </li>
          </ul>
          <h4>Our Ultimate Goal</h4>
          <p>প্রতিটি শিশু যেন ইংরেজিতে নিজের চিন্তা, অনুভূতি ও অভিজ্ঞতা আত্মবিশ্বাসের সঙ্গে প্রকাশ করতে পারে।</p>
        </div>
      </details>
      <details>
        <summary>
          Why Learn English From An Early Age?
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            শিশুরা যখন আনন্দের সঙ্গে একটি ভাষা শেখে এবং নিয়মিত ব্যবহার করে, তখন সেই ভাষায় যোগাযোগ করার অভ্যাস ধীরে
            ধীরে তৈরি হয়।
          </p>
          <p>
            ইংরেজিতে যোগাযোগের দক্ষতা শিশুকে স্কুলের পড়াশোনা, উপস্থাপনা, নতুন কিছু শেখা এবং বিভিন্ন পরিবেশে নিজের ভাবনা
            প্রকাশ করতে সহায়তা করে।
          </p>
          <p>
            TestPrep Center-এ আমরা মুখস্থনির্ভর শিক্ষার পরিবর্তে বাস্তব অনুশীলন, প্রশ্নোত্তর এবং অংশগ্রহণমূলক শিক্ষাকে
            গুরুত্ব দিই।
          </p>
        </div>
      </details>
    </>
  ),
  math: (
    <>
      <h2>Proposed Curriculum</h2>
      <details>
        <summary>
          Our Learning Approach
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            আমরা চাই শিশুরা শুধু গণিতের উত্তর মুখস্থ না করে বুঝতে শিখুক কেন এবং কীভাবে একটি সমস্যার সমাধান করতে হয়।
          </p>
          <p>গণিতের প্রতি আগ্রহ, বোঝার ক্ষমতা এবং আত্মবিশ্বাস তৈরি করাই এই কোর্সের মূল লক্ষ্য।</p>
        </div>
      </details>
      <details>
        <summary>
          Basic Mathematical Concepts
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>গণিতের প্রাথমিক বিষয়গুলো সহজভাবে বোঝার অনুশীলন।</p>
        </div>
      </details>
      <details>
        <summary>
          Number Sense
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>সংখ্যা চেনা, সংখ্যার সম্পর্ক বোঝা এবং সংখ্যার ব্যবহার।</p>
        </div>
      </details>
      <details>
        <summary>
          Mental Mathematics
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>বয়সোপযোগী পদ্ধতিতে মানসিক গণনার দক্ষতা উন্নয়ন।</p>
        </div>
      </details>
      <details>
        <summary>
          Logical Thinking
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>বিভিন্ন সমস্যা ও কার্যক্রমের মাধ্যমে যুক্তিভিত্তিক চিন্তার অভ্যাস তৈরি করা।</p>
        </div>
      </details>
      <details>
        <summary>
          Problem-Solving Skills
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>সমস্যা বুঝে ধাপে ধাপে সমাধান করার অনুশীলন।</p>
        </div>
      </details>
      <details>
        <summary>
          Everyday Mathematics
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>বাস্তব জীবনের বিভিন্ন পরিস্থিতিতে গণিতের ব্যবহার বোঝা।</p>
        </div>
      </details>
      <details>
        <summary>
          Expected Learning Outcomes
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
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
              Number Skills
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
              Mental Calculation
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Problem-Solving Skills
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Mathematical Confidence
            </li>
          </ul>
        </div>
      </details>
    </>
  ),
  care: (
    <>
      <h2>Course Curriculum</h2>
      <details>
        <summary>
          Who Is This Program For?
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <h4>এই প্রোগ্রামটি তাদের জন্য, যারা</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              ইংরেজিতে কথা বলার দক্ষতা উন্নয়ন করতে চায়।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Grammar-এর ভিত্তি শক্তিশালী করতে চায়।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Spelling Bee-এর প্রস্তুতি নিতে চায়।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              English Olympiad-এর প্রস্তুতি নিতে চায়।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              অতিরিক্ত অনুশীলন ও শিক্ষকের দিকনির্দেশনা প্রয়োজন অনুভব করে।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              ছোট ব্যাচে নিবিড়ভাবে ইংরেজি শিখতে চায়।
            </li>
          </ul>
        </div>
      </details>
      <details>
        <summary>
          Spoken English
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            বাস্তব জীবনের কথোপকথন, বাক্য তৈরি এবং নিয়মিত Speaking Practice-এর মাধ্যমে ইংরেজিতে যোগাযোগের দক্ষতা
            উন্নয়ন।
          </p>
        </div>
      </details>
      <details>
        <summary>
          English Grammar
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>প্রয়োজনীয় Grammar, Sentence Structure এবং ইংরেজি ভাষার সঠিক ব্যবহার শেখা।</p>
        </div>
      </details>
      <details>
        <summary>
          Spelling Bee Preparation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>শব্দের বানান, Vocabulary এবং Spelling Practice-এর মাধ্যমে Spelling Bee-এর প্রস্তুতি।</p>
        </div>
      </details>
      <details>
        <summary>
          English Olympiad Preparation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>ইংরেজি ভাষার বিভিন্ন বিষয়ভিত্তিক অনুশীলনের মাধ্যমে English Olympiad-এর প্রস্তুতি।</p>
        </div>
      </details>
      <details>
        <summary>
          Special Program Features
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <h4>Small Batch Learning</h4>
          <p>প্রতি ব্যাচে সর্বোচ্চ ১০ জন শিক্ষার্থী থাকবে।</p>
          <h4>Regular Mini Lessons</h4>
          <p>সপ্তাহে ৬ দিন ছোট লেসনের মাধ্যমে শেখার ধারাবাহিকতা বজায় রাখা হবে।</p>
          <h4>Additional Learning Materials</h4>
          <p>নির্ধারিত দিনে অতিরিক্ত Lecture Sheets প্রদান করা হবে।</p>
          <h4>Teacher Support</h4>
          <p>সপ্তাহে ৬ দিন শিক্ষকের সহায়তা পাওয়ার সুযোগ থাকবে।</p>
          <h4>Guardian Sessions</h4>
          <p>প্রতি ১৫ দিনে অভিভাবকদের সঙ্গে সেশন অনুষ্ঠিত হবে।</p>
          <h4>Regular Assessment</h4>
          <p>কুইজ ও মাসিক পরীক্ষার মাধ্যমে শিক্ষার্থীদের শেখার অগ্রগতি মূল্যায়ন করা হবে।</p>
        </div>
      </details>
      <details>
        <summary>
          Assessment &amp; Progress Evaluation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <h4>Class Quiz</h4>
          <p>প্রতিটি ক্লাসের পর ৫০ নম্বরের একটি কুইজ।</p>
          <h4>Monthly Final Test</h4>
          <p>প্রতি মাসে ২০০ নম্বরের একটি চূড়ান্ত পরীক্ষা।</p>
          <h4>Total Monthly Assessment Marks</h4>
          <p>তিন মাসের মাসিক পরীক্ষার মোট নম্বর ৬০০।</p>
          <p>ক্লাস কুইজের নম্বর এর বাইরে গণনা করা হবে।</p>
        </div>
      </details>
      <details>
        <summary>
          Course Information
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Course Duration: 3 Months</p>
          <p>Class Days: Saturday, Monday &amp; Wednesday</p>
          <p>Class Time: 8:30 PM – 9:30 PM</p>
          <p>Extra Lecture Sheets: Saturday, Sunday, Tuesday &amp; Thursday</p>
          <p>Mini Lessons: 6 Days a Week</p>
          <p>Teacher Support: 6 Days a Week</p>
          <p>Guardian Sessions: Every 15 Days</p>
          <p>Batch Size: Maximum 10 Students</p>
          <p>Course Instructor: Sharif Russel</p>
        </div>
      </details>
      <details>
        <summary>
          Course Fee &amp; Payment
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Total Course Fee: BDT 15,000</p>
          <p>Payment Method: Two Installments</p>
          <p>First Installment: BDT 10,000 at Admission</p>
          <p>Second Installment: BDT 5,000 Later</p>
        </div>
      </details>
    </>
  ),
  general: (
    <>
      <h2>Proposed Curriculum</h2>
      <details>
        <summary>
          Who Is This Course For?
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা ইংরেজিতে কথা বলার দক্ষতা উন্নত করতে চান।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা ইংরেজি বুঝতে পারেন, কিন্তু সাবলীলভাবে বলতে পারেন না।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা পড়াশোনা বা কর্মক্ষেত্রে ইংরেজি ব্যবহার করতে চান।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা Vocabulary, Grammar ও Pronunciation উন্নত করতে চান।
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              যারা বাস্তব জীবনে ইংরেজি ব্যবহারে আত্মবিশ্বাসী হতে চান।
            </li>
          </ul>
        </div>
      </details>
      <details>
        <summary>
          Everyday English Conversation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>দৈনন্দিন জীবনের বিভিন্ন পরিস্থিতিতে ইংরেজিতে কথোপকথনের অনুশীলন।</p>
        </div>
      </details>
      <details>
        <summary>
          Practical Vocabulary
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>প্রয়োজনীয় ইংরেজি শব্দ ও অভিব্যক্তি শেখা এবং ব্যবহার করা।</p>
        </div>
      </details>
      <details>
        <summary>
          Sentence Building
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>সহজ ও অর্থপূর্ণ বাক্য তৈরির দক্ষতা উন্নয়ন।</p>
        </div>
      </details>
      <details>
        <summary>
          Grammar for Speaking
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>কথোপকথনে প্রয়োজনীয় Grammar-এর ব্যবহার শেখা।</p>
        </div>
      </details>
      <details>
        <summary>
          Pronunciation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>স্পষ্ট ও বোধগম্য উচ্চারণের অনুশীলন।</p>
        </div>
      </details>
      <details>
        <summary>
          Speaking Fluency
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>নিয়মিত অনুশীলনের মাধ্যমে স্বাভাবিকভাবে কথা বলার দক্ষতা উন্নয়ন।</p>
        </div>
      </details>
      <details>
        <summary>
          Presentation &amp; Communication
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>নিজের ভাবনা ও বক্তব্য আত্মবিশ্বাসের সঙ্গে উপস্থাপনের অনুশীলন।</p>
        </div>
      </details>
      <details>
        <summary>
          Expected Learning Outcomes
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Everyday Communication Skills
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
              Sentence Building
            </li>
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
              Clear Pronunciation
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
              Presentation Skills
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Communication Confidence
            </li>
          </ul>
        </div>
      </details>
    </>
  ),
  speaking: (
    <>
      <h2>Course Curriculum</h2>
      <details>
        <summary>
          Who Is This Course For?
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <h4>This course is suitable for learners who</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Struggle to speak English fluently.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Find it difficult to generate relevant ideas.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Feel nervous while answering cue card questions.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Frequently pause while speaking.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Want to improve vocabulary and grammar.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Want to develop clearer pronunciation.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Want to prepare for a higher IELTS Speaking band score.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Need structured speaking practice and feedback.
            </li>
          </ul>
        </div>
      </details>
      <details>
        <summary>
          Part 1 — Introduction and Interview
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Learn to answer familiar questions clearly, naturally, and confidently.</p>
          <p>Total Classes: 6</p>
        </div>
      </details>
      <details>
        <summary>
          Part 2 — Individual Long Turn
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Learn to organize ideas, develop relevant details, and speak continuously on a given topic.</p>
          <p>Total Classes: 8</p>
        </div>
      </details>
      <details>
        <summary>
          Part 3 — Discussion
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            Learn to express opinions, explain reasons, develop arguments, and support answers with relevant examples.
          </p>
          <p>Total Classes: 10</p>
        </div>
      </details>
      <details>
        <summary>
          Structured Answer Development
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            Learn flexible answer structures that help you organize your thoughts without memorizing scripted responses.
          </p>
          <h4>Part 1 Answer Structure</h4>
          <p>Answer → Reason → Relevant Detail</p>
          <h4>Part 2 Answer Structure</h4>
          <p>Introduction → Description → Explanation → Reflection</p>
          <h4>Part 3 Answer Structure</h4>
          <p>Opinion → Reason → Example → Explanation</p>
          <p>
            A structure is not a script to memorize. It is a flexible framework for expressing your own ideas clearly
            and naturally.
          </p>
        </div>
      </details>
      <details>
        <summary>
          Idea Development
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Develop your answers using relevant reasons, examples, explanations, and supporting details.</p>
          <h4>Step 01 — Main Idea</h4>
          <p>Present a clear and relevant answer.</p>
          <h4>Step 02 — Reason</h4>
          <p>Explain why you think that way.</p>
          <h4>Step 03 — Example</h4>
          <p>Support your answer with a suitable example.</p>
          <h4>Step 04 — Explanation</h4>
          <p>Add relevant information to make your answer clearer and more meaningful.</p>
        </div>
      </details>
      <details>
        <summary>
          Topic-Based Speaking Preparation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Learn how to adapt your vocabulary, experiences, and ideas to different IELTS Speaking questions.</p>
          <h4>Person-Based Topics</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Someone you admire
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              An inspiring person
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Someone who helped you
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A successful person
            </li>
          </ul>
          <h4>Place-Based Topics</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A place you enjoy visiting
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A beautiful location
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A crowded place
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A place for relaxation
            </li>
          </ul>
          <h4>Object-Based Topics</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A useful device
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A special gift
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Something you bought
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              An object you use daily
            </li>
          </ul>
          <h4>Experience-Based Topics</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A memorable journey
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A personal achievement
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              A meaningful experience
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              An important event
            </li>
          </ul>
          <p>Focus on answering the specific question rather than memorizing one response for multiple topics.</p>
        </div>
      </details>
      <details>
        <summary>
          Vocabulary &amp; Natural Expressions
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            Develop a practical range of words, phrases, and linking expressions that help you communicate your ideas
            clearly.
          </p>
          <h4>Starting an Answer</h4>
          <p>From my perspective...</p>
          <h4>Developing an Idea</h4>
          <p>One reason is that...</p>
          <h4>Providing an Example</h4>
          <p>For instance...</p>
          <h4>Concluding an Answer</h4>
          <p>Overall, I would say...</p>
          <p>Learn to use expressions naturally and appropriately rather than memorizing them as fixed scripts.</p>
        </div>
      </details>
      <details>
        <summary>
          Speaking Practice &amp; Feedback
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            Regular speaking practice helps learners identify their strengths, recognize areas for improvement, and
            develop confidence.
          </p>
          <h4>Feedback will focus on the four IELTS Speaking assessment criteria</h4>
          <h4>Fluency and Coherence</h4>
          <p>Develop a smoother flow of speech and organize ideas logically.</p>
          <h4>Lexical Resource</h4>
          <p>Improve the range and appropriate use of vocabulary.</p>
          <h4>Grammatical Range and Accuracy</h4>
          <p>Develop clearer and more accurate grammatical structures.</p>
          <h4>Pronunciation</h4>
          <p>Improve the clarity and comprehensibility of spoken English.</p>
        </div>
      </details>
      <details>
        <summary>
          Speaking Club
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Develop your speaking habits through additional conversation practice and opportunities to use English.</p>
          <p>Speaking Club Access: 4 Months</p>
        </div>
      </details>
    </>
  ),
  writing: (
    <>
      <h2>Course Curriculum</h2>
      <details>
        <summary>
          Who Is This Course For?
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <h4>This course is suitable for learners who</h4>
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Want to develop their English writing foundation.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Struggle with sentence and paragraph structure.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Find it difficult to organize ideas.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Need guidance with IELTS Writing Task 1.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Need structured preparation for IELTS Writing Task 2.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Want to improve their vocabulary and grammatical accuracy.
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Want to approach IELTS Writing with greater confidence.
            </li>
          </ul>
        </div>
      </details>
      <details>
        <summary>
          Writing Foundation
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            Develop essential writing skills, sentence construction, paragraph organization, and grammatical accuracy.
          </p>
        </div>
      </details>
      <details>
        <summary>
          Vocabulary Development
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>Learn relevant words, phrases, and expressions to communicate ideas clearly and appropriately.</p>
        </div>
      </details>
      <details>
        <summary>
          IELTS Writing Task 1
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            Learn to understand, organize, summarize, and describe information presented through graphs, charts, and
            diagrams.
          </p>
        </div>
      </details>
      <details>
        <summary>
          IELTS Writing Task 2
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <p>
            Learn to analyze essay questions, develop relevant ideas, organize paragraphs, and write well-structured
            essays.
          </p>
          <p>Explore six major essay types included in the course curriculum.</p>
        </div>
      </details>
      <details>
        <summary>
          Learning Focus
          <i data-icon="plus">
            <Icon name="plus" />
          </i>
        </summary>
        <div className="expand">
          <ul className="benefits">
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Writing Foundation
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Sentence Construction
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Paragraph Development
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Vocabulary Development
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Grammatical Accuracy
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Idea Organization
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Task 1 Preparation
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Task 2 Preparation
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Essay Structure
            </li>
            <li>
              <i data-icon="check">
                <Icon name="check" />
              </i>
              Clear Written Communication
            </li>
          </ul>
        </div>
      </details>
    </>
  ),
};
