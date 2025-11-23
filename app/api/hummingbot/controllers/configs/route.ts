import { NextResponse } from 'next/server'

const API_BASE_URL = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
const API_USERNAME = process.env.HUMMINGBOT_API_USERNAME || 'admin'
const API_PASSWORD = process.env.HUMMINGBOT_API_PASSWORD || 'admin'

export async function GET() {
  try {
    const response = await fetch(`${API_BASE_URL}/controllers/configs/`, {
      headers: {
        'Authorization': 'Basic ' + btoa(`${API_USERNAME}:${API_PASSWORD}`),
        'Content-Type': 'application/json',
      }
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: `API responded with status: ${response.status}` },
        { status: response.status }
      )
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Failed to fetch controller configs:', error)
    return NextResponse.json(
      { error: 'Failed to connect to Hummingbot API' },
      { status: 500 }
    )
  }
}