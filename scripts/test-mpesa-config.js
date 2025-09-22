#!/usr/bin/env node

/**
 * M-Pesa Configuration Test
 * Run this script to validate M-Pesa service configuration
 * 
 * Usage: node test-mpesa-config.js
 */

const { loadEnvConfig } = require('@next/env')
const path = require('path')

// Load environment variables
const projectDir = path.resolve(process.cwd())
loadEnvConfig(projectDir)

console.log('🔍 M-Pesa Configuration Test')
console.log('==============================\n')

// Check required environment variables
const requiredVars = [
  'MPESA_CONSUMER_KEY',
  'MPESA_CONSUMER_SECRET', 
  'MPESA_ENVIRONMENT',
  'MPESA_SHORT_CODE',
  'MPESA_INITIATOR_NAME',
  'MPESA_LIPA_NA_MPESA_SHORT_CODE',
  'MPESA_LIPA_NA_MPESA_PASSKEY',
  'MPESA_SECURITY_CREDENTIAL'
]

const optionalVars = [
  'MPESA_CALLBACK_BASE_URL',
  'NEXTAUTH_URL'
]

let configValid = true

console.log('📋 Required Environment Variables:')
requiredVars.forEach(varName => {
  const value = process.env[varName]
  const status = value ? '✅' : '❌'
  const displayValue = value ? (varName.includes('SECRET') || varName.includes('KEY') ? '[HIDDEN]' : value) : 'NOT SET'
  console.log(`   ${status} ${varName}: ${displayValue}`)
  if (!value) configValid = false
})

console.log('\n📋 Optional Environment Variables:')
optionalVars.forEach(varName => {
  const value = process.env[varName]
  const status = value ? '✅' : '⚠️ '
  console.log(`   ${status} ${varName}: ${value || 'NOT SET'}`)
})

// Check callback URL configuration
console.log('\n🔗 Callback URL Analysis:')
const baseUrl = process.env.MPESA_CALLBACK_BASE_URL || process.env.NEXTAUTH_URL
const environment = process.env.MPESA_ENVIRONMENT || 'sandbox'

if (!baseUrl) {
  console.log('   ❌ No callback base URL configured')
  configValid = false
} else {
  console.log(`   📡 Base URL: ${baseUrl}`)
  console.log(`   🔗 Callback: ${baseUrl}/api/payments/mpesa/callback`)
  
  if (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')) {
    console.log('   ⚠️  Using localhost - this will NOT work with actual M-Pesa payments')
    console.log('   💡 For testing, use ngrok: npx ngrok http 3000')
  }
  
  if (environment === 'production' && !baseUrl.startsWith('https://')) {
    console.log('   ❌ Production requires HTTPS callback URL')
    configValid = false
  } else if (environment === 'sandbox' && baseUrl.startsWith('https://')) {
    console.log('   ✅ HTTPS URL - good for both sandbox and production')
  }
}

console.log('\n🎯 Overall Configuration Status:')
if (configValid) {
  console.log('   ✅ Configuration appears valid')
  if (baseUrl && (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1'))) {
    console.log('   ⚠️  However, localhost URLs won\'t work for actual payments')
  } else {
    console.log('   🚀 Ready for M-Pesa integration')
  }
} else {
  console.log('   ❌ Configuration has issues - check missing variables')
}

console.log('\n📚 Next Steps:')
if (baseUrl && (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1'))) {
  console.log('   1. Install ngrok: npm install -g ngrok')
  console.log('   2. Start ngrok: ngrok http 3000')
  console.log('   3. Copy the https URL from ngrok')
  console.log('   4. Add to .env.local: MPESA_CALLBACK_BASE_URL="https://your-ngrok-url.ngrok.io"')
  console.log('   5. Restart your development server')
}
console.log('   • Test payment flow through your application')
console.log('   • Monitor callback endpoint for responses')

console.log('\n=============================')
console.log('M-Pesa Configuration Test Complete')