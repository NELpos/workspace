import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';

export async function GET() {
  try {
    const client = getClickHouseClient();

    const countriesQuery = await client.query({
      query: `
        SELECT
          country,
          COUNT(*) as count,
          COUNT(DISTINCT session_id) as sessions
        FROM analytics.page_views
        WHERE timestamp >= now() - INTERVAL 7 DAY
          AND country IS NOT NULL
        GROUP BY country
        ORDER BY count DESC
        LIMIT 10
      `,
      format: 'JSONEachRow',
    });

    const countries = await countriesQuery.json();

    return NextResponse.json(countries);
  } catch (error) {
    console.error('Error fetching countries:', error);
    return NextResponse.json(
      { error: 'Failed to fetch countries' },
      { status: 500 }
    );
  }
}
