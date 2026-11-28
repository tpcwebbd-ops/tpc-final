/*
|-----------------------------------------
| setting up CourseShowcase.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
|-----------------------------------------
*/

"use client";

import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Check, Clock3, MessageCircle, X } from "lucide-react";
import Image from "next/image";
import { createElement, useId, useRef, type ReactNode } from "react";
import { FaFacebookF, FaWhatsapp, FaYoutube } from "react-icons/fa";

import AnimatedText from "./AnimatedText";
import styles from "./course-showcase.module.css";
import { contentText, intensiveCareCourseId, type ContentNode, type HomeSection } from "./data";

const whatsapp = "https://wa.me/8801786558855";
const courseImages = [
  { image: "classroom", alt: "Bangladeshi children learning English through picture-card games" },
  {
    image: "ielts",
    alt: "Bangladeshi university students practising English conversation together",
  },
  {
    image: "writing",
    alt: "Bangladeshi university students practising English writing with a tutor",
  },
] as const;
const intensiveCareImage = {
  image: "reading",
  alt: "Bangladeshi children enjoying an English reading activity together",
};

function readCourse(node: ContentNode | string) {
  const [title, ...parts] = contentText(node)
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
  const price = parts.find((part) => /^[\d,]+\s*(?:BDT|TK|৳)$/i.test(part));
  const duration = parts.find((part) => /\bmonths?\b/i.test(part));
  const cadence = parts.find((part) => /^\d.*\b(?:lectures|classes)\b/i.test(part));
  const schedule = parts.find((part) => /\b(?:AM|PM)\b/i.test(part));
  const action = parts.find((part) => /join a free class|ফ্রি ক্লাসে যোগ দিন/i.test(part));
  const actionLabel = action?.split(/\s*•\s*/).find((part) => /[\u0980-\u09ff]/u.test(part)) ?? action;
  const [length, ...extras] = duration?.split(/\s*\+\s*/) ?? [];
  const features = [
    ...extras,
    ...parts.filter(
      (part) => ![price, duration, cadence, schedule, action].includes(part) && !/^whatsapp\b/i.test(part),
    ),
  ];

  return {
    title,
    price: price?.replace(/\s*(?:BDT|TK|৳)$/i, ""),
    duration: length,
    cadence,
    schedule,
    features,
    action: actionLabel ?? "Enquire on WhatsApp",
    freeClass: Boolean(action),
  };
}

function courseDetailSections({ features, schedule }: { features: string[]; schedule?: string }): ContentNode[] {
  const sections: ContentNode[] = [];
  if (features.length) {
    sections.push({
      tag: "section",
      children: [
        { tag: "h4", children: ["Course Features"] },
        { tag: "ul", children: features.map((feature) => ({ tag: "li", children: [feature] })) },
      ],
    });
  }
  if (schedule) {
    sections.push({
      tag: "section",
      children: [
        { tag: "h4", children: ["Class Schedule"] },
        { tag: "p", children: [schedule] },
      ],
    });
  }
  return sections;
}

function CourseCopy({ node }: { node: ContentNode | string }): ReactNode {
  if (typeof node === "string") {
    return node.split(" | ").map((text, index) => (
      <span key={index} lang={/[\u0980-\u09ff]/u.test(text) ? "bn" : "en"}>
        {text}
      </span>
    ));
  }

  return createElement(
    node.tag,
    undefined,
    node.children.map((child, index) => <CourseCopy key={index} node={child} />),
  );
}

