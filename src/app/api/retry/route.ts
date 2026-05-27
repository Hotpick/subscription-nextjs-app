import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const { id } = await request.json()

  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: 'Missing transaction id' }, { status: 400 })
  }

  // Simulate 1–4 second random delay per spec
  const delay = Math.floor(Math.random() * 3001) + 1000
  await new Promise((resolve) => setTimeout(resolve, delay))

  // 80% success, 20% failure per spec
  const success = Math.random() < 0.8

  return NextResponse.json({ success, id })
}
