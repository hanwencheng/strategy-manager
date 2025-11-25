#!/usr/bin/env node

/**
 * Simple test script to verify remote API authentication
 * Reads configuration from .env.local and tests connection
 */

const fs = require('fs');
const path = require('path');

// Read .env.local file
function loadEnvLocal() {
  const envPath = path.join(__dirname, '.env.local');

  if (!fs.existsSync(envPath)) {
    console.error('❌ .env.local file not found');
    return {};
  }

  const envContent = fs.readFileSync(envPath, 'utf8');
  const env = {};

  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        env[key] = valueParts.join('=');
      }
    }
  });

  return env;
}

// Generate auth header exactly like Python implementation
function generateAuthHeader(username, password) {
  const authStr = `${username}:${password}`;
  console.log(`🔐 Auth string: "${authStr}"`);

  // Method 1: Simple btoa (JavaScript default)
  const simpleBtoa = btoa(authStr);
  console.log(`📝 Simple btoa: ${simpleBtoa}`);

  // Method 2: UTF-8 encoding (matching Python)
  const utf8Bytes = new TextEncoder().encode(authStr);
  const utf8Btoa = btoa(String.fromCharCode(...utf8Bytes));
  console.log(`📝 UTF-8 btoa: ${utf8Btoa}`);

  // Method 3: Manual verification
  const buffer = Buffer.from(authStr, 'utf8');
  const nodeBase64 = buffer.toString('base64');
  console.log(`📝 Node.js base64: ${nodeBase64}`);

  return `Basic ${utf8Btoa}`;
}

// Test with curl -u method
async function testWithCurl(url, username, password) {
  console.log(`\n🧪 Testing with curl -u method:`);
  const { spawn } = require('child_process');

  return new Promise((resolve) => {
    const testEndpoint = `${url}/accounts/`;
    const curlArgs = [
      '-u', `${username}:${password}`,
      '-H', 'Accept: application/json',
      '-H', 'User-Agent: Strategy-Manager-Test/1.0',
      '--connect-timeout', '15',
      '-w', '\\n%{http_code}\\n%{time_total}',
      testEndpoint
    ];

    console.log(`💻 Curl command: curl ${curlArgs.join(' ')}`);

    const curl = spawn('curl', curlArgs);
    let output = '';
    let error = '';

    curl.stdout.on('data', (data) => {
      output += data.toString();
    });

    curl.stderr.on('data', (data) => {
      error += data.toString();
    });

    curl.on('close', (code) => {
      const lines = output.trim().split('\n');
      const responseBody = lines.slice(0, -2).join('\n');
      const httpCode = lines[lines.length - 2];
      const timeTotal = parseFloat(lines[lines.length - 1]);

      console.log(`📊 Curl Status: ${httpCode}`);
      console.log(`⏱️  Curl Response time: ${(timeTotal * 1000).toFixed(0)}ms`);
      console.log(`📄 Curl Response body: ${responseBody}`);

      if (error) {
        console.log(`⚠️  Curl stderr: ${error}`);
      }

      resolve({
        success: httpCode === '200',
        status: parseInt(httpCode),
        responseTime: timeTotal * 1000,
        body: responseBody,
        error: error || (httpCode !== '200' ? `HTTP ${httpCode}` : undefined)
      });
    });

    curl.on('error', (err) => {
      console.log(`❌ Curl error: ${err.message}`);
      resolve({
        success: false,
        error: `Curl error: ${err.message}`
      });
    });
  });
}

