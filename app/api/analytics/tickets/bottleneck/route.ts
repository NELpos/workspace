import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { TicketBottleneck } from '@/types/insights';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const client = getClickHouseClient();

    const bottleneckQuery = await client.query({
      query: `
        WITH stage_times AS (
          SELECT
            ticket_type,
            pickup_time_minutes as pickup,
            first_response_time_minutes - pickup_time_minutes as response_delay,
            resolution_time_minutes - first_response_time_minutes as resolution_delay,
            total_time_minutes - resolution_time_minutes as closure_delay,
            total_time_minutes
          FROM analytics.tickets
          WHERE created_at >= now() - INTERVAL ${days} DAY
            AND status = '완료'
            AND pickup_time_minutes IS NOT NULL
            AND first_response_time_minutes IS NOT NULL
            AND resolution_time_minutes IS NOT NULL
            AND total_time_minutes IS NOT NULL
        )
        SELECT
          ticket_type,
          AVG(pickup) as avg_pickup,
          AVG(response_delay) as avg_response_delay,
          AVG(resolution_delay) as avg_resolution_delay,
          AVG(closure_delay) as avg_closure_delay,
          AVG(total_time_minutes) as avg_total_time,
          COUNT(*) as ticket_count,

          -- 병목 단계 식별
          CASE
            WHEN AVG(pickup) > AVG(response_delay) AND AVG(pickup) > AVG(resolution_delay) AND AVG(pickup) > AVG(closure_delay) THEN '픽업 단계'
            WHEN AVG(response_delay) > AVG(resolution_delay) AND AVG(response_delay) > AVG(closure_delay) THEN '응답 단계'
            WHEN AVG(resolution_delay) > AVG(closure_delay) THEN '해결 단계'
            ELSE '마감 단계'
          END as bottleneck_stage
        FROM stage_times
        GROUP BY ticket_type
        ORDER BY avg_total_time DESC
      `,
      format: 'JSONEachRow',
    });

    const data: TicketBottleneck[] = await bottleneckQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching ticket bottleneck data:', error);
    return NextResponse.json({ error: 'Failed to fetch ticket bottleneck data' }, { status: 500 });
  }
}
