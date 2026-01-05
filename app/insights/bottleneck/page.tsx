'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  LineChart,
  Line,
} from 'recharts';
import { TicketBottleneck, HourlyPattern, PerformanceBottleneck } from '@/types/insights';

export default function BottleneckInsightsPage() {
  const [ticketBottlenecks, setTicketBottlenecks] = useState<TicketBottleneck[]>([]);
  const [hourlyPatterns, setHourlyPatterns] = useState<HourlyPattern[]>([]);
  const [performanceBottlenecks, setPerformanceBottlenecks] = useState<PerformanceBottleneck[]>([]);
  const [loading, setLoading] = useState(true);

  // Toggle states for showing SQL
  const [showTicketSQL, setShowTicketSQL] = useState(false);
  const [showHourlySQL, setShowHourlySQL] = useState(false);
  const [showPerformanceSQL, setShowPerformanceSQL] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const [bottleneckRes, hourlyRes, performanceRes] = await Promise.all([
          fetch('/api/analytics/tickets/bottleneck?days=30'),
          fetch('/api/analytics/tickets/hourly-pattern?days=30'),
          fetch('/api/analytics/performance/bottleneck?days=7'),
        ]);

        const bottleneckData = await bottleneckRes.json();
        const hourlyData = await hourlyRes.json();
        const performanceData = await performanceRes.json();

        setTicketBottlenecks(Array.isArray(bottleneckData) ? bottleneckData : []);
        setHourlyPatterns(Array.isArray(hourlyData) ? hourlyData : []);
        setPerformanceBottlenecks(Array.isArray(performanceData) ? performanceData : []);
      } catch (error) {
        console.error('Failed to fetch bottleneck data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  function formatMinutesToHours(minutes: number): string {
    if (!minutes || minutes === 0) return '0m';
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  }

  // SQL queries for display
  const ticketBottleneckSQL = `WITH stage_times AS (
  SELECT
    ticket_type,
    pickup_time_minutes as pickup,
    first_response_time_minutes - pickup_time_minutes as response_delay,
    resolution_time_minutes - first_response_time_minutes as resolution_delay,
    total_time_minutes - resolution_time_minutes as closure_delay,
    total_time_minutes
  FROM analytics.tickets
  WHERE created_at >= now() - INTERVAL 30 DAY
    AND status = '완료'
    AND pickup_time_minutes IS NOT NULL
    AND first_response_time_minutes IS NOT NULL
    AND resolution_time_minutes IS NOT NULL
    AND total_time_minutes IS NOT NULL
)
SELECT
  ticket_type,
  AVG(pickup) as avg_pickup,
  AVG(response_delay) as avg_response_delay,
  AVG(resolution_delay) as avg_resolution_delay,
  AVG(closure_delay) as avg_closure_delay,
  AVG(total_time_minutes) as avg_total_time,
  COUNT(*) as ticket_count,

  -- 병목 단계 식별
  CASE
    WHEN AVG(pickup) > AVG(response_delay)
      AND AVG(pickup) > AVG(resolution_delay)
      AND AVG(pickup) > AVG(closure_delay) THEN '픽업 단계'
    WHEN AVG(response_delay) > AVG(resolution_delay)
      AND AVG(response_delay) > AVG(closure_delay) THEN '응답 단계'
    WHEN AVG(resolution_delay) > AVG(closure_delay) THEN '해결 단계'
    ELSE '마감 단계'
  END as bottleneck_stage
FROM stage_times
GROUP BY ticket_type
ORDER BY avg_total_time DESC`;

  const hourlyPatternSQL = `SELECT
  toHour(created_at) as hour,
  COUNT(*) as tickets_created,
  COUNT(DISTINCT assignee_id) as active_agents,
  AVG(pickup_time_minutes) as avg_pickup_time,

  -- 티켓 당 담당자 비율 (낮을수록 과부하)
  ROUND(COUNT(DISTINCT assignee_id) * 1.0 / COUNT(*), 3) as agent_per_ticket_ratio
FROM analytics.tickets
WHERE created_at >= now() - INTERVAL 30 DAY
  AND assignee_id IS NOT NULL
GROUP BY hour
ORDER BY hour`;

  const performanceBottleneckSQL = `SELECT
  page_url,
  COUNT(*) as page_views,
  AVG(page_load_time) as avg_load_time,
  quantile(0.9)(page_load_time) as p90_load_time,
  quantile(0.95)(page_load_time) as p95_load_time,
  AVG(time_on_page) as avg_time_on_page,

  -- 로딩 시간이 3초 이상인 비율
  (SUM(CASE WHEN page_load_time > 3000 THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) as slow_load_rate
FROM analytics.page_views
WHERE timestamp >= now() - INTERVAL 7 DAY
GROUP BY page_url
HAVING COUNT(*) > 100
ORDER BY p95_load_time DESC
LIMIT 10`;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">병목 분석 인사이트</h1>
        <p className="text-muted-foreground">
          티켓 처리 과정과 페이지 성능에서 병목이 발생하는 지점을 파악합니다.
        </p>
      </div>

      {/* 1. 티켓 처리 단계별 병목 분석 */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>티켓 처리 단계별 소요 시간</CardTitle>
              <CardDescription>각 티켓 종류별로 어느 단계에서 가장 많은 시간이 소요되는지 확인</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTicketSQL(!showTicketSQL)}
            >
              {showTicketSQL ? '차트 보기' : 'SQL 보기'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showTicketSQL ? (
            <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs">
              <code>{ticketBottleneckSQL}</code>
            </pre>
          ) : ticketBottlenecks.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={ticketBottlenecks}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="ticket_type" />
                  <YAxis label={{ value: '평균 시간 (분)', angle: -90, position: 'insideLeft' }} />
                  <Tooltip
                    formatter={(value: number) => formatMinutesToHours(value)}
                    labelStyle={{ color: '#000' }}
                  />
                  <Legend />
                  <Bar dataKey="avg_pickup" name="픽업" fill="#3b82f6" stackId="a" />
                  <Bar dataKey="avg_response_delay" name="응답 지연" fill="#10b981" stackId="a" />
                  <Bar dataKey="avg_resolution_delay" name="해결 지연" fill="#f59e0b" stackId="a" />
                  <Bar dataKey="avg_closure_delay" name="마감 지연" fill="#ef4444" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-6 space-y-2">
                <h3 className="font-semibold text-lg">병목 단계 요약</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ticketBottlenecks.map((item) => (
                    <div
                      key={item.ticket_type}
                      className="p-4 border rounded-lg bg-muted/50"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">{item.ticket_type}</p>
                          <p className="text-sm text-muted-foreground">
                            총 {item.ticket_count}개 티켓
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-destructive">
                            {item.bottleneck_stage}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            평균 {formatMinutesToHours(item.avg_total_time)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              데이터가 없습니다. 먼저 티켓 데이터를 생성해주세요.
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. 시간대별 티켓 유입 vs 담당자 수 */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>시간대별 티켓 유입 패턴</CardTitle>
              <CardDescription>
                티켓이 몰리는 시간대와 활성 담당자 수를 비교하여 인력 배치 최적화
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHourlySQL(!showHourlySQL)}
            >
              {showHourlySQL ? '차트 보기' : 'SQL 보기'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showHourlySQL ? (
            <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs">
              <code>{hourlyPatternSQL}</code>
            </pre>
          ) : hourlyPatterns.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={hourlyPatterns}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="hour"
                    label={{ value: '시간 (0-23)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis yAxisId="left" label={{ value: '티켓 수', angle: -90, position: 'insideLeft' }} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    label={{ value: '담당자 수', angle: 90, position: 'insideRight' }}
                  />
                  <Tooltip labelStyle={{ color: '#000' }} />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="tickets_created"
                    name="생성된 티켓"
                    stroke="#3b82f6"
                    strokeWidth={2}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="active_agents"
                    name="활성 담당자"
                    stroke="#10b981"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
              <div className="mt-6">
                <h3 className="font-semibold text-lg mb-3">과부하 시간대</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {hourlyPatterns
                    .filter((h) => h.agent_per_ticket_ratio < 0.05)
                    .map((hour) => (
                      <div
                        key={hour.hour}
                        className="p-3 border border-destructive/50 rounded-lg bg-destructive/10"
                      >
                        <p className="font-semibold">{hour.hour}시</p>
                        <p className="text-xs text-muted-foreground">
                          티켓 {hour.tickets_created}개 / 담당자 {hour.active_agents}명
                        </p>
                        <p className="text-xs text-destructive font-medium mt-1">
                          담당자 비율: {(hour.agent_per_ticket_ratio * 100).toFixed(1)}%
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              데이터가 없습니다. 먼저 티켓 데이터를 생성해주세요.
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. 페이지 로딩 성능 병목 */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>페이지 로딩 성능 병목</CardTitle>
              <CardDescription>
                로딩 시간이 긴 페이지 Top 10 (P95 기준)
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPerformanceSQL(!showPerformanceSQL)}
            >
              {showPerformanceSQL ? '테이블 보기' : 'SQL 보기'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showPerformanceSQL ? (
            <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs">
              <code>{performanceBottleneckSQL}</code>
            </pre>
          ) : performanceBottlenecks.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">페이지 URL</th>
                    <th className="text-right py-3 px-4">조회수</th>
                    <th className="text-right py-3 px-4">평균 로딩</th>
                    <th className="text-right py-3 px-4">P90 로딩</th>
                    <th className="text-right py-3 px-4">P95 로딩</th>
                    <th className="text-right py-3 px-4">느린 비율</th>
                    <th className="text-right py-3 px-4">평균 체류</th>
                  </tr>
                </thead>
                <tbody>
                  {performanceBottlenecks.map((page, idx) => {
                    const isVerySlow = page.p95_load_time > 3000;
                    return (
                      <tr key={idx} className={`border-b ${isVerySlow ? 'bg-destructive/10' : ''}`}>
                        <td className="py-3 px-4 font-mono text-sm">{page.page_url}</td>
                        <td className="text-right py-3 px-4">{page.page_views.toLocaleString()}</td>
                        <td className="text-right py-3 px-4">
                          {(page.avg_load_time / 1000).toFixed(2)}s
                        </td>
                        <td className="text-right py-3 px-4">
                          {(page.p90_load_time / 1000).toFixed(2)}s
                        </td>
                        <td className="text-right py-3 px-4 font-semibold">
                          {(page.p95_load_time / 1000).toFixed(2)}s
                        </td>
                        <td className="text-right py-3 px-4">
                          <span
                            className={`${
                              page.slow_load_rate > 30 ? 'text-destructive font-semibold' : ''
                            }`}
                          >
                            {page.slow_load_rate.toFixed(1)}%
                          </span>
                        </td>
                        <td className="text-right py-3 px-4">
                          {(page.avg_time_on_page / 1000).toFixed(1)}s
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              데이터가 없습니다. 먼저 페이지뷰 데이터를 생성해주세요.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
