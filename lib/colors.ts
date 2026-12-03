export type CourseColorKey =
  | "biru"
  | "magenta"
  | "hijau"
  | "ungu"
  | "aqua"
  | "oranye"
  | "pink";

export interface CourseColorMeta {
  key: CourseColorKey;
  label: string;
  hex: string;
  softBg: string;
  darkSoftBg: string;
  text: string;
  border: string;
  emoji: string;
}

export const COURSE_COLORS: Record<CourseColorKey, CourseColorMeta> = {
  biru: {
    key: "biru",
    label: "Biru",
    hex: "#378ADD",
    softBg: "bg-[#E7F2FD]",
    darkSoftBg: "dark:bg-[#193554]",
    text: "text-[#1D63B0] dark:text-[#84BDF7]",
    border: "border-[#B9DAFA] dark:border-[#274F7B]",
    emoji: "🔵",
  },
  magenta: {
    key: "magenta",
    label: "Magenta",
    hex: "#D63384",
    softBg: "bg-[#FCE8F2]",
    darkSoftBg: "dark:bg-[#4D1633]",
    text: "text-[#A61E61] dark:text-[#F58BBF]",
    border: "border-[#F7BDDA] dark:border-[#782450]",
    emoji: "🟣",
  },
  hijau: {
    key: "hijau",
    label: "Hijau",
    hex: "#639922",
    softBg: "bg-[#EDF6E2]",
    darkSoftBg: "dark:bg-[#223B0B]",
    text: "text-[#477114] dark:text-[#A4D866]",
    border: "border-[#CFE6B3] dark:border-[#395D14]",
    emoji: "🟢",
  },
  ungu: {
    key: "ungu",
    label: "Ungu",
    hex: "#7C5CFC",
    softBg: "bg-[#EFEBFF]",
    darkSoftBg: "dark:bg-[#2A1F5B]",
    text: "text-[#5738D6] dark:text-[#B8A5FF]",
    border: "border-[#D6CCFF] dark:border-[#463496]",
    emoji: "🟣",
  },
  aqua: {
    key: "aqua",
    label: "Aqua",
    hex: "#0CA6B8",
    softBg: "bg-[#E3F8FA]",
    darkSoftBg: "dark:bg-[#0B3C42]",
    text: "text-[#087A87] dark:text-[#6EE2EF]",
    border: "border-[#B4ECF2] dark:border-[#125D67]",
    emoji: "🩵",
  },
  oranye: {
    key: "oranye",
    label: "Oranye",
    hex: "#D85A30",
    softBg: "bg-[#FDECE6]",
    darkSoftBg: "dark:bg-[#4D1F10]",
    text: "text-[#AA3F1C] dark:text-[#F49A7C]",
    border: "border-[#F9CBB9] dark:border-[#753019]",
    emoji: "🟠",
  },
  pink: {
    key: "pink",
    label: "Pink",
    hex: "#EC4899",
    softBg: "bg-[#FDF2F8]",
    darkSoftBg: "dark:bg-[#501533]",
    text: "text-[#BE185D] dark:text-[#F9A8D4]",
    border: "border-[#FBCFE8] dark:border-[#7E2252]",
    emoji: "🩷",
  },
};

export const COURSE_COLOR_LIST = Object.values(COURSE_COLORS);

export function getCourseColor(color?: string | null): CourseColorMeta {
  if (color && color in COURSE_COLORS) {
    return COURSE_COLORS[color as CourseColorKey];
  }
  return COURSE_COLORS.biru;
}
