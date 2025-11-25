# Hummingbot Strategy Manager

A Next.js web application for managing Hummingbot trading strategies with dynamic API configuration and real-time monitoring.

## Overview

This application provides a complete interface to interact with the Hummingbot API, featuring:

- **Strategy Configuration**: Create and manage trading strategy parameters
- **Strategy Deployment**: Deploy strategies to trading accounts
- **Instance Monitoring**: Real-time monitoring of running trading bots
- **Portfolio Management**: Track balances and positions across exchanges

## Prerequisites

1. **Hummingbot API Running**: The backend API must be running at `http://localhost:8000`
2. **Node.js**: Version 18+ required
3. **Exchange Credentials**: Added to Hummingbot API for trading

## Quick Start

### 1. Start Hummingbot API

First, ensure the Hummingbot API is running:

```bash
cd /path/to/hummingbot-api
./setup.sh  # If first time
./run.sh    # Start the API
```

Verify it's running by visiting: http://localhost:8000/docs

### 2. Install Strategy Manager

```bash
cd strategy-manager
npm install
```

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at: http://localhost:3000

## Working with Hummingbot API

### Authentication

The application uses Basic Authentication with default credentials:
- **Username**: `admin`
- **Password**: `admin`

These credentials are configured in your Hummingbot API `.env` file.

### API Setup Workflow

#### 1. Add Exchange Credentials

Before using the strategy manager, add exchange credentials via the API:

```bash
# Example: Add Binance credentials
curl -u admin:admin -X POST "http://localhost:8000/accounts/add-credential/master_account/binance" \
-H "Content-Type: application/json" \
-d '{
  "binance_api_key": "your_api_key",
  "binance_api_secret": "your_api_secret"
}'
```

Or use the Swagger UI at http://localhost:8000/docs

#### 2. Verify Account Setup

Check that accounts are properly configured:

```bash
curl -u admin:admin "http://localhost:8000/accounts/"
```

#### 3. Test Portfolio Data

Verify you can retrieve portfolio data:

```bash
curl -u admin:admin -X POST "http://localhost:8000/portfolio/state" \
-H "Content-Type: application/json" \
-d '{}'
```

## Application Workflow

### 1. Strategy Page (`/strategy`)

**Purpose**: Configure base trading parameters

**Steps**:
1. Set ticker symbol (e.g., `BTC-USDT`)
2. Choose direction (Long/Short)
3. Configure entry price and levels
4. Select strategy types to generate
5. Click "Generate Configs" to create controller files

**Output**: Creates controller YAML files in Hummingbot API

### 2. Deployment Page (`/deployment`)

**Purpose**: Deploy strategies to trading accounts

**Steps**:
1. Enter instance name
2. Select account (must have credentials)
3. Choose controller configs from previous step
4. Review capital requirements
5. Click "Deploy Instance" to start trading

**Output**: Creates running bot instance

### 3. Instance Page (`/instances`)

**Purpose**: Monitor running trading bots

**Features**:
- Real-time status updates
- P&L tracking
- Volume statistics
- Start/stop controls
- Connection status

### 4. Portfolio Page (`/portfolio`)

**Purpose**: Monitor account balances and positions

**Features**:
- Total portfolio value
- Account-by-account breakdown
- Token balances (total, available, locked)
- Open positions with P&L
- Credential status warnings

## Configuration

### API Connection

The app connects to Hummingbot API via API routes in `/app/api/hummingbot/`.

#### Local Development (Default)
The application is configured to connect to `http://localhost:8000` by default.

#### Remote API Configuration

If your Hummingbot API is hosted remotely (e.g., `http://your-server:8000`), you can easily switch by updating the configuration:

**Method 1: Environment Variables (Recommended)**

1. Create a `.env.local` file in the project root:
```bash
# .env.local
NEXT_PUBLIC_HUMMINGBOT_API_URL=http://your-server:8000
HUMMINGBOT_API_USERNAME=admin
HUMMINGBOT_API_PASSWORD=admin
```

2. Restart the development server:
```bash
npm run dev
```

**Method 2: Configuration File**

Edit `/lib/config.ts` directly:
```typescript
export const API_CONFIG = {
  baseUrl: 'http://your-server:8000',  // Change this line
  username: 'admin',
  password: 'admin',
  // ... rest remains the same
}
```

**Quick Environment Switching:**

The application uses a centralized configuration system. All API calls go through `/lib/config.ts`, making it easy to switch environments by changing just one setting.

### CORS Configuration

