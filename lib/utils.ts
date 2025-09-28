import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Ensures that exam security settings have proper defaults
 * This enforces security by default as per business requirements
 */
export function ensureSecurityDefaults(settings: any = {}) {
  return {
    ...settings,
    proctoringEnabled: settings.proctoringEnabled ?? true,
    lockdownMode: settings.lockdownMode ?? true,
    antiCheating: {
      preventTabSwitching: true,
      preventCopyPaste: true,
      preventRightClick: true,
      fullScreenMode: true,
      screenRecording: true,
      ...(settings.antiCheating || {})
    }
  }
}
