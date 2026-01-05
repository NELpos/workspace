import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { SLAData } from '@/types/ticket';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const client = getClickHouseClient();

    const slaQuery = await client.query({
      query: `
        SELECT
          priority,
          COUNT(*) as total_tickets,
          SUM(CASE WHEN sla_violated = false THEN 1 ELSE 0 END) as met_sla,
          (SUM(CASE WHEN sla_violated = false THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) as sla_compliance_rate,
          AVG(total_time_minutes) as avg_resolution_time,
          AVG(sla_target_minutes) as avg_target_time
        FROM analytics.tickets
        WHERE created_at >= now() - INTERVAL ${days} DAY
          AND status = '완료'
        GROUP BY priority
        ORDER BY
          CASE priority
            WHEN '긴급' THEN 1
            WHEN '높음' THEN 2
            WHEN '보통' THEN 3
            WHEN '낮음' THEN 4
          END
      `,
      format: 'JSONEachRow',
    });

    const data: SLAData[] = await slaQuery.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching SLA data:', error);
    return NextResponse.json({ error: 'Failed to fetch SLA data' }, { status: 500 });
  }
}
