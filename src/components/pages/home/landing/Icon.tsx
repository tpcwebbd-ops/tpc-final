/*
|-----------------------------------------
| setting up Icon.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

const paths = {
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  cube: (
    <>
      <path
        stroke="none"
        fill="currentColor"
        d="M1 5.9 12 .5l11 5.4-11 5.5ZM.8 7.5l10.35 5.2v10.8L.8 18.2Zm22.4 0L12.85 12.7v10.8l10.35-5.3Z"
      />
      <path d="m6.4 3.2 11.3 5.4v4" stroke="var(--ivory)" strokeWidth="1.4" />
    </>
  ),
  down: (
    <>
      <path d="m6 9 6 6 6-6" />
    </>
  ),
  right: (
    <>
      <path d="m9 6 6 6-6 6" />
    </>
  ),
  x: (
    <>
      <path d="M6 6 18 18M18 6 6 18" />
    </>
  ),
  check: (
    <>
      <path d="m5 12 4.8 4.5L20 6.8" strokeWidth="3" />
    </>
  ),
  play: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M5 4.2a1.6 1.6 0 0 1 2.4-1.4l13 7.8a1.6 1.6 0 0 1 0 2.8l-13 7.8A1.6 1.6 0 0 1 5 19.8Z"
      />
    </>
  ),
  cap: (
    <>
      <g fill="currentColor" stroke="none">
        <path d="m.55 8.45 11.1-5.2a.85.85 0 0 1 .7 0l11.1 5.2a.5.5 0 0 1 0 .9l-11.1 5.12a.85.85 0 0 1-.7 0L.55 9.35a.5.5 0 0 1 0-.9Z" />
        <path d="M4.5 12.45 12 15.9l7.5-3.45v5c-.7 1.1-4.2 2.65-7.5 2.65s-6.8-1.55-7.5-2.65Z" />
        <path d="M21.4 10h1.15v6l1 3.5h-3.1l.95-3.5Z" />
      </g>
    </>
  ),
  pages: (
    <>
      <path stroke="none" fill="currentColor" d="M1 4q5-1 10 2v15Q6 18 1 19zm22 0q-5-1-10 2v15q5-3 10-2z" />
      <path d="M4 8q2 0 4 1m-4 3q2 0 4 1M20 8q-2 0-4 1m4 3q-2 0-4 1" stroke="var(--ivory)" strokeWidth="1.25" />
    </>
  ),
  chat: (
    <>
      <g stroke="none" fill="currentColor">
        <path d="M1 10a8 8 0 0 1 16 0c0 4.4-3.5 8-8.2 8a9 9 0 0 1-3.5-.7L1 18.5l1.25-4.3A8 8 0 0 1 1 10Z" />
        <path d="M18.5 9.1A6.8 6.8 0 0 1 22.4 18l1 3.5-3.6-1.1c-3 1.4-6.2.7-8.2-1.4a9.4 9.4 0 0 0 6.9-9.9Z" />
      </g>
      <path stroke="var(--ivory)" strokeWidth="2.1" d="M5.6 10h.01m3.39 0h.01m3.39 0h.01" />
    </>
  ),
  users: (
    <>
      <g stroke="none" fill="currentColor">
        <circle cx="12" cy="7" r="3.8" />
        <circle cx="4.3" cy="9.1" r="2.7" />
        <circle cx="19.7" cy="9.1" r="2.7" />
        <path d="M6 19a6 6 0 0 1 12 0v1c-4 1.4-8 1.4-12 0ZM4.7 18.9C3 19 1.5 18.7 0 18v-1q.2-4.8 6.45-4.3A8.2 8.2 0 0 0 4.7 19ZM19.3 18.9c1.7.1 3.2-.2 4.7-.9v-1q-.2-4.8-6.45-4.3A8.2 8.2 0 0 1 19.3 19Z" />
      </g>
    </>
  ),
  award: (
    <>
      <g fill="currentColor" stroke="none">
        <path d="M7 13 2.9 22l4.3-1 2.4 2 2.4-8 2.4 8 2.4-2 4.3 1-4.1-9Z" />
        <path d="M12 0 14 1.25l2.4-.1L17.6 3l2.1 1 .15 2.25L21 8.2l-1.15 2.1-.2 2.3-2 .85-1.3 2-2.25-.05-2.1 1.3-2.1-1.3-2.25.05-1.3-2-2-.85-.2-2.3L3 8.2l1.15-1.95L4.3 4l2.1-1 1.2-1.85 2.4.1Z" />
      </g>
      <circle stroke="var(--ivory)" strokeWidth="1.3" cx="12" cy="8.3" r="5.1" />
    </>
  ),
  phone: (
    <>
      <path d="M5 3h3l2.2 5.1-2.3 2.3a16 16 0 0 0 5.7 5.7l2.3-2.3L21 16v3c0 1.35-1 2-2.3 2C10 20.5 3.5 14 3 5c0-1 .7-2 2-2Z" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M21.5 11.7a9.4 9.4 0 0 1-14 8.2l-5 1.6 1.6-4.9a9.4 9.4 0 1 1 17.4-4.9Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="m8 7 1.5.1 1.2 2.7-1 1.4c.4 1.1 2.2 2.8 3.4 3.1l1.3-1.4 2.8 1.4c0 1.6-.8 2.8-2.6 2.8C11.2 17.1 6.9 12.8 6.9 9c0-.7.4-1.5 1.1-2Z"
      />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7.5 3v4m9-4v4M3 10h18M8 15h2" />
    </>
  ),
  compare: (
    <>
      <rect x="2.5" y="4" width="7.5" height="16" rx="1.5" />
      <rect x="14" y="4" width="7.5" height="16" rx="1.5" />
    </>
  ),
  plus: (
    <>
      <path d="M5 12h14M12 5v14" />
    </>
  ),
  pencil: (
    <>
      <path d="m15 5 4 4M3 21l5-1L21 7q2-2-2-5-1-1-3 1L4 16Z" />
    </>
  ),
  facebook: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M14 22v-9h3l.7-3.6H14V7.8c0-2 .5-2.4 2.5-2.4H18V2.2L15 2c-4 0-5.4 2-5.4 5v2.4H7V13h2.6v9Z"
      />
    </>
  ),
  video: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <path fill="currentColor" stroke="none" d="M10 8v8l6-4Z" />
    </>
  ),
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
