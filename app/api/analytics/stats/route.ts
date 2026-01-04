import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';

export async function GET() {
  try {
    const client = getClickHouseClient();

    // 전체 통계
    const statsQuery = await client.query({
      query: `
        SELECT
          (SELECT COUNT(*) FROM analytics.page_views) as total_page_views,
          (SELECT COUNT(DISTINCT session_id) FROM analytics.page_views) as total_sessions,
          (SELECT COUNT(*) FROM analytics.events) as total_events,
          (SELECT AVG(time_on_page) FROM analytics.page_views) as avg_time_on_page
      `,
      format: 'JSONEachRow',
    });

    const stats = await statsQuery.json();

    return NextResponse.json(stats[0]);
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
