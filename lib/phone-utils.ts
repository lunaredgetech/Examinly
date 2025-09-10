export function formatPhoneForApi(phoneNumber: string): string {
  // Remove any non-digit characters
  const digits = phoneNumber.replace(/\D/g, "")

  // Format Kenyan phone numbers to ensure consistency
  if (digits.startsWith("0")) {
    // Convert 07XXXXXXXX to 2547XXXXXXXX format
    return "254" + digits.slice(1)
  } else if (digits.startsWith("7") || digits.startsWith("1")) {
    // If starts with just 7 or 1, add 254 prefix
    return "254" + digits
  } else if (digits.startsWith("254")) {
    // Already in international format
    return digits
  } else if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("1"))) {
    // Handle 7XXXXXXXX format (9 digits)
    return "254" + digits
  }
  
  // Return original if no pattern matches
  return phoneNumber
}
