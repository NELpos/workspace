'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { EventTop, EventFunnel } from '@/types/insights';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function EventInsightsPage() {
  const [topEvents, setTopEvents] = useState<EventTop[]>([]);
  const [funnelData, setFunnelData] = useState<EventFunnel | null>(null);
  const [loading, setLoading] = useState(true);

  // Toggle states for showing SQL
  const [showFunnelSQL, setShowFunnelSQL] = useState(false);
  const [showTopEventsSQL, setShowTopEventsSQL] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const [topRes, funnelRes] = await Promise.all([
          fetch('/api/analytics/events/top?days=7'),
          fetch('/api/analytics/events/funnel?days=7'),
        ]);

        const topData = await topRes.json();
        const funnelDataRes = await funnelRes.json();

        setTopEvents(Array.isArray(topData) ? topData : []);
        setFunnelData(funnelDataRes);
      } catch (error) {
        console.error('Failed to fetch event data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // SQL queries for display
  const eventFunnelSQL = `WITH funnel_events AS (
  SELECT
    session_id,
    MAX(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END) as viewed,
    MAX(CASE WHEN event_name = 'add_to_cart' THEN 1 ELSE 0 END) as added_to_cart,
    MAX(CASE WHEN event_name = 'checkout_start' THEN 1 ELSE 0 END) as started_checkout,
    MAX(CASE WHEN event_name = 'payment_complete' THEN 1 ELSE 0 END) as completed_payment
  FROM analytics.events
  WHERE timestamp >= now() - INTERVAL 7 DAY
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
WHERE viewed = 1`;

  const topEventsSQL = `SELECT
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
WHERE timestamp >= now() - INTERVAL 7 DAY
GROUP BY event_name, event_type, event_category
ORDER BY event_count DESC
LIMIT 20`;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg">로딩 중...</p>
      </div>
    );
  }

  // 퍼널 차트 데이터 변환
  const funnelChartData = funnelData
    ? [
        {
          name: '1. 페이지 조회',
          value: funnelData.step1_view,
          rate: 100,
        },
        {
          name: '2. 장바구니 추가',
          value: funnelData.step2_cart,
          rate: funnelData.view_to_cart_rate,
        },
        {
          name: '3. 결제 시작',
          value: funnelData.step3_checkout,
          rate: funnelData.cart_to_checkout_rate,
        },
        {
          name: '4. 결제 완료',
          value: funnelData.step4_payment,
          rate: funnelData.checkout_to_payment_rate,
        },
      ]
    : [];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">이벤트 분석 인사이트</h1>
        <p className="text-muted-foreground">
          사용자가 가장 많이 하는 행동과 전환 퍼널을 분석합니다.
        </p>
      </div>

      {/* 1. 이벤트 퍼널 분석 */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>이벤트 퍼널 분석</CardTitle>
              <CardDescription>
                페이지 조회부터 결제 완료까지의 전환율 (최근 7일)
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFunnelSQL(!showFunnelSQL)}
            >
              {showFunnelSQL ? '차트 보기' : 'SQL 보기'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showFunnelSQL ? (
            <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs">
              <code>{eventFunnelSQL}</code>
            </pre>
          ) : funnelData && funnelData.step1_view > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={funnelChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={150} />
                  <Tooltip
                    formatter={(value: number, name: string) => {
                      if (name === 'value') return [value.toLocaleString(), '세션 수'];
                      return [value, name];
                    }}
                  />
                  <Legend />
                  <Bar dataKey="value" fill="#3b82f6" name="세션 수">
                    {funnelChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.rate < 30
                            ? '#ef4444'
                            : entry.rate < 60
                            ? '#f59e0b'
                            : '#10b981'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg">
                  <p className="text-sm text-muted-foreground">조회 → 장바구니</p>
                  <p className="text-2xl font-bold">{funnelData.view_to_cart_rate}%</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {funnelData.step2_cart.toLocaleString()} / {funnelData.step1_view.toLocaleString()}
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <p className="text-sm text-muted-foreground">장바구니 → 결제</p>
                  <p className="text-2xl font-bold">{funnelData.cart_to_checkout_rate}%</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {funnelData.step3_checkout.toLocaleString()} / {funnelData.step2_cart.toLocaleString()}
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <p className="text-sm text-muted-foreground">결제 → 완료</p>
                  <p className="text-2xl font-bold">{funnelData.checkout_to_payment_rate}%</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {funnelData.step4_payment.toLocaleString()} / {funnelData.step3_checkout.toLocaleString()}
                  </p>
                </div>
              </div>
              {funnelData.cart_to_checkout_rate < 40 && (
                <div className="mt-4 p-4 bg-destructive/10 border border-destructive/50 rounded-lg">
                  <p className="font-semibold text-destructive">⚠️ 장바구니에서 결제로의 전환율이 낮습니다</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    장바구니 페이지에서 {100 - funnelData.cart_to_checkout_rate}%의 사용자가 이탈하고 있습니다.
                    결제 프로세스 간소화나 신뢰성 개선이 필요할 수 있습니다.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              데이터가 없습니다. 먼저 이벤트 데이터를 생성해주세요.
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. 가장 많이 발생하는 이벤트 Top 20 */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>가장 많이 발생하는 이벤트 Top 20</CardTitle>
              <CardDescription>최근 7일간 사용자가 가장 많이 수행한 행동</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTopEventsSQL(!showTopEventsSQL)}
            >
              {showTopEventsSQL ? '차트 보기' : 'SQL 보기'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showTopEventsSQL ? (
            <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs">
              <code>{topEventsSQL}</code>
            </pre>
          ) : topEvents.length > 0 ? (
            <>
              <div className="mb-6">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={topEvents.slice(0, 6)}
                      dataKey="event_count"
                      nameKey="event_name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={(entry) => `${entry.event_name}: ${entry.event_count}`}
                    >
                      {topEvents.slice(0, 6).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4">순위</th>
                      <th className="text-left py-3 px-4">이벤트명</th>
                      <th className="text-left py-3 px-4">타입</th>
                      <th className="text-left py-3 px-4">카테고리</th>
                      <th className="text-right py-3 px-4">발생 횟수</th>
                      <th className="text-right py-3 px-4">고유 세션</th>
                      <th className="text-right py-3 px-4">고유 사용자</th>
                      <th className="text-right py-3 px-4">세션당 평균</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topEvents.map((event, idx) => (
                      <tr key={idx} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-4 font-semibold">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <span className="font-medium">{event.event_name}</span>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline">{event.event_type}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="secondary">{event.event_category}</Badge>
                        </td>
                        <td className="text-right py-3 px-4 font-semibold">
                          {event.event_count.toLocaleString()}
                        </td>
                        <td className="text-right py-3 px-4">
                          {event.unique_sessions.toLocaleString()}
                        </td>
                        <td className="text-right py-3 px-4">
                          {event.unique_users.toLocaleString()}
                        </td>
                        <td className="text-right py-3 px-4">
                          {event.events_per_session.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              데이터가 없습니다. 먼저 이벤트 데이터를 생성해주세요.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
