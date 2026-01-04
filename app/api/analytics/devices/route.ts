import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';

export async function GET() {
  try {
    const client = getClickHouseClient();

    const devicesQuery = await client.query({
      query: `
        SELECT
          device_type,
          COUNT(*) as count,
          COUNT(DISTINCT session_id) as sessions
        FROM analytics.page_views
        WHERE timestamp >= now() - INTERVAL 7 DAY
        GROUP BY device_type
        ORDER BY count DESC
      `,
      format: 'JSONEachRow',
    });

    const devices = await devicesQuery.json();

    return NextResponse.json(devices);
  } catch (error) {
    console.error('Error fetching devices:', error);
    return NextResponse.json(
      { error: 'Failed to fetch devices' },
      { status: 500 }
    );
  }
}
