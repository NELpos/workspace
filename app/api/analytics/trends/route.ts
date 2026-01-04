import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7');

    const client = getClickHouseClient();

    const trendsQuery = await client.query({
      query: `
        SELECT
          toDate(timestamp) as date,
          COUNT(*) as page_views,
          COUNT(DISTINCT session_id) as sessions
        FROM analytics.page_views
        WHERE timestamp >= now() - INTERVAL ${days} DAY
        GROUP BY date
        ORDER BY date ASC
      `,
      format: 'JSONEachRow',
    });

    const trends = await trendsQuery.json();

    return NextResponse.json(trends);
  } catch (error) {
    console.error('Error fetching trends:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trends' },
      { status: 500 }
    );
  }
}
