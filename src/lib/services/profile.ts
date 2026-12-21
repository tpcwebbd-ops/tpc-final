/*
|-----------------------------------------
| setting up profile.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import "server-only";

import {
  genders,
  profileFieldLimits,
  type Profile,
  type ProfileChanges,
  type ProfileField,
} from "@/lib/dashboard/profile";
import { assignProfileStudentId, findProfileUser, saveProfileUser } from "@/lib/models/auth";
import { nextStudentId } from "@/lib/services/student-id";

const fields = Object.keys(profileFieldLimits) as ProfileField[];

export async function getProfile(session: { id: string; email: string; name: string; image?: string | null }) {
  const user = await findProfileUser(session.id);
  if (!user) return null;

  let studentId = user.studentId;
  if (!studentId) {
    const next = await nextStudentId();
    if (!next) return null;
    studentId = await assignProfileStudentId(user._id, next);
    if (!studentId) return null;
  }

  const values = Object.fromEntries(fields.map((key) => [key, user[key] ?? ""])) as Record<ProfileField, string>;
  return {
    ...values,
    studentId,
    email: user.email ?? session.email,
    name: user.name ?? session.name,
    gender: genders.includes(values.gender) ? values.gender : "",
    profilePicture: user.profilePicture ?? session.image ?? "",
  } satisfies Profile;
}

export function parseProfileChanges(body: unknown): ProfileChanges | string {
  if (!body || typeof body !== "object" || Array.isArray(body) || !Object.keys(body).length)
    return "No profile changes provided.";

  const changes: ProfileChanges = {};
  for (const [key, raw] of Object.entries(body)) {
    if (!Object.hasOwn(profileFieldLimits, key) || typeof raw !== "string") return "Invalid profile field.";
    const field = key as ProfileField;
    const value = raw.trim();
    if (value.length > profileFieldLimits[field]) return "A profile field is too long.";
    changes[field] = value;
  }
  if (changes.name === "") return "Student name is required.";
  if (changes.gender && !genders.includes(changes.gender)) return "Invalid gender.";
  if (changes.profilePicture && !/^https?:\/\//i.test(changes.profilePicture)) return "Invalid profile picture.";
  for (const phone of [changes.parentsMobileNumber, changes.whatsappNumber, changes.mobileNumber]) {
    if (phone && !/^\+?[0-9০-৯]{6,15}$/u.test(phone.replace(/[\s()-]/g, ""))) return "Enter a valid phone number.";
  }
  const birth = changes.dateOfBirth;
  if (birth) {
    const date = new Date(birth);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(birth) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== birth ||
      date.getTime() > Date.now()
    )
      return "Enter a valid date of birth that is not in the future.";
  }
  return changes;
}

export async function saveProfile(id: string, changes: ProfileChanges) {
  const result = await saveProfileUser(id, changes);
  return result.matchedCount > 0;
}
