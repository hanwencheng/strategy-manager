// Test script to verify API configuration
// Run this with: npx ts-node lib/test-config.ts

import { API_CONFIG } from './config'

console.log('🔧 API Configuration Test')
console.log('========================')
console.log(`Base URL: ${API_CONFIG.baseUrl}`)
console.log(`Username: ${API_CONFIG.username}`)
console.log(`Password: ${'*'.repeat(API_CONFIG.password.length)}`)
console.log('')

console.log('🌐 Endpoint Examples:')
console.log('=====================')
console.log(`Accounts: ${API_CONFIG.getEndpoint('accounts/')}`)
console.log(`Controllers: ${API_CONFIG.getEndpoint('controllers/configs/')}`)
console.log(`Bot Status: ${API_CONFIG.getEndpoint('bot-orchestration/status')}`)
console.log('')

console.log('🔐 Authentication:')
console.log('=================')
console.log(`Auth Header: ${API_CONFIG.getAuthHeader()}`)
console.log('')

console.log('💡 To switch to remote server:')
console.log('==============================')
console.log('1. Create .env.local file with:')
console.log('   NEXT_PUBLIC_HUMMINGBOT_API_URL=http://18.136.61.123:8000')
console.log('2. Restart the development server: npm run dev')
console.log('')
console.log('Or edit /lib/config.ts directly and change the baseUrl')