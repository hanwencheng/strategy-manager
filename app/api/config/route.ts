import { NextResponse } from 'next/server'

export async function GET() {
  // Server-side environment variables
  const config = {
    remote: {
      url: process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000',
      username: process.env.HUMMINGBOT_API_USERNAME || 'admin',
      password: process.env.HUMMINGBOT_API_PASSWORD || 'admin'
    },
    singapore: {
      url: process.env.REMOTE_SERVER_2_URL || 'http://15.235.212.36:8000',
      username: process.env.REMOTE_SERVER_2_USERNAME || 'admin',
      password: process.env.REMOTE_SERVER_2_PASSWORD || 'admin'
    },
    local: {
      url: 'http://localhost:8000',
      username: 'admin',
      password: 'admin'
    }
  }

  return NextResponse.json(config)
}