import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Add a stable date formatter to avoid hydration mismatches due to environment locale/timezone
export function formatDate(
  dateInput: string | number | Date,
  options: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "2-digit" },
  locale: string = "en-GB"
) {
  const d = new Date(dateInput)
  if (isNaN(d.getTime())) return ""
  // Force UTC to avoid timezone-induced day shifts between server and client
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(d)
}

// Production-ready logging utilities
export const isDev = process.env.NODE_ENV === 'development'
export const isDebugEnabled = process.env.DEBUG === 'true' || isDev

export const logger = {
  debug: (...args: any[]) => { if (isDebugEnabled) console.log(...args) },
  info: (...args: any[]) => { if (isDev) console.log(...args) },
  warn: (...args: any[]) => { if (isDev) console.warn(...args) },
  error: (...args: any[]) => { console.error(...args) },
  api: (operation: string, ...args: any[]) => { if (isDev) console.log(`[${operation}]`, ...args) },
  apiError: (operation: string, error: unknown) => { console.error(`[${operation}]`, error) },
}
