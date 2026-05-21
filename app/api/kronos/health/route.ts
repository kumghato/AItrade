import { NextResponse } from 'next/server';

export async function GET() {
  const KRONOS_URL = process.env.KRONOS_SERVICE_URL ?? 'http://localhost:5050';
  
  try {
    const res = await fetch(`${KRONOS_URL}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    
    if (!res.ok) {
      return NextResponse.json({ online: false, status: res.status });
    }
    
    const data = await res.json();
    return NextResponse.json({ online: true, ...data });
  } catch (err: any) {
    return NextResponse.json({ online: false, error: err.message });
  }
}
