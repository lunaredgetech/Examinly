# Billing System Environment Variables Configuration

## Required Environment Variables

### M-Pesa Configuration
Add these variables to your `.env.local` file for development and to your production environment:

```env
# M-Pesa Daraja API Configuration
MPESA_CONSUMER_KEY=your_consumer_key_here
MPESA_CONSUMER_SECRET=your_consumer_secret_here
MPESA_SHORTCODE=your_business_shortcode_here
MPESA_PASSKEY=your_lipa_na_mpesa_passkey_here

# M-Pesa Environment (sandbox or production)
MPESA_ENVIRONMENT=sandbox

# Callback URLs (must be publicly accessible)
MPESA_CALLBACK_URL=https://your-domain.com/api/payments/mpesa/callback
MPESA_RESULT_URL=https://your-domain.com/api/payments/mpesa/result

# For development (using ngrok or similar)
# MPESA_CALLBACK_URL=https://your-ngrok-url.ngrok.io/api/payments/mpesa/callback
# MPESA_RESULT_URL=https://your-ngrok-url.ngrok.io/api/payments/mpesa/result
```

### Database Configuration
Ensure your database URL is configured for production:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/examinly_prod
```

### NextAuth Configuration
Configure authentication for production:

```env
NEXTAUTH_SECRET=your_production_secret_here
NEXTAUTH_URL=https://your-domain.com
```

## M-Pesa Setup Instructions

### 1. Safaricom Developer Account Setup
1. Visit [Safaricom Developers Portal](https://developer.safaricom.co.ke/)
2. Create an account or sign in
3. Create a new app for your business
4. Choose "Lipa na M-Pesa Online" product

### 2. Get Credentials
From your Safaricom Developer dashboard:
- **Consumer Key**: Found in your app details
- **Consumer Secret**: Found in your app details  
- **Business Shortcode**: Your M-Pesa business number
- **Passkey**: Lipa na M-Pesa Online passkey from your app

### 3. Sandbox vs Production

#### Sandbox (Development)
- Use test credentials from Safaricom Developer Portal
- Set `MPESA_ENVIRONMENT=sandbox`
- Use test phone numbers: 254708374149, 254720000000
- Callback URLs can be localhost with ngrok

#### Production
- Apply for production credentials through Safaricom
- Set `MPESA_ENVIRONMENT=production`
- Callback URLs must be publicly accessible HTTPS endpoints
- Requires business registration and verification

### 4. Callback URL Configuration

Your callback URLs must:
- Be publicly accessible (no localhost in production)
- Use HTTPS protocol
- Respond with 200 OK status
- Handle both success and failure scenarios

For development, use ngrok to expose your local server:
```bash
# Install ngrok
npm install -g ngrok

# Expose your Next.js app
ngrok http 3000

# Use the provided HTTPS URL for callbacks
```

### 5. Testing

Test the integration with:
1. Create subscription plans in admin dashboard
2. Navigate to parent billing page
3. Select a plan and initiate payment
4. Use test phone number in sandbox
5. Verify payment status updates

## Deployment Checklist

- [ ] Set all environment variables in production
- [ ] Verify callback URLs are accessible
- [ ] Test M-Pesa integration in sandbox
- [ ] Apply for production M-Pesa credentials
- [ ] Configure production database
- [ ] Set up monitoring for payment failures
- [ ] Document subscription plan management for admins

## Troubleshooting

### Common Issues

1. **Invalid Credentials Error**
   - Verify MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET
   - Check environment (sandbox vs production)

2. **Callback URL Not Reachable**
   - Ensure URLs are publicly accessible
   - Check HTTPS certificate validity
   - Verify firewall settings

3. **Payment Timeout**
   - Check phone number format (254XXXXXXXXX)
   - Verify sufficient balance in test/live account
   - Check M-Pesa service status

4. **Database Connection Issues**
   - Verify DATABASE_URL format
   - Check database server accessibility
   - Ensure Prisma schema is up to date

### Support Contacts

- Safaricom Developer Support: developer@safaricom.co.ke
- M-Pesa Integration Support: mpesaapi@safaricom.co.ke

## Security Notes

- Never commit environment variables to version control
- Use strong, unique values for NEXTAUTH_SECRET
- Regularly rotate API credentials
- Monitor payment transactions for anomalies
- Implement proper error handling and logging