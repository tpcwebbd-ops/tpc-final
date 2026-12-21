/*
|-----------------------------------------
| setting up profile.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

export const profileFieldLimits = {
  name: 120,
  mobileNumber: 32,
  parentsMobileNumber: 32,
  whatsappNumber: 32,
  studentClass: 80,
  fatherName: 120,
  motherName: 120,
  dateOfBirth: 10,
  religion: 80,
  gender: 16,
  location: 200,
  address: 1000,
  courierAddress: 1000,
  houseNumber: 80,
  houseName: 120,
  cityRoadSector: 200,
  policeStationPostOffice: 200,
  bio: 2000,
  profilePicture: 2048,
};

export type ProfileField = keyof typeof profileFieldLimits;
export type ProfileChanges = Partial<Record<ProfileField, string>>;
export type Profile = Record<ProfileField, string> & { readonly email: string; readonly studentId: string };
export const genders = ["Male", "Female", "Other"];
