import { Mpesa } from "mpesa-api";

/**
 * M-Pesa configuration and utilities for Excellenta
 */

// M-Pesa configuration interface
export interface MpesaConfig {
  consumerKey: string;
  consumerSecret: string;
  environment: "sandbox" | "production";
  shortCode: string;
  initiatorName: string;
  lipaNaMpesaShortCode: string;
  lipaNaMpesaPassKey: string;
  securityCredential?: string;
  certificatePath?: string;
}

// Payment status enum
export enum MpesaPaymentStatus {
  PENDING = "PENDING",
  SUCCESS = "SUCCESS", 
  FAILED = "FAILED",
  TIMEOUT = "TIMEOUT",
  CANCELLED = "CANCELLED"
}

// STK Push request interface
export interface StkPushRequest {
  phoneNumber: string;
  amount: number;
  accountReference: string;
  transactionDescription: string;
  callbackUrl: string;
}

// STK Push response interface
export interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

// Callback response interface
export interface MpesaCallback {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResultCode: number;
  ResultDesc: string;
  CallbackMetadata?: {
    Item: Array<{
      Name: string;
      Value: string | number;
    }>;
  };
}

class MpesaService {
  private mpesaApi: Mpesa | null = null;
  private config: MpesaConfig;

  constructor() {
    this.config = {
      consumerKey: process.env.MPESA_CONSUMER_KEY || "",
      consumerSecret: process.env.MPESA_CONSUMER_SECRET || "",
      environment: (process.env.MPESA_ENVIRONMENT as "sandbox" | "production") || "sandbox",
      shortCode: process.env.MPESA_SHORT_CODE || "",
      initiatorName: process.env.MPESA_INITIATOR_NAME || "",
      lipaNaMpesaShortCode: process.env.MPESA_LIPA_NA_MPESA_SHORT_CODE || "",
      lipaNaMpesaPassKey: process.env.MPESA_LIPA_NA_MPESA_PASSKEY || "",
      securityCredential: process.env.MPESA_SECURITY_CREDENTIAL || "",
    };
  }

  /**
   * Lazy initialization of M-Pesa API to avoid file system access during build
   */
  private initializeMpesaApi() {
    if (!this.mpesaApi) {
      // Initialize mpesa-api instance with credentials
      const credentials = {
        clientKey: this.config.consumerKey,
        clientSecret: this.config.consumerSecret,
        initiatorPassword: this.config.securityCredential || "",
        // Don't specify certificatePath to use default embedded certificates
      };

      this.mpesaApi = new Mpesa(credentials, this.config.environment);

      // Validate configuration on initialization
      if (!this.validateConfig()) {
        console.warn("M-Pesa service initialized with incomplete configuration. Some operations may fail.");
      }
    }
    return this.mpesaApi;
  }

  /**
   * Initiate STK Push for subscription payment
   */
  async initiateSubscriptionPayment(
    phoneNumber: string,
    amount: number,
    subscriptionId: string,
    planName: string
  ): Promise<StkPushResponse> {
    try {
      const mpesa = this.initializeMpesaApi();
      
      // Format phone number (ensure it starts with 254)
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Generate unique account reference
      const accountRef = `SUB_${subscriptionId}_${Date.now()}`;
      
      // Create callback URL - use specific M-Pesa callback URL if provided, fallback to NEXTAUTH_URL
      const baseUrl = process.env.MPESA_CALLBACK_BASE_URL || process.env.NEXTAUTH_URL;
      const callbackUrl = `${baseUrl}/api/payments/mpesa/callback`;
      
      const result = await mpesa.lipaNaMpesaOnline({
        BusinessShortCode: parseInt(this.config.lipaNaMpesaShortCode),
        Amount: amount,
        PartyA: formattedPhone,
        PartyB: this.config.lipaNaMpesaShortCode, // Same as BusinessShortCode
        PhoneNumber: formattedPhone,
        CallBackURL: callbackUrl,
        AccountReference: accountRef,
        passKey: this.config.lipaNaMpesaPassKey,
        TransactionType: "CustomerPayBillOnline",
        TransactionDesc: `Payment for ${planName} subscription`,
      });

      return result;
    } catch (error) {
      console.error("Error initiating M-Pesa payment:", error);
      
      // Check for specific M-Pesa errors
      if (error && typeof error === 'object' && 'data' in error) {
        const mpesaError = error as any;
        if (mpesaError.data?.errorCode === '400.002.02') {
          throw new Error(
            "Invalid CallBackURL: The callback URL must be publicly accessible. " +
            "For development, use ngrok or similar service. " +
            "Set MPESA_CALLBACK_BASE_URL environment variable with your public URL."
          );
        }
      }
      
      throw new Error("Failed to initiate M-Pesa payment");
    }
  }

  /**
   * Query STK Push payment status
   */
  async queryPaymentStatus(checkoutRequestId: string): Promise<any> {
    try {
      const mpesa = this.initializeMpesaApi();
      
      const result = await mpesa.lipaNaMpesaQuery({
        BusinessShortCode: parseInt(this.config.lipaNaMpesaShortCode),
        CheckoutRequestID: checkoutRequestId,
        passKey: this.config.lipaNaMpesaPassKey,
      });
      return result;
    } catch (error) {
      console.error("Error querying M-Pesa payment status:", error);
      throw new Error("Failed to query payment status");
    }
  }

