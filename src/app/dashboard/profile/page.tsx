/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 14 August 2026
|-----------------------------------------
*/

"use client";

import { Contact, GraduationCap, IdCard, KeyRound, MessageCircle, Phone, ReceiptText, UserRound } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { authClient } from "@/app/api/lib/auth-client";
import DashboardSectionGrid from "@/components/dashboard-ui/DashboardSectionGrid";
import { LoadingState } from "@/components/ui/loading-state";
import type { Profile } from "@/lib/dashboard/profile";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";
import { useGetProfileQuery } from "@/redux/features/dashboard/profile/profileSlice";

const sections = [
  { id: "contact", name: "Contact", icon: Contact },
  { id: "personal-info", name: "Personal information", icon: UserRound },
  { id: "billing-and-report", name: "Billing and Report", icon: ReceiptText },
  { id: "password", name: "Password", icon: KeyRound },
].map(({ id, name, icon: Icon }) => ({
  id,
  name,
  url: `/dashboard/profile/${id}`,
  icon: <Icon className="h-5 w-5" />,
}));

function StudentSummary({ profile }: { profile: Profile }) {
  const [failedPicture, setFailedPicture] = useState("");
  const [expanded, setExpanded] = useState(false);
  const name = profile.name.trim();
  const bio = profile.bio.trim();
  const longBio = bio.length > 200;
  const details = [
    { label: "Student ID", value: profile.studentId, icon: IdCard },
    { label: "Parents' Mobile Number", value: profile.parentsMobileNumber, icon: Phone },
    { label: "WhatsApp Number", value: profile.whatsappNumber, icon: MessageCircle },
    { label: "Class", value: profile.studentClass, icon: GraduationCap },
  ];

  return (
    <section
      aria-labelledby="student-name"
      className="rounded-sm border border-[#eadfca] bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left">
        <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-amber-100 ring-4 ring-amber-50">
          {profile.profilePicture && profile.profilePicture !== failedPicture ? (
            <Image
              alt="Profile picture"
              className="size-full object-cover"
              height={96}
              width={96}
              src={profile.profilePicture}
              onError={() => setFailedPicture(profile.profilePicture)}
            />
          ) : (
            <span aria-hidden="true" className="text-3xl font-semibold text-amber-900">
              {name.charAt(0).toUpperCase() || <UserRound className="size-9" />}
            </span>
          )}
        </div>
        <div className="w-full min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-amber-800">Student Name</p>
          <h2
            className="mt-1 text-xl font-semibold text-stone-900 [overflow-wrap:anywhere] sm:text-2xl"
            id="student-name"
          >
            {name || "Not provided"}
          </h2>
          <p
            id="student-bio"
            className="mt-2 whitespace-pre-line text-sm leading-6 text-stone-600 [overflow-wrap:anywhere]"
          >
            <span className="font-semibold text-stone-800">Bio</span>
            {" · "}
            {longBio && !expanded ? `${bio.slice(0, 200).trimEnd()}…` : bio || "No bio added yet."}
          </p>
          {longBio && (
            <button
              aria-controls="student-bio"
              aria-expanded={expanded}
              className="mt-1 cursor-pointer text-sm font-medium text-amber-800 hover:underline"
              onClick={() => setExpanded(!expanded)}
              type="button"
            >
              {expanded ? "Show less" : "Read full bio"}
            </button>
          )}
        </div>
      </div>
      <dl className="mt-5 grid gap-4 border-t border-stone-100 pt-5 sm:grid-cols-2 xl:grid-cols-4">
        {details.map(({ label, value, icon: Icon }) => (
          <div key={label} className="min-w-0">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-600">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-amber-800" />
              {label}
            </dt>
            <dd className="mt-1 pl-6 text-sm font-semibold tabular-nums text-stone-900 [overflow-wrap:anywhere]">
              {value.trim() || "Not provided"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function ProfilePage() {
  const { data: session } = authClient.useSession();
  const permissions = useDashboardPermissions("/dashboard/profile");
  const userId = session?.user.id;
  const canRead = permissions.can("read");
  const { currentData, isFetching, refetch } = useGetProfileQuery(userId ?? "", { skip: !userId || !canRead });
  if (permissions.isSessionPending || (permissions.isLoading && !permissions.data))
    return <LoadingState label="Loading your profile" />;

  return (
    <main className="min-h-[calc(100vh-65px)] flex-1 overflow-hidden bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {canRead && userId ? (
          <>
            <h1 className="mb-4 text-xl font-semibold text-stone-900">Profile</h1>
            {currentData ? (
              <StudentSummary key={userId} profile={currentData.profile} />
            ) : isFetching ? (
              <div role="status" className="rounded-sm border border-[#eadfca] bg-white p-6 text-sm text-stone-600">
                Loading student details…
              </div>
            ) : (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 rounded-sm border border-[#eadfca] bg-white p-5 text-sm text-stone-700"
              >
                Could not load student details.
                <button className="secondary-button" onClick={() => void refetch()} type="button">
                  Try again
                </button>
              </div>
            )}
            <nav className="mt-7" aria-labelledby="profile-heading">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-stone-900" id="profile-heading">
                    Profile settings
                  </h2>
                  <p className="mt-1 text-sm text-stone-600">
                    Update your details, view billing information, or change your password.
                  </p>
                </div>
                <span className="rounded-sm bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                  {sections.length} sections
                </span>
              </div>
              <DashboardSectionGrid items={sections} />
            </nav>
          </>
        ) : (
          <p className="text-sm text-stone-600">Read permission for Profile is required to view these sections.</p>
        )}
      </div>
    </main>
  );
}
