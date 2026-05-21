import { NextResponse } from 'next/server';
import { AGENT_DEFS } from '@/lib/constants';

export async function GET() {
  const status = Object.fromEntries(
    AGENT_DEFS.map(agent => {
      const value = process.env[agent.envKey] ?? '';
      // For Kronos, we check if the URL is set. For others, we check if the key is non-trivial.
      const isSet = agent.id === 'kronos' ? value.length > 0 : value.length > 10;
      return [
        agent.id,
        {
          isSet,
          preview: isSet ? (agent.id === 'kronos' ? value : `${value.slice(0, 8)}${'•'.repeat(12)}`) : null,
        },
      ];
    })
  );

  return NextResponse.json({ status });
}