function CourseDetails({
  title,
  translation,
  sections,
}: {
  title: string;
  translation: string;
  sections: ContentNode[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  return (
    <div className={styles.courseDetails}>
      <button aria-haspopup="dialog" onClick={() => dialog.current?.showModal()} type="button">
        <span>
          Course details<span className={styles.srOnly}> for {title}</span>
        </span>
        <ArrowRight aria-hidden="true" size={15} />
      </button>
      <dialog aria-labelledby={headingId} className={styles.courseDialog} ref={dialog}>
        <header className={styles.dialogHeader}>
          <h3 id={headingId}>
            {title}
            {translation && <span lang="bn">{translation}</span>}
          </h3>
          <button
            aria-label="Close course details"
            className={styles.dialogClose}
            onClick={() => dialog.current?.close()}
            type="button"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </header>
        <div className={styles.dialogSections}>
          {sections.map((section, index) => (
            <CourseCopy key={index} node={section} />
          ))}
        </div>
      </dialog>
    </div>
  );
}

function CourseCard({ node, index }: { node: ContentNode | string; index: number }) {
  const program =
    typeof node !== "string" && node.id === intensiveCareCourseId
      ? node.children.filter((child): child is ContentNode => typeof child !== "string")
      : undefined;
  const course = readCourse(program?.find((child) => child.tag === "a") ?? node);
  const photo = program ? intensiveCareImage : courseImages[index % courseImages.length];
  const translation = contentText(program?.find((child) => child.tag === "strong") ?? "");
  const batch = contentText(program?.find((child) => child.tag === "span") ?? "");
  const subtitle = program?.find((child) => child.tag === "p");
  const sections = program?.filter((child) => child.tag === "section") ?? courseDetailSections(course);
  const href = `${whatsapp}?text=${encodeURIComponent(`Hi TestPrep Center! I'd like to learn more about ${course.title}${course.freeClass ? " and join a free class" : ""}.`)}`;

  return (
    <li className={styles.courseItem} data-aos="zoom-in" data-aos-delay={(index % 4) * 50}>
      <article className={styles.courseCard}>
        <div className={styles.cardArt}>
          <Image
            className={styles.coursePhoto}
            src={`/images/home/bangladesh/${photo.image}.webp`}
            alt={photo.alt}
            fill
            sizes="(max-width: 570px) 90vw, (max-width: 760px) 520px, (max-width: 1050px) 45vw, 277px"
          />
        </div>

        <div className={styles.cardContent}>
          <h3 className={styles.courseTitle}>
            {course.title}
            {translation && (
              <span className={styles.courseTitleTranslation} lang="bn">
                {translation}
              </span>
            )}
          </h3>
          <div className={styles.courseMeta}>
            {course.duration && (
              <span>
                <Clock3 aria-hidden="true" size={15} />
                {course.duration}
              </span>
            )}
            {course.cadence && (
              <span>
                <BookOpen aria-hidden="true" size={15} />
                {course.cadence}
              </span>
            )}
            {batch && (
              <span>
                <BookOpen aria-hidden="true" size={15} />
                {batch}
              </span>
            )}
          </div>

          {(subtitle || course.features[0]) && (
            <p className={styles.courseHighlight}>
              <Check aria-hidden="true" size={15} />
              {subtitle ? (
                <span className={styles.programSubtitle}>
                  <CourseCopy node={contentText(subtitle)} />
                </span>
              ) : (
                course.features[0]
              )}
            </p>
          )}
          {course.schedule && (
            <p className={styles.courseSchedule}>
              <CalendarDays aria-hidden="true" size={15} />
              {course.schedule}
            </p>
          )}

          <div className={styles.courseFooter}>
            {sections.length > 0 && (
              <CourseDetails sections={sections} title={course.title} translation={translation} />
            )}
            <div className={styles.priceRow}>
              <p className={styles.coursePrice}>
                {course.price ? (
                  <>
                    <span>৳</span>
                    {course.price}
                  </>
                ) : (
                  "Let’s talk"
                )}
              </p>
              <span className={styles.feeLabel}>{course.price ? "Full course fee" : "Ask about this course"}</span>
            </div>
            <a
              className={styles.courseAction}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${course.action} — ${course.title} on WhatsApp (opens in a new tab)`}
            >
              <span lang={/[\u0980-\u09ff]/u.test(course.action) ? "bn" : "en"}>{course.action}</span>
              <ArrowUpRight aria-hidden="true" size={21} />
            </a>
          </div>
        </div>
      </article>
    </li>
  );
}

export default function CourseShowcase({ section }: { section: HomeSection }) {
  const offers = section.content.find((node) => node.tag === "ul");
  const nav = section.content.find((node) => node.tag === "nav");
  const links = nav?.children ?? [];
  const contact = links.find((node) => /whatsapp/i.test(contentText(node)));

  return (
    <section className={styles.showcase} id={section.id} aria-labelledby={`${section.id}-title`}>
      <span id="AnnouncementBar" className={styles.legacyAnchor} aria-hidden="true" />
      <div className={styles.ambientGlow} aria-hidden="true" />
      <div className={styles.showcaseInner}>
        <header className={styles.showcaseHeader}>
          <h2 id={`${section.id}-title`}>
            <AnimatedText text={contentText(section.content.find((node) => node.tag === "h2") ?? "All courses")} />
          </h2>
          <span className={styles.headerLine} aria-hidden="true" />
        </header>

        <span id="AnnouncementBar-courses" className={styles.legacyAnchor} aria-hidden="true" />
        <ul className={styles.courseGrid} id={`${section.id}-courses`} aria-label="Available courses">
          {offers?.children.map((node, index) => (
            <CourseCard key={typeof node === "string" ? index : (node.id ?? index)} node={node} index={index} />
          ))}
        </ul>

        <div className={styles.contactPanel} data-aos="zoom-in">
          <div className={styles.contactIntro}>
            <span className={styles.contactIcon} aria-hidden="true">
              <MessageCircle size={24} strokeWidth={1.6} />
              <span />
            </span>
            <div>
              <h3>A little guidance goes a long way.</h3>
              <p>Need help choosing? Let’s find your fit.</p>
            </div>
          </div>
          <a
            className={styles.whatsappAction}
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with TestPrep Center on WhatsApp (opens in a new tab)"
          >
            <FaWhatsapp aria-hidden="true" size={21} />
            <span>
              Chat with us<small>{contact ? contentText(contact).replace(/^whatsapp\s*/i, "") : "01786558855"}</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={20} />
          </a>
        </div>

        <div className={styles.communityRow} data-aos="fade-left">
          <p>
            <span aria-hidden="true" />
            Keep learning. Stay connected.
          </p>
          <nav className={styles.communityLinks} aria-label="TestPrep Center communities">
            {links
              .filter((node) => !/whatsapp/i.test(contentText(node)))
              .map((node, index) => {
                const label = contentText(node);
                const youtube = /youtube/i.test(label);
                const kids = /kids/i.test(label);
                const Icon = youtube ? FaYoutube : FaFacebookF;
                const href = youtube
                  ? "https://www.youtube.com/results?search_query=TestPrep+Center"
                  : kids
                    ? "https://www.facebook.com/groups/tpckids"
                    : "https://www.facebook.com/TestPrepCenter.BD/";
                return (
                  <a
                    key={index}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} (opens in a new tab)`}
                  >
                    <Icon aria-hidden="true" size={14} />
                    <span>{label}</span>
                    <ArrowRight aria-hidden="true" size={13} />
                  </a>
                );
              })}
          </nav>
        </div>
      </div>
    </section>
  );
}
