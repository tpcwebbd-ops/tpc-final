/*
|-----------------------------------------
| setting up HomeRedesign.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { AdmissionForm, isRequest } from "./landing/AdmissionForm";
import { CourseDetails, Comparison, Profile } from "./landing/CourseDetails";
import { findCourse } from "./landing/courses";
import { Icon } from "./landing/Icon";
import { About, examples } from "./landing/Information";
import { Lesson } from "./landing/Lesson";
import { setupMotion } from "./landing/motion";

type Panel = { kind: string; content: ReactNode };

export default function HomeRedesign({ children }: { children: ReactNode }) {
  const home = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel>();

  useEffect(() => setupMotion(home.current!), []);
  useEffect(() => {
    const modal = dialog.current;
    if (!modal || !panel) return;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    const title = modal.querySelector<HTMLElement>("#dialog-title");
    if (title) {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
  }, [panel]);

  // The carousel changes the active course. Read the current button at activation
  // so the same actions also work inside the comparison, profile and lesson views.
  function activate(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button");
    if (!button) return;
    const data = button.dataset;
    const course = findCourse(data.course);
    if (course) setPanel({ kind: "course-detail", content: <CourseDetails key={course.id} course={course} /> });
    else if ("compare" in data) setPanel({ kind: "comparison", content: <Comparison /> });
    else if ("about" in data) setPanel({ kind: "about-detail", content: <About /> });
    else if ("profile" in data) setPanel({ kind: "profile", content: <Profile /> });
    else if (data.lesson !== undefined)
      setPanel({ kind: "lesson-modal", content: <Lesson key={data.lesson} index={Number(data.lesson)} /> });
    else if (data.example !== undefined) setPanel({ kind: "example", content: examples[Number(data.example)] });
    else if ("feedback" in data) {
      const prompt = home.current?.querySelector(".j-prompts p:not([hidden])")?.textContent?.trim();
      setPanel({ kind: "admissions", content: <AdmissionForm type="feedback" prompt={prompt} /> });
    } else if (isRequest(data.admission)) {
      const type = data.admission === "join" && data.id === "math" ? "enroll" : data.admission;
      setPanel({ kind: "admissions", content: <AdmissionForm type={type} id={data.id} /> });
    }
  }

  return (
    <div className="home-redesign" ref={home} onClick={activate}>
      {children}
      <dialog
        id="detail"
        ref={dialog}
        className={"modal " + (panel?.kind ?? "")}
        aria-labelledby="dialog-title"
        onClose={() => setPanel(undefined)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            event.currentTarget.close();
        }}
      >
        <button type="button" className="round close" aria-label="Close dialog" onClick={() => dialog.current?.close()}>
          <Icon name="x" />
        </button>
        <div className="dialog-content">{panel?.content}</div>
      </dialog>
    </div>
  );
}