// Test API connection
async function testConnection(url, authHeader) {
  console.log(`🌐 Testing connection to: ${url}`);
  console.log(`🔑 Using auth header: ${authHeader}`);

  const testEndpoint = `${url}/accounts/`;

  try {
    const startTime = Date.now();

    const response = await fetch(testEndpoint, {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
        'Accept': 'application/json',
        'User-Agent': 'Strategy-Manager-Test/1.0'
      },
      signal: AbortSignal.timeout(15000) // 15 second timeout
    });

    const responseTime = Date.now() - startTime;

    console.log(`⏱️  Response time: ${responseTime}ms`);
    console.log(`📊 Status: ${response.status} ${response.statusText}`);

    // Try to read response body
    let responseBody = '';
    try {
      responseBody = await response.text();
      console.log(`📄 Response body: ${responseBody}`);

      // Try to parse as JSON
      if (responseBody) {
        try {
          const json = JSON.parse(responseBody);
          console.log(`📋 Parsed JSON:`, json);
        } catch (e) {
          console.log(`⚠️  Response is not JSON`);
        }
      }
    } catch (e) {
      console.log(`⚠️  Could not read response body: ${e.message}`);
    }

    if (response.ok) {
      console.log(`✅ Connection successful!`);
      return { success: true, status: response.status, responseTime, body: responseBody };
    } else {
      console.log(`❌ Connection failed: HTTP ${response.status}`);
      return { success: false, status: response.status, responseTime, error: `HTTP ${response.status}: ${response.statusText}`, body: responseBody };
    }

  } catch (error) {
    console.log(`❌ Connection error: ${error.message}`);

    // Enhanced error analysis
    if (error.name === 'AbortError') {
      console.log(`🕐 Error type: Timeout`);
    } else if (error.message.includes('fetch')) {
      console.log(`🌐 Error type: Network error`);
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log(`🚫 Error type: Connection refused (server not running)`);
    } else if (error.message.includes('ENOTFOUND')) {
      console.log(`🔍 Error type: Host not found`);
    }

    return { success: false, error: error.message };
  }
}

// Main test function
async function main() {
  console.log('🧪 Authentication Test Script');
  console.log('================================');

  // Load environment variables
  const env = loadEnvLocal();
  console.log(`📁 Loaded environment variables:`, Object.keys(env));

  // Extract configuration
  const url = env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000';
  const username = env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || env.HUMMINGBOT_API_USERNAME || 'admin';
  const password = env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD || env.HUMMINGBOT_API_PASSWORD || 'admin';

  console.log(`\n🔧 Configuration:`);
  console.log(`   URL: ${url}`);
  console.log(`   Username: ${username}`);
  console.log(`   Password: ${'*'.repeat(password.length)} (${password.length} chars)`);

  // Generate auth header
  console.log(`\n🔐 Generating authentication header:`);
  const authHeader = generateAuthHeader(username, password);

  // Test connection with fetch
  console.log(`\n🧪 Testing connection with fetch:`);
  const result = await testConnection(url, authHeader);

  // Test connection with curl -u
  const curlResult = await testWithCurl(url, username, password);

  // Summary
  console.log(`\n📊 Test Summary:`);
  console.log(`\n   Fetch Method:`);
  console.log(`   Success: ${result.success ? '✅ Yes' : '❌ No'}`);
  if (result.responseTime) {
    console.log(`   Response Time: ${result.responseTime}ms`);
  }
  if (result.status) {
    console.log(`   HTTP Status: ${result.status}`);
  }
  if (result.error) {
    console.log(`   Error: ${result.error}`);
  }

  console.log(`\n   Curl Method:`);
  console.log(`   Success: ${curlResult.success ? '✅ Yes' : '❌ No'}`);
  if (curlResult.responseTime) {
    console.log(`   Response Time: ${curlResult.responseTime.toFixed(0)}ms`);
  }
  if (curlResult.status) {
    console.log(`   HTTP Status: ${curlResult.status}`);
  }
  if (curlResult.error) {
    console.log(`   Error: ${curlResult.error}`);
  }

  // Compare results
  console.log(`\n   Comparison:`);
  if (result.success === curlResult.success) {
    console.log(`   Both methods: ${result.success ? '✅ Agree (Success)' : '❌ Agree (Failed)'}`);
  } else {
    console.log(`   ⚠️  Methods disagree! Fetch: ${result.success ? 'Success' : 'Failed'}, Curl: ${curlResult.success ? 'Success' : 'Failed'}`);
  }

  // Suggestions
  console.log(`\n💡 Troubleshooting:`);
  if (!result.success) {
    if (result.status === 401 || result.status === 403) {
      console.log(`   - Check username and password in .env.local`);
      console.log(`   - Verify server is configured with these credentials`);
    } else if (result.status >= 500) {
      console.log(`   - Server error - check if Hummingbot API is running properly`);
    } else if (result.error?.includes('fetch') || result.error?.includes('network')) {
      console.log(`   - Check if server is running at ${url}`);
      console.log(`   - Verify firewall settings and network connectivity`);
    } else if (result.error?.includes('timeout')) {
      console.log(`   - Server is slow to respond or unreachable`);
      console.log(`   - Try increasing timeout or check network latency`);
    }
  } else {
    console.log(`   - Authentication is working correctly!`);
  }

  const overallSuccess = result.success || curlResult.success;
  process.exit(overallSuccess ? 0 : 1);
}

// Run the test
main().catch(error => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});