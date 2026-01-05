import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { TicketByType } from '@/types/ticket';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const client = getClickHouseClient();

    const byTypeQuery = await client.query({
      query: `
        SELECT
          ticket_type,
          COUNT(*) as count,
          AVG(total_time_minutes) as avg_resolution_time,
          quantile(0.5)(total_time_minutes) as median_resolution_time,
          quantile(0.9)(total_time_minutes) as p90_resolution_time,
          SUM(sla_violated) as sla_violations,
          (SUM(sla_violated) * 100.0 / COUNT(*)) as violation_rate
        FROM analytics.tickets
        WHERE created_at >= now() - INTERVAL ${days} DAY
          AND status = '완료'
        GROUP BY ticket_type
        ORDER BY count DESC
      `,
      format: 'JSONEachRow',
    });

    const data: TicketByType[] = await byTypeQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching tickets by type:', error);
    return NextResponse.json({ error: 'Failed to fetch tickets by type' }, { status: 500 });
  }
}
