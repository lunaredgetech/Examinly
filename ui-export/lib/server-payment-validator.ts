import { mpesaService } from "@/lib/mpesa-service"

/**
 * Server-side M-Pesa validation utilities
 * These functions can only be used in API routes or server components
 */

export class ServerPaymentValidator {
  
  /**
   * Check M-Pesa service configuration
   */
  static validateMpesaConfig(): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    try {
      const isConfigValid = mpesaService.validateConfig()
      
      if (!isConfigValid) {
        errors.push("M-Pesa service configuration is invalid")
      }

      // Check required environment variables
      const requiredVars = [
        'MPESA_CONSUMER_KEY',
        'MPESA_CONSUMER_SECRET', 
        'MPESA_SHORT_CODE',
        'MPESA_LIPA_NA_MPESA_SHORT_CODE',
        'MPESA_LIPA_NA_MPESA_PASSKEY'
      ]

      for (const envVar of requiredVars) {
        if (!process.env[envVar]) {
          errors.push(`Missing environment variable: ${envVar}`)
        }
      }

      // Validate callback URL
      if (!process.env.NEXTAUTH_URL) {
        errors.push("Missing NEXTAUTH_URL for callback configuration")
      }

    } catch (error) {
      errors.push("Error validating M-Pesa configuration")
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * Validate payment request server-side
   */
  static async validatePaymentRequest(
    phoneNumber: string,
    planId: string,
    amount: number
  ): Promise<{
    isValid: boolean
    errors: string[]
    formattedPhone?: string
  }> {
    const errors: string[] = []

    // Import the client-side validator
    const { PaymentValidator } = await import("@/lib/payment-validator")
    
    // Validate phone number
    const phoneValidation = PaymentValidator.validateKenyanPhoneNumber(phoneNumber)
    if (!phoneValidation.isValid) {
      errors.push(phoneValidation.error || "Invalid phone number")
    }

    // Validate amount
    const amountValidation = PaymentValidator.validatePaymentAmount(amount)
    if (!amountValidation.isValid) {
      errors.push(amountValidation.error || "Invalid amount")
    }

    // Validate M-Pesa configuration
    const configValidation = this.validateMpesaConfig()
    if (!configValidation.isValid) {
      errors.push(...configValidation.errors)
    }

    return {
      isValid: errors.length === 0,
      errors,
      formattedPhone: phoneValidation.formatted
    }
  }
}

export default ServerPaymentValidator