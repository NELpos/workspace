import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';

export async function GET() {
  try {
    const client = getClickHouseClient();

    const pagesQuery = await client.query({
      query: `
        SELECT
          page_url,
          page_title,
          COUNT(*) as views,
          COUNT(DISTINCT session_id) as unique_visitors,
          AVG(time_on_page) as avg_time
        FROM analytics.page_views
        WHERE timestamp >= now() - INTERVAL 7 DAY
        GROUP BY page_url, page_title
        ORDER BY views DESC
        LIMIT 10
      `,
      format: 'JSONEachRow',
    });

    const pages = await pagesQuery.json();

    return NextResponse.json(pages);
  } catch (error) {
    console.error('Error fetching pages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pages' },
      { status: 500 }
    );
  }
}
