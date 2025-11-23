import { NextRequest, NextResponse } from 'next/server'

const API_BASE_URL = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
const API_USERNAME = process.env.HUMMINGBOT_API_USERNAME || 'admin'
const API_PASSWORD = process.env.HUMMINGBOT_API_PASSWORD || 'admin'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const response = await fetch(`${API_BASE_URL}/bot-orchestration/deploy-v2-script`, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${API_USERNAME}:${API_PASSWORD}`),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body)
    })

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json(
        { error: `API responded with status: ${response.status}`, details: errorText },
        { status: response.status }
      )
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Failed to deploy bot:', error)
    return NextResponse.json(
      { error: 'Failed to connect to Hummingbot API' },
      { status: 500 }
    )
  }
}