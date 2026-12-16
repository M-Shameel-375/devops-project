export type CourseStatus = "draft" | "published" | "archived" | "taken_down";
export type LessonMediaKind = "video" | "live_recording" | "reading_notes";

export interface CourseLessonSpec {
  id: string;
  courseId: string;
  orderIndex: number;
  title: string;
  durationMinutes: number;
  isFreePreview: boolean;
  mediaKind: LessonMediaKind;
}

export interface LiveClassSchedule {
  id: string;
  courseId: string;
  topic: string;
  startsAtIso: string;
  durationMinutes: number;
  recordingAvailable: boolean;
}

export interface MentoringCourseRecord {
  id: string;
  instructorId: string;
  title: string;
  category: string;
  pricePkr: number;
  status: CourseStatus;
  lessons: CourseLessonSpec[];
  liveClasses: LiveClassSchedule[];
}

export interface CourseCurriculumSummary {
  courseId: string;
  totalLessons: number;
  freePreviewCount: number;
  paidLessonCount: number;
  totalDurationMinutes: number;
  upcomingLiveClasses: number;
  readyToPublish: boolean;
}

export function summarizeCourseCurriculum(
  course: MentoringCourseRecord
): CourseCurriculumSummary {
  let freePreviewCount = 0;
  let totalDurationMinutes = 0;

  for (const lesson of course.lessons) {
    if (lesson.isFreePreview) freePreviewCount += 1;
    totalDurationMinutes += Math.max(0, lesson.durationMinutes);
  }

  const totalLessons = course.lessons.length;
  const paidLessonCount = Math.max(0, totalLessons - freePreviewCount);
  const readyToPublish =
    course.title.trim().length >= 5 &&
    totalLessons >= 3 &&
    freePreviewCount >= 1 &&
    course.pricePkr >= 0;

  return {
    courseId: course.id,
    totalLessons,
    freePreviewCount,
    paidLessonCount,
    totalDurationMinutes,
    upcomingLiveClasses: course.liveClasses.length,
    readyToPublish,
  };
}

export function computeCourseModuleProgress_1(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_2(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_3(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_4(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_5(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_6(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_7(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_8(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_9(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_10(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_11(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_12(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_13(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_14(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_15(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_16(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_17(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_18(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_19(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_20(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_21(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_22(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_23(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_24(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_25(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_26(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_27(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_28(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_29(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_30(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_31(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_32(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_33(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_34(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_35(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_36(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_37(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_38(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_39(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_40(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_41(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_42(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_43(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_44(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_45(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_46(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_47(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_48(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_49(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_50(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_51(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_52(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_53(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_54(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_55(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_56(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_57(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_58(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_59(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_60(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_61(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_62(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_63(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_64(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_65(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_66(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_67(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_68(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_69(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_70(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_71(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_72(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_73(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_74(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_75(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_76(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_77(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_78(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_79(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_80(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_81(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_82(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_83(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_84(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_85(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_86(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_87(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_88(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_89(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_90(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_91(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_92(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_93(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_94(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_95(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_96(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_97(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_98(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_99(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_100(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_101(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_102(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_103(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_104(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_105(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_106(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_107(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_108(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_109(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_110(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_111(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_112(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_113(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_114(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_115(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_116(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_117(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_118(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_119(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_120(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_121(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_122(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_123(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_124(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_125(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_126(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_127(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_128(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_129(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_130(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_131(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_132(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_133(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_134(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_135(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_136(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_137(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_138(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_139(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}

export function computeCourseModuleProgress_140(
  completedLessons: number,
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const bounded = Math.max(0, Math.min(totalLessons, completedLessons));
  return Math.round((bounded / totalLessons) * 100);
}
