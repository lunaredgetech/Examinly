/**
 * Utility functions for M-Pesa payment validation and testing
 * Client-side safe validation functions
 */

export class PaymentValidator {
  
  /**
   * Validate Kenyan phone number format
   */
  static validateKenyanPhoneNumber(phoneNumber: string): {
    isValid: boolean
    formatted?: string
    error?: string
  } {
    if (!phoneNumber) {
      return { isValid: false, error: "Phone number is required" }
    }

    // Remove spaces and special characters
    const cleaned = phoneNumber.replace(/\s+/g, '').replace(/[^0-9+]/g, '')

    // Check various Kenyan phone number formats
    const patterns = [
      /^(\+254|254)[7][0-9]{8}$/, // +254712345678 or 254712345678
      /^0[7][0-9]{8}$/,           // 0712345678
      /^[7][0-9]{8}$/             // 712345678
    ]

    const isValid = patterns.some(pattern => pattern.test(cleaned))

    if (!isValid) {
      return { 
        isValid: false, 
        error: "Please enter a valid Kenyan phone number (e.g., 0712345678)" 
      }
    }

    // Format to standard 254 format
    let formatted = cleaned

    if (formatted.startsWith('+254')) {
      formatted = formatted.substring(1)
    } else if (formatted.startsWith('0')) {
      formatted = '254' + formatted.substring(1)
    } else if (formatted.startsWith('7')) {
      formatted = '254' + formatted
    }

    return { isValid: true, formatted }
  }

  /**
   * Validate payment amount
   */
  static validatePaymentAmount(amount: number): {
    isValid: boolean
    error?: string
  } {
    if (!amount || amount <= 0) {
      return { isValid: false, error: "Amount must be greater than 0" }
    }

    if (amount < 1) {
      return { isValid: false, error: "Minimum payment amount is KES 1" }
    }

    if (amount > 150000) {
      return { isValid: false, error: "Maximum payment amount is KES 150,000" }
    }

    return { isValid: true }
  }

  /**
   * Check M-Pesa service configuration (server-side only)
   * This function should only be called from API routes
   */
  static validateMpesaConfigServer(): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    try {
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
   * Generate test phone numbers for different scenarios
   */
  static getTestPhoneNumbers() {
    return {
      success: '254708374149',        // Payment will succeed
      userCancelled: '254700000000',  // User will cancel
      insufficientFunds: '254700000001', // Insufficient funds
      invalidPin: '254700000002',     // Invalid PIN
      timeout: '254700000003'         // Request timeout
    }
  }

  /**
   * Format currency for display
   */
  static formatCurrency(amount: number, currency: string = 'KES'): string {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount)
  }

  /**
   * Parse M-Pesa result codes
   */
  static parseResultCode(code: number | string): {
    status: 'SUCCESS' | 'FAILED' | 'PENDING'
    message: string
  } {
    const numericCode = typeof code === 'string' ? parseInt(code) : code

    const resultCodes: Record<number, { status: any, message: string }> = {
      0: { status: 'SUCCESS', message: 'The service request is processed successfully' },
      1: { status: 'FAILED', message: 'Insufficient funds in the utility account' },
      2: { status: 'FAILED', message: 'Less than the minimum transaction value' },
      3: { status: 'FAILED', message: 'More than the maximum transaction value' },
      4: { status: 'FAILED', message: 'Would exceed the daily transfer limit' },
      5: { status: 'FAILED', message: 'Would exceed the minimum balance' },
      6: { status: 'FAILED', message: 'Unresolved primary party' },
      7: { status: 'FAILED', message: 'Unresolved receiver party' },
      8: { status: 'FAILED', message: 'Would exceed the maximum balance' },
      11: { status: 'FAILED', message: 'Debit account invalid' },
      12: { status: 'FAILED', message: 'Credit account invalid' },
      13: { status: 'FAILED', message: 'Unresolved debit account' },
      14: { status: 'FAILED', message: 'Unresolved credit account' },
      15: { status: 'FAILED', message: 'Duplicate detected' },
      17: { status: 'FAILED', message: 'Internal failure' },
      20: { status: 'FAILED', message: 'Unresolved initiator' },
      26: { status: 'FAILED', message: 'Traffic blocking condition in place' },
      1032: { status: 'FAILED', message: 'Request cancelled by user' }
    }

    const result = resultCodes[numericCode]
    
    return result || { 
      status: 'FAILED', 
      message: `Unknown result code: ${code}` 
    }
  }

  /**
   * Generate payment reference
   */
  static generatePaymentReference(prefix: string = 'PAY'): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 8)
    return `${prefix}_${timestamp}_${random}`.toUpperCase()
  }
}

export default PaymentValidator