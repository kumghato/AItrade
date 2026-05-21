import { NextRequest, NextResponse } from 'next/server';
import { getAgentAnalysis } from '@/lib/agents';
import type { AgentType } from '@/lib/constants';
import type { AnalysisContext } from '@/lib/agents';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { agentId, analysisContext } = body;

    if (!agentId || !analysisContext) {
      return NextResponse.json(
        { error: 'agentId and analysisContext are required' },
        { status: 400 }
      );
    }

    const signal = await getAgentAnalysis(
      agentId as AgentType,
      analysisContext as AnalysisContext
    );

    return NextResponse.json({ signal });
  } catch (err: any) {
    console.error('[agent-signal]', err?.message);
    return NextResponse.json({ error: err?.message ?? 'Unknown error' }, { status: 500 });
  }
}
