import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { AgentStats } from '@/types/ticket';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const client = getClickHouseClient();

    const agentsQuery = await client.query({
      query: `
        SELECT
          assignee_name,
          COUNT(*) as total_assigned,
          SUM(CASE WHEN status = '완료' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status IN ('진행중', '할당됨') THEN 1 ELSE 0 END) as in_progress,
          SUM(CASE WHEN status = '대기중' THEN 1 ELSE 0 END) as waiting,
          AVG(total_time_minutes) as avg_resolution_time,
          SUM(sla_violated) as sla_violations,
          (SUM(sla_violated) * 100.0 / COUNT(*)) as violation_rate,
          toString(MAX(resolved_at)) as last_resolved_ticket
        FROM analytics.tickets
        WHERE created_at >= now() - INTERVAL ${days} DAY
          AND assignee_name IS NOT NULL
        GROUP BY assignee_name
        ORDER BY total_assigned DESC
        LIMIT 20
      `,
      format: 'JSONEachRow',
    });

    const data: AgentStats[] = await agentsQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching agent stats:', error);
    return NextResponse.json({ error: 'Failed to fetch agent stats' }, { status: 500 });
  }
}
