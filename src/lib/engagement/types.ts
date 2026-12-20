import type { TrainingSection } from "@/lib/trainings/sections";
import type { Signup, Skill, User } from "@/payload-types";
import type { MarkKey } from "./marks";

export type Attendance = Exclude<Signup["attendance"], undefined>;

export type RegularOverride = NonNullable<User["regularOverride"]>;

export type ShiftRecord = {
  signupId: number;
  userId: number;
  eventId: number;
  eventTitle: string;
  start: Date;
  end: Date;
  roleTitle: string;
  tagIds: number[];
  // Non-empty means the event is a training
  skillIds: number[];
  attendance: Attendance;
};

export type Volunteer = {
  id: number;
  preferredName: string;
  email: string;
  phoneNumber: string | null;
  createdAt: Date;
  regularOverride: RegularOverride;
};

export type SkillSummary = {
  id: number;
  title: string;
  badge: MarkKey;
  prerequisiteIds: number[];
  inviteAfterShifts: number;
  active: boolean;
  sections: TrainingSection[];
  locationIds: number[];
  length: Skill["length"];
  sortOrder: number | null;
  written: boolean;
};