When connecting to a remote API, you may encounter CORS (Cross-Origin Resource Sharing) errors. Here's how to resolve them:

#### Backend CORS Configuration (Hummingbot API)

Add CORS middleware to your Hummingbot API. Update the main FastAPI application:

```python
# In main.py or app configuration
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",        # Local development
        "https://yourdomain.com",       # Production frontend
        "*"                             # Allow all (development only)
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)
```

#### Frontend Configuration

Update your Next.js configuration to handle CORS properly:

1. **Create/Update `next.config.js`**:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/hummingbot/:path*',
        destination: `${process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'}/:path*`,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS,PATCH,DELETE,POST,PUT' },
          { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization' },
        ],
      },
    ]
  },
}

module.exports = nextConfig
```

### Configuration Architecture

The application uses a centralized configuration system:

- **Configuration File**: `/lib/config.ts` - Single source of truth for API settings
- **Environment Variables**: Override defaults via `.env.local` file
- **Helper Functions**: Automatic URL building and authentication headers

**Benefits:**
- **Single Point of Change**: Update one file to switch environments
- **Type Safety**: TypeScript ensures correct API usage
- **Environment Support**: Seamless switching between local/remote/production
- **Credential Management**: Centralized authentication handling

### Network Security Considerations

When connecting to a remote API:

1. **HTTPS**: Use HTTPS in production (`https://your-domain.com:8000`)
2. **Firewall**: Ensure the remote server allows connections on port 8000
3. **Authentication**: Use strong credentials (change from default admin:admin)
4. **VPN**: Consider using a VPN for additional security
5. **IP Allowlist**: Restrict API access to known IP addresses

### Testing Remote Connection

Test your remote API connection:

```bash
# Test API accessibility
curl -u admin:admin http://your-server:8000/accounts/

# Test from browser console (check CORS)
fetch('http://your-server:8000/accounts/', {
  headers: { 'Authorization': 'Basic ' + btoa('admin:admin') }
})
```

### Supported Exchanges

The application works with any exchange supported by Hummingbot:
- Binance
- Coinbase
- Kraken
- Hyperliquid Perpetual
- And many more...

## Strategy Types

The application supports 4 built-in strategy types:

1. **Dynamic Quick Stop**: Responsive profit taking with quick stop loss
2. **Long-term Quick Stop**: Patient profit taking with quick stop loss
3. **Dynamic Conservative Stop**: Dynamic profit taking with progressive stop loss
4. **Long-term Conservative Stop**: Patient profit taking with progressive stop loss

Each strategy uses level-based trading with configurable parameters.

## Troubleshooting

### Common Issues

**1. "Failed to load" errors**
- Ensure Hummingbot API is running at http://localhost:8000
- Check API credentials (admin:admin)
- Verify CORS settings

**2. "No accounts found"**
- Add exchange credentials via Hummingbot API
- Use `/accounts/add-credential` endpoint
- Check account status in API

**3. "No controller configs available"**
- Generate configs first in Strategy page
- Verify configs were created via API: `GET /controllers/configs/`

**4. Deploy fails**
- Ensure account has valid credentials
- Check account has sufficient balance
- Verify controller configs exist

### API Endpoints Used

The application primarily uses these Hummingbot API endpoints:

- `GET /accounts/` - List accounts
- `POST /accounts/add-credential/` - Add exchange credentials
- `GET /controllers/configs/` - List controller configurations
- `POST /controllers/configs/{name}` - Create controller config
- `POST /bot-orchestration/deploy-v2-script` - Deploy bot instance
- `GET /bot-orchestration/status` - Get bot status
- `POST /portfolio/state` - Get portfolio balances
- `POST /trading/positions` - Get open positions

### Development

**Start in development mode**:
```bash
npm run dev
```

**Build for production**:
```bash
npm run build
npm start
```

**Type checking**:
```bash
npm run type-check
```

## Architecture

- **Frontend**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS with dark theme
- **API Communication**: REST API calls to Hummingbot API
- **State Management**: React useState hooks
- **Authentication**: HTTP Basic Auth

## Security Notes

- Default credentials are `admin:admin` - change these in production
- API keys are stored encrypted in Hummingbot API
- Use HTTPS in production environments
- Consider implementing additional authentication layers

## Support

- **API Documentation**: http://localhost:8000/docs
- **Hummingbot Docs**: https://docs.hummingbot.org
- **API Issues**: Check Hummingbot API logs and status

---

For more advanced usage and API reference, see the Hummingbot API documentation at http://localhost:8000/docs when the API is running.