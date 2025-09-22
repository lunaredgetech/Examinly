declare module 'mpesa-node' {
  interface MpesaConfig {
    consumerKey: string;
    consumerSecret: string;
    environment?: 'sandbox' | 'production';
    shortCode?: string;
    initiatorName?: string;
    lipaNaMpesaShortCode?: string;
    lipaNaMpesaShortPass?: string;
    securityCredential?: string;
    certPath?: string;
  }

  class Mpesa {
    constructor(config: MpesaConfig);
    
    lipaNaMpesaOnline(
      senderMsisdn: string | number,
      amount: number,
      callbackUrl: string,
      accountRef: string,
      transactionDesc?: string,
      transactionType?: string,
      shortCode?: string,
      passKey?: string
    ): Promise<any>;
    
    lipaNaMpesaQuery(
      checkoutRequestId: string,
      shortCode?: string,
      passKey?: string
    ): Promise<any>;
    
    c2bSimulate(
      msisdn: string | number,
      amount: number,
      billRefNumber: string,
      commandId?: string,
      shortCode?: string
    ): Promise<any>;
    
    c2bRegister(
      confirmationUrl: string,
      validationUrl: string,
      shortCode?: string,
      responseType?: string
    ): Promise<any>;
    
    b2c(
      senderParty: string | number,
      receiverParty: string | number,
      amount: number,
      queueUrl: string,
      resultUrl: string,
      commandId?: string,
      initiatorName?: string,
      remarks?: string,
      occasion?: string
    ): Promise<any>;
    
    b2b(
      senderParty: string | number,
      receiverParty: string | number,
      amount: number,
      queueUrl: string,
      resultUrl: string,
      senderType?: number,
      receiverType?: number,
      initiator?: string,
      commandId?: string,
      accountRef?: string,
      remarks?: string
    ): Promise<any>;
    
    accountBalance(
      shortCode: string | number,
      idType: number,
      queueUrl: string,
      resultUrl: string,
      remarks?: string,
      initiator?: string,
      commandId?: string
    ): Promise<any>;
    
    transactionStatus(
      transactionId: string,
      receiverParty: string | number,
      idType: number,
      queueUrl: string,
      resultUrl: string,
      remarks?: string,
      occasion?: string,
      initiator?: string,
      commandId?: string
    ): Promise<any>;
    
    reversal(
      transactionId: string,
      amount: number,
      queueUrl: string,
      resultUrl: string,
      shortCode?: string | number,
      remarks?: string,
      occasion?: string,
      initiator?: string,
      receiverIdType?: string,
      commandId?: string
    ): Promise<any>;
    
    configs: {
      shortCode: string;
      [key: string]: any;
    };
  }

  export = Mpesa;
}