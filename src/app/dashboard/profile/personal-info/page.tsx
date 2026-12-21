/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

"use client";

import { Camera, MapPin } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { genders } from "@/lib/dashboard/profile";

import { ProfileForm } from "../profile-form";
import ProfilePictureModal from "../profile-picture-modal";
import { Field } from "../profile-section";

export default function PersonalInfoPage() {
  const [mediaOpen, setMediaOpen] = useState(false);
  return (
    <ProfileForm title="Personal information">
      {({ profile, bind, change }) => (
        <>
          <div className="mb-6 flex items-center gap-4">
            {profile.profilePicture ? (
              <Image
                alt="Profile"
                className="size-20 rounded-full object-cover"
                height={80}
                width={80}
                src={profile.profilePicture}
              />
            ) : (
              <span className="grid size-20 shrink-0 place-items-center rounded-full bg-sky-50 text-2xl font-semibold text-sky-800">
                {profile.name.trim().charAt(0).toUpperCase() || "?"}
              </span>
            )}
            <button className="secondary-button" onClick={() => setMediaOpen(true)} type="button">
              <Camera aria-hidden="true" className="size-4" />
              Choose profile picture
            </button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Student Name">
              <input className="input" autoComplete="name" required {...bind("name")} />
            </Field>
            <Field label="Class">
              <input className="input" {...bind("studentClass")} />
            </Field>
            <Field label="Father's Name">
              <input className="input" {...bind("fatherName")} />
            </Field>
            <Field label="Mother's Name">
              <input className="input" {...bind("motherName")} />
            </Field>
            <Field label="Date of Birth">
              <input
                className="input"
                type="date"
                autoComplete="bday"
                max={new Date().toISOString().slice(0, 10)}
                {...bind("dateOfBirth")}
              />
            </Field>
            <Field label="Religion">
              <input className="input" {...bind("religion")} />
            </Field>
            <Field label="Gender">
              <select
                className="input"
                name="gender"
                value={profile.gender}
                onChange={(event) => change("gender", event.target.value)}
              >
                <option value="">Select gender</option>
                {genders.map((gender) => (
                  <option key={gender}>{gender}</option>
                ))}
              </select>
            </Field>
            <Field label="Bio">
              <textarea className="input resize-y" rows={2} {...bind("bio")} />
            </Field>
          </div>
          <fieldset className="mt-7 min-w-0">
            <legend className="flex items-center gap-2 font-semibold text-stone-900">
              <MapPin aria-hidden="true" className="size-4 text-amber-800" />
              Address
            </legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Location">
                  <input className="input" {...bind("location")} />
                </Field>
              </div>
              <Field label="Present Address">
                <textarea className="input resize-y" autoComplete="street-address" rows={3} {...bind("address")} />
              </Field>
              <Field label="Courier Address">
                <textarea
                  className="input resize-y"
                  autoComplete="shipping street-address"
                  rows={3}
                  {...bind("courierAddress")}
                />
              </Field>
              <Field label="House Number">
                <input className="input" {...bind("houseNumber")} />
              </Field>
              <Field label="House Name">
                <input className="input" {...bind("houseName")} />
              </Field>
              <Field label="City / Road / Sector">
                <input className="input" {...bind("cityRoadSector")} />
              </Field>
              <Field label="Police Station / Post Office">
                <input className="input" {...bind("policeStationPostOffice")} />
              </Field>
            </div>
          </fieldset>
          {mediaOpen && (
            <ProfilePictureModal
              close={() => setMediaOpen(false)}
              onSelect={(url) => {
                change("profilePicture", url);
                setMediaOpen(false);
              }}
            />
          )}
        </>
      )}
    </ProfileForm>
  );
}
