import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';
import { EventFunnel } from '@/types/insights';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7');

    const client = getClickHouseClient();

    const funnelQuery = await client.query({
      query: `
        WITH funnel_events AS (
          SELECT
            session_id,
            MAX(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END) as viewed,
            MAX(CASE WHEN event_name = 'add_to_cart' THEN 1 ELSE 0 END) as added_to_cart,
            MAX(CASE WHEN event_name = 'checkout_start' THEN 1 ELSE 0 END) as started_checkout,
            MAX(CASE WHEN event_name = 'payment_complete' THEN 1 ELSE 0 END) as completed_payment
          FROM analytics.events
          WHERE timestamp >= now() - INTERVAL ${days} DAY
          GROUP BY session_id
        )
        SELECT
          SUM(viewed) as step1_view,
          SUM(added_to_cart) as step2_cart,
          SUM(started_checkout) as step3_checkout,
          SUM(completed_payment) as step4_payment,

          -- 각 단계별 전환율
          ROUND(SUM(added_to_cart) * 100.0 / NULLIF(SUM(viewed), 0), 2) as view_to_cart_rate,
          ROUND(SUM(started_checkout) * 100.0 / NULLIF(SUM(added_to_cart), 0), 2) as cart_to_checkout_rate,
          ROUND(SUM(completed_payment) * 100.0 / NULLIF(SUM(started_checkout), 0), 2) as checkout_to_payment_rate
        FROM funnel_events
        WHERE viewed = 1
      `,
      format: 'JSONEachRow',
    });

    const data = await funnelQuery.json();
    return NextResponse.json(data[0] || {
      step1_view: 0,
      step2_cart: 0,
      step3_checkout: 0,
      step4_payment: 0,
      view_to_cart_rate: 0,
      cart_to_checkout_rate: 0,
      checkout_to_payment_rate: 0,
    });
  } catch (error) {
    console.error('Error fetching event funnel:', error);
    return NextResponse.json({ error: 'Failed to fetch event funnel' }, { status: 500 });
  }
}
