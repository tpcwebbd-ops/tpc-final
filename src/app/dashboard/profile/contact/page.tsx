/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

"use client";

import { IdCard } from "lucide-react";

import { ProfileForm } from "../profile-form";
import { Field } from "../profile-section";

export default function ContactPage() {
  return (
    <ProfileForm title="Contact">
      {({ profile, bind }) => (
        <>
          <div className="flex items-center gap-4 rounded-sm border border-violet-100 bg-violet-50 p-4">
            <IdCard aria-hidden="true" className="size-8 text-violet-700" />
            <label className="min-w-0">
              <span className="block text-sm font-medium text-violet-900">Student ID</span>
              <input
                className="w-full bg-transparent text-2xl font-semibold tabular-nums tracking-wider text-stone-900"
                readOnly
                value={profile.studentId}
              />
            </label>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Parents' Mobile Number">
              <input className="input" type="tel" autoComplete="off" {...bind("parentsMobileNumber")} />
            </Field>
            <Field label="WhatsApp Number">
              <input className="input" type="tel" autoComplete="off" {...bind("whatsappNumber")} />
            </Field>
            <Field label="Account mobile number">
              <input className="input" type="tel" autoComplete="tel" {...bind("mobileNumber")} />
            </Field>
            <Field label="Email">
              <input className="input bg-stone-50 text-stone-600" readOnly value={profile.email} />
            </Field>
          </div>
        </>
      )}
    </ProfileForm>
  );
}
