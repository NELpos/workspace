import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { HourlyPattern } from '@/types/insights';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const client = getClickHouseClient();

    const hourlyQuery = await client.query({
      query: `
        SELECT
          toHour(created_at) as hour,
          COUNT(*) as tickets_created,
          COUNT(DISTINCT assignee_id) as active_agents,
          AVG(pickup_time_minutes) as avg_pickup_time,

          -- 티켓 당 담당자 비율 (낮을수록 과부하)
          ROUND(COUNT(DISTINCT assignee_id) * 1.0 / COUNT(*), 3) as agent_per_ticket_ratio
        FROM analytics.tickets
        WHERE created_at >= now() - INTERVAL ${days} DAY
          AND assignee_id IS NOT NULL
        GROUP BY hour
        ORDER BY hour
      `,
      format: 'JSONEachRow',
    });

    const data: HourlyPattern[] = await hourlyQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching hourly pattern data:', error);
    return NextResponse.json({ error: 'Failed to fetch hourly pattern data' }, { status: 500 });
  }
}