  /**
   * Process M-Pesa callback
   */
  async processCallback(callbackData: MpesaCallback): Promise<{
    status: MpesaPaymentStatus;
    transactionId?: string;
    amount?: number;
    phoneNumber?: string;
    accountReference?: string;
  }> {
    try {
      const { ResultCode, ResultDesc, CallbackMetadata } = callbackData;

      if (ResultCode === 0) {
        // Payment successful
        const metadata = CallbackMetadata?.Item || [];
        
        const amount = metadata.find(item => item.Name === "Amount")?.Value as number;
        const transactionId = metadata.find(item => item.Name === "MpesaReceiptNumber")?.Value as string;
        const phoneNumber = metadata.find(item => item.Name === "PhoneNumber")?.Value as string;
        
        return {
          status: MpesaPaymentStatus.SUCCESS,
          transactionId,
          amount,
          phoneNumber: phoneNumber?.toString(),
          accountReference: callbackData.MerchantRequestID,
        };
      } else {
        // Payment failed
        return {
          status: MpesaPaymentStatus.FAILED,
        };
      }
    } catch (error) {
      console.error("Error processing M-Pesa callback:", error);
      return {
        status: MpesaPaymentStatus.FAILED,
      };
    }
  }

  /**
   * Format phone number for M-Pesa (ensure it starts with 254)
   */
  private formatPhoneNumber(phoneNumber: string): string {
    // Remove any non-digit characters
    const cleaned = phoneNumber.replace(/\D/g, "");
    
    // Handle different formats
    if (cleaned.startsWith("254")) {
      return parseInt(cleaned).toString(); // Remove leading zeros
    } else if (cleaned.startsWith("0")) {
      return `254${cleaned.substring(1)}`;
    } else if (cleaned.startsWith("7") || cleaned.startsWith("1")) {
      return `254${cleaned}`;
    }
    
    throw new Error("Invalid phone number format");
  }

  /**
   * Validate callback URL configuration
   */
  private validateCallbackUrl(): boolean {
    const baseUrl = process.env.MPESA_CALLBACK_BASE_URL || process.env.NEXTAUTH_URL;
    
    if (!baseUrl) {
      console.warn("No callback base URL configured for M-Pesa");
      return false;
    }
    
    // Check if URL is localhost (which won't work with M-Pesa)
    if (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')) {
      console.warn(
        "M-Pesa callback URL is set to localhost. " +
        "This will not work for actual payments. " +
        "Use ngrok or similar service for development testing."
      );
      return false;
    }
    
    // Check if URL is HTTPS (required for production)
    if (this.config.environment === 'production' && !baseUrl.startsWith('https://')) {
      console.error("M-Pesa callback URL must use HTTPS in production");
      return false;
    }
    
    return true;
  }

  /**
   * Validate M-Pesa configuration
   */
  validateConfig(): boolean {
    const requiredFields = [
      "consumerKey",
      "consumerSecret",
      "shortCode",
      "initiatorName",
      "lipaNaMpesaShortCode",
      "lipaNaMpesaPassKey",
    ];

    const missingFields: string[] = [];

    for (const field of requiredFields) {
      if (!this.config[field as keyof MpesaConfig]) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      console.error(`M-Pesa service configuration is invalid, Missing environment variable${missingFields.length > 1 ? 's' : ''}: ${missingFields.map(f => `MPESA_${f.replace(/([A-Z])/g, '_$1').toUpperCase().replace('LIPA_NA_MPESA_PASS_KEY', 'LIPA_NA_MPESA_PASSKEY')}`).join(', ')}`);
      return false;
    }

    // Validate callback URL configuration
    if (!this.validateCallbackUrl()) {
      console.warn("M-Pesa callback URL configuration issue detected");
    }

    return true;
  }

  /**
   * Get account balance
   */
  async getAccountBalance(): Promise<any> {
    try {
      const mpesa = this.initializeMpesaApi();
      
      const baseUrl = process.env.MPESA_CALLBACK_BASE_URL || process.env.NEXTAUTH_URL;
      const callbackUrl = `${baseUrl}/api/payments/mpesa/balance/callback`;
      const queueUrl = `${baseUrl}/api/payments/mpesa/balance/queue`;
      
      const result = await mpesa.accountBalance({
        Initiator: this.config.initiatorName,
        PartyA: this.config.shortCode,
        IdentifierType: "4", // 4 for shortcode
        QueueTimeOutURL: queueUrl,
        ResultURL: callbackUrl,
        CommandID: "AccountBalance",
        Remarks: "Account balance query",
      });
      
      return result;
    } catch (error) {
      console.error("Error getting M-Pesa account balance:", error);
      throw new Error("Failed to get account balance");
    }
  }

  /**
   * Reverse a transaction
   */
  async reverseTransaction(
    transactionId: string,
    amount: number,
    remarks: string = "Subscription payment reversal"
  ): Promise<any> {
    try {
      const mpesa = this.initializeMpesaApi();
      
      const baseUrl = process.env.MPESA_CALLBACK_BASE_URL || process.env.NEXTAUTH_URL;
      const callbackUrl = `${baseUrl}/api/payments/mpesa/reversal/callback`;
      const queueUrl = `${baseUrl}/api/payments/mpesa/reversal/queue`;
      
      const result = await mpesa.reversal({
        Initiator: this.config.initiatorName,
        TransactionID: transactionId,
        Amount: amount,
        ReceiverParty: this.config.shortCode,
        ResultURL: callbackUrl,
        QueueTimeOutURL: queueUrl,
        CommandID: "TransactionReversal",
        RecieverIdentifierType: "4",
        Remarks: remarks,
        Occasion: "Subscription Reversal",
      });
      
      return result;
    } catch (error) {
      console.error("Error reversing M-Pesa transaction:", error);
      throw new Error("Failed to reverse transaction");
    }
  }
}

// Export singleton instance
export const mpesaService = new MpesaService();

// Export types and classes
export { MpesaService };
export default mpesaService;