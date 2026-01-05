import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { PerformanceBottleneck } from '@/types/insights';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7');

    const client = getClickHouseClient();

    const performanceQuery = await client.query({
      query: `
        SELECT
          page_url,
          COUNT(*) as page_views,
          AVG(page_load_time) as avg_load_time,
          quantile(0.9)(page_load_time) as p90_load_time,
          quantile(0.95)(page_load_time) as p95_load_time,
          AVG(time_on_page) as avg_time_on_page,

          -- 로딩 시간이 3초 이상인 비율
          (SUM(CASE WHEN page_load_time > 3000 THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) as slow_load_rate
        FROM analytics.page_views
        WHERE timestamp >= now() - INTERVAL ${days} DAY
        GROUP BY page_url
        HAVING COUNT(*) > 100
        ORDER BY p95_load_time DESC
        LIMIT 10
      `,
      format: 'JSONEachRow',
    });

    const data: PerformanceBottleneck[] = await performanceQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching performance bottleneck data:', error);
    return NextResponse.json({ error: 'Failed to fetch performance bottleneck data' }, { status: 500 });
  }
}
