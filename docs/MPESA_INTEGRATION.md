# M-Pesa Payment Integration Guide

## Overview
This document explains how to set up and use the M-Pesa payment integration in Examinly for subscription billing.

## Features Implemented

### 1. Payment Initiation
- STK Push integration for seamless payment experience
- Phone number validation for Kenyan numbers
- Real-time payment status updates

### 2. Payment Processing
- Automatic subscription activation after successful payment
- Invoice generation for all payments
- Payment history tracking

### 3. Subscription Management  
- Automatic plan upgrades/downgrades
- Subscription renewal handling
- Access control based on subscription status

## API Endpoints

### Payment Initiation
```
POST /api/payments/mpesa/initiate
```

**Request Body:**
```json
{
  "planId": "string",
  "phoneNumber": "string"
}
```

**Response:**
```json
{
  "success": true,
  "paymentId": "string",
  "subscriptionId": "string", 
  "checkoutRequestId": "string",
  "customerMessage": "string",
  "responseCode": "string"
}
```

### Payment Status Check
```
GET /api/payments/mpesa/status?checkoutRequestId={id}
```

**Response:**
```json
{
  "status": "PENDING|COMPLETED|FAILED",
  "amount": number,
  "currency": "string",
  "transactionId": "string",
  "processedAt": "datetime"
}
```

### Payment Callback
```
POST /api/payments/mpesa/callback
```
This endpoint is automatically called by M-Pesa to update payment status.

## Setup Instructions

### 1. Safaricom Developer Portal Setup

1. Visit https://developer.safaricom.co.ke/
2. Create an account and login
3. Create a new M-Pesa app
4. Note down your Consumer Key and Consumer Secret

### 2. Environment Configuration

Copy `.env.example` to `.env.local` and fill in the M-Pesa configuration:

```bash
# M-Pesa Configuration  
MPESA_CONSUMER_KEY="your_consumer_key_here"
MPESA_CONSUMER_SECRET="your_consumer_secret_here"
MPESA_ENVIRONMENT="sandbox" # or "production"
MPESA_SHORT_CODE="174379" # Use 174379 for sandbox
MPESA_INITIATOR_NAME="testapi"
MPESA_LIPA_NA_MPESA_SHORT_CODE="174379" 
MPESA_LIPA_NA_MPESA_PASSKEY="bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919"
MPESA_SECURITY_CREDENTIAL="your_security_credential_here"
```

### 3. Database Schema

Ensure your database has the required tables. Run migrations if needed:

```bash
npx prisma db push
```

### 4. Callback URL Configuration

In production, configure your callback URLs in the Safaricom portal:
- Callback URL: `https://yourdomain.com/api/payments/mpesa/callback`

## Testing

### Sandbox Testing

1. Use the sandbox credentials provided above
2. Test phone numbers for sandbox:
   - `254708374149` (Success)
   - `254700000000` (User cancelled)
   - `254700000001` (Insufficient funds)

### Testing Flow

1. Navigate to parent billing page
2. Click "Upgrade Plan"  
3. Select a paid subscription plan
4. Enter a test phone number
5. Click "Pay with M-Pesa"
6. Check the payment status updates

## Payment Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant MPesa
    participant Database

    User->>Frontend: Select plan & enter phone
    Frontend->>API: POST /api/payments/mpesa/initiate
    API->>Database: Create payment record
    API->>MPesa: Initiate STK Push
    MPesa->>API: STK Response
    API->>Frontend: Return checkout ID
    Frontend->>User: Show "Check your phone"
    
    MPesa->>User: STK Push prompt
    User->>MPesa: Enter PIN & confirm
    MPesa->>API: Payment callback
    API->>Database: Update payment status
    API->>Database: Activate subscription
    
    Frontend->>API: Poll payment status
    API->>Frontend: Payment completed
    Frontend->>User: Success message
```

## Error Handling

### Common Error Scenarios

1. **Invalid phone number**: Validated on frontend before API call
2. **M-Pesa service unavailable**: Graceful error messages shown to user
3. **Payment timeout**: User notified after 2 minutes of polling
4. **Insufficient funds**: Handled via M-Pesa callback status
5. **User cancellation**: Detected through callback processing

### Error Response Format

```json
{
  "error": "string",
  "code": "string", 
  "details": "string"
}
```

## Security Considerations

1. **Callback Validation**: All M-Pesa callbacks are processed and validated
2. **User Authorization**: Only subscription owners can initiate payments  
3. **Amount Validation**: Payment amounts are validated against plan prices
4. **Idempotency**: Duplicate payments are prevented through unique transaction IDs

## Monitoring & Logs

### Payment Logs
All payment activities are logged with the following information:
- Payment initiation attempts
- M-Pesa API responses
- Callback processing results
- Subscription activation events

### Key Metrics to Monitor
- Payment success rate
- Average payment processing time  
- Failed payment reasons
- Subscription activation rate

## Troubleshooting

### Common Issues

1. **STK Push not received**
   - Verify phone number format
   - Check M-Pesa service status
   - Ensure user has M-Pesa registered

2. **Callback not processed**
   - Verify callback URL is accessible
   - Check server logs for errors
   - Ensure database connectivity

3. **Payment successful but subscription not activated**
   - Check callback processing logs
   - Verify subscription creation logic
   - Check for database constraint errors

### Support Information

For production issues:
1. Check payment status in admin panel
2. Review server logs for errors
3. Contact Safaricom support for M-Pesa issues
4. Use payment reversal API if needed

## Production Deployment

### Pre-deployment Checklist

- [ ] Production M-Pesa credentials configured
- [ ] Callback URLs updated in Safaricom portal
- [ ] SSL certificate installed
- [ ] Database migrations applied  
- [ ] Payment monitoring enabled
- [ ] Error alerting configured

### Go-Live Process

1. Deploy to staging and test with sandbox
2. Update environment variables for production
3. Configure production callback URLs
4. Test with small amounts first
5. Monitor payment processing closely
6. Have rollback plan ready

## API Rate Limits

M-Pesa has the following rate limits:
- STK Push: 600 requests per minute
- Status Query: 400 requests per minute  
- Callback: No explicit limit

Implement appropriate retry logic and queuing for high-volume scenarios.