import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { TicketTrend } from '@/types/ticket';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '90');

    const client = getClickHouseClient();

    const trendsQuery = await client.query({
      query: `
        SELECT
          toString(toStartOfWeek(created_at)) as week,
          ticket_type,
          AVG(pickup_time_minutes) as avg_pickup_time,
          AVG(first_response_time_minutes) as avg_first_response,
          AVG(resolution_time_minutes) as avg_resolution_time,
          AVG(total_time_minutes) as avg_total_time,
          COUNT(*) as ticket_count
        FROM analytics.tickets
        WHERE created_at >= now() - INTERVAL ${days} DAY
          AND status IN ('완료', '취소됨')
        GROUP BY week, ticket_type
        ORDER BY week ASC, ticket_type
      `,
      format: 'JSONEachRow',
    });

    const data: TicketTrend[] = await trendsQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching ticket trends:', error);
    return NextResponse.json({ error: 'Failed to fetch ticket trends' }, { status: 500 });
  }
}
