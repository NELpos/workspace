import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { TicketStats } from '@/types/ticket';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const client = getClickHouseClient();

    const statsQuery = await client.query({
      query: `
        SELECT
          COUNT(*) as total_tickets,
          COUNT(DISTINCT assignee_id) as active_agents,
          SUM(CASE WHEN status = '완료' THEN 1 ELSE 0 END) as completed_tickets,
          SUM(CASE WHEN status IN ('진행중', '할당됨') THEN 1 ELSE 0 END) as active_tickets,
          AVG(total_time_minutes) as avg_resolution_time,
          quantile(0.5)(total_time_minutes) as median_resolution_time,
          SUM(sla_violated) as total_sla_violations,
          (SUM(sla_violated) * 100.0 / COUNT(*)) as sla_violation_rate,
          AVG(first_response_time_minutes) as avg_first_response
        FROM analytics.tickets
        WHERE created_at >= now() - INTERVAL ${days} DAY
      `,
      format: 'JSONEachRow',
    });

    const stats = await statsQuery.json();
    const result: TicketStats = stats[0] || {
      total_tickets: 0,
      active_agents: 0,
      completed_tickets: 0,
      active_tickets: 0,
      avg_resolution_time: 0,
      median_resolution_time: 0,
      sla_violation_rate: 0,
      avg_first_response: 0,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching ticket stats:', error);
    return NextResponse.json({ error: 'Failed to fetch ticket stats' }, { status: 500 });
  }
}
