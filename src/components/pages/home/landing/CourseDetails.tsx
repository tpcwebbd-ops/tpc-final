/*
|-----------------------------------------
| setting up CourseDetails.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

/* eslint-disable @next/next/no-img-element -- Sized and cropped by the dialog layout. */
import { amount, courses, type Course } from "./courses";
import { curriculum } from "./Curriculum";
import { Icon } from "./Icon";

export function Comparison() {
  return (
    <>
      <h2 id="dialog-title">Compare Courses</h2>
      <p lang="bn">বিস্তারিত দেখতে কোর্সের নামে ক্লিক করুন।</p>
      <div className="rows">
        {courses.map((c) => (
          <button className="compare-row" key={c.id} data-course={c.id}>
            <img alt="" src={"/home/assets/" + c.id + "-icon.webp"} />
            <span>
              <strong>{c.title}</strong>
              {c.months && (
                <span lang="bn">
                  {c.months} মাস · {c.count}
                </span>
              )}
              <span lang="bn">{c.schedule}</span>
            </span>
            <b lang="bn">{amount(c)}</b>
            <Icon name="right" />
          </button>
        ))}
      </div>
    </>
  );
}

export function CourseDetails({ course }: { course: Course }) {
  const action = (
    <button className="button primary" data-admission={course.demo ? "demo" : "enroll"} data-id={course.id}>
      {course.demo ? "ফ্রি ডেমো ক্লাস বুক করুন" : "যোগাযোগ করুন"}
    </button>
  );
  return (
    <>
      <div className="course-heading">
        <img src={"/home/assets/" + course.id + ".webp"} alt="" />
        <div>
          <button className="text-link" data-compare="">
            Our Courses <Icon name="right" />
          </button>
          <h2 id="dialog-title">{course.title}</h2>
        </div>
      </div>
      <h3>{course.subtitle}</h3>
      <p lang="bn">{course.intro}</p>
      <div className="facts" lang="bn">
        {course.months && (
          <>
            <span>
              <Icon name="calendar" />
              {course.months} মাস
            </span>
            <span>{course.count}</span>
          </>
        )}
        <strong>{course.fee ? amount(course) : "ফি জানতে যোগাযোগ করুন"}</strong>
      </div>
      <p className="schedule" lang="bn">
        <Icon name="clock" />
        {course.schedule}
      </p>
      <div className="modal-actions">
        {action}
        <button
          className="button secondary"
          onClick={() => {
            const curriculum = document.getElementById("curriculum");
            curriculum?.focus({ preventScroll: true });
            curriculum?.scrollIntoView({ block: "start" });
          }}
        >
          View Curriculum
        </button>
      </div>
      <h3>Course Information</h3>
      <ul className="benefits">
        {course.topics.map((topic) => (
          <li key={topic}>
            <i>
              <Icon name="check" />
            </i>
            {topic}
          </li>
        ))}
      </ul>
      <div id="curriculum" tabIndex={-1}>
        {curriculum[course.id]}
      </div>
      <div className="modal-actions">
        {action}
        <a className="button secondary" href="tel:+8801786558855">
          <Icon name="phone" />
          01786 558855
        </a>
      </div>
    </>
  );
}

export function Profile() {
  return (
    <>
      <h2 id="dialog-title">Sharif Russel</h2>
      <p>English Intensive Care Program</p>
      <p>
        সর্বোচ্চ ১০ জন শিক্ষার্থীর ব্যাচে তিনি ইংরেজিতে কথোপকথন ও ব্যাকরণ শেখান। শিক্ষার্থীদের Spelling Bee ও English
        Olympiad প্রস্তুতিতেও দিকনির্দেশনা দেন।
      </p>
      <h3>Class Schedule</h3>
      <p>
        শনি, সোম ও বুধবার রাত ৮:৩০ থেকে ৯:৩০ পর্যন্ত ক্লাস। প্রতিটি ক্লাসের পর ৫০ নম্বরের কুইজ আর প্রতি মাসে ২০০ নম্বরের
        পরীক্ষা।
      </p>
      <h3>Learning Support</h3>
      <p>সপ্তাহে ৬ দিন মিনি লেসন ও শিক্ষকের সহায়তা। প্রতি ১৫ দিনে অভিভাবক সেশনে অগ্রগতি নিয়ে আলোচনা।</p>
      <div className="modal-actions">
        <button data-course="care" className="button primary">
          View Program
        </button>
        <button className="button secondary" data-admission="enroll" data-id="care">
          Contact Us
        </button>
      </div>
    </>
  );
}
