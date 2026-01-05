import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { EventTop } from '@/types/insights';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7');

    const client = getClickHouseClient();

    const eventsQuery = await client.query({
      query: `
        SELECT
          event_name,
          event_type,
          event_category,
          COUNT(*) as event_count,
          COUNT(DISTINCT session_id) as unique_sessions,
          COUNT(DISTINCT user_id) as unique_users,

          -- 평균 발생 빈도 (세션당)
          ROUND(COUNT(*) * 1.0 / COUNT(DISTINCT session_id), 2) as events_per_session,

          -- 가장 많이 발생한 페이지 (상위 3개)
          topK(3)(page_url) as top_pages
        FROM analytics.events
        WHERE timestamp >= now() - INTERVAL ${days} DAY
        GROUP BY event_name, event_type, event_category
        ORDER BY event_count DESC
        LIMIT 20
      `,
      format: 'JSONEachRow',
    });

    const data: EventTop[] = await eventsQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching top events:', error);
    return NextResponse.json({ error: 'Failed to fetch top events' }, { status: 500 });
  }
}
