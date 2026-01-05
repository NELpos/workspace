'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import type { TicketStats, TicketByType, TicketTrend, SLAData, AgentStats } from '@/types/ticket';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

interface Stats {
  total_page_views: number;
  total_sessions: number;
  total_events: number;
  avg_time_on_page: number;
}

interface Trend {
  date: string;
  page_views: number;
  sessions: number;
}

interface Page {
  page_url: string;
  page_title: string;
  views: number;
  unique_visitors: number;
  avg_time: number;
}

interface Device {
  device_type: string;
  count: number;
  sessions: number;
}

interface Country {
  country: string;
  count: number;
  sessions: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [trends, setTrends] = useState<Trend[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [ticketStats, setTicketStats] = useState<TicketStats | null>(null);
  const [ticketsByType, setTicketsByType] = useState<TicketByType[]>([]);
  const [ticketTrends, setTicketTrends] = useState<TicketTrend[]>([]);
  const [slaData, setSlaData] = useState<SLAData[]>([]);
  const [agentStats, setAgentStats] = useState<AgentStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [
          statsRes,
          trendsRes,
          pagesRes,
          devicesRes,
          countriesRes,
          ticketStatsRes,
          ticketsByTypeRes,
          ticketTrendsRes,
          slaRes,
          agentsRes,
        ] = await Promise.all([
          fetch('/api/analytics/stats'),
          fetch('/api/analytics/trends?days=7'),
          fetch('/api/analytics/pages'),
          fetch('/api/analytics/devices'),
          fetch('/api/analytics/countries'),
          fetch('/api/analytics/tickets/stats?days=30'),
          fetch('/api/analytics/tickets/by-type?days=30'),
          fetch('/api/analytics/tickets/trends?days=90'),
          fetch('/api/analytics/tickets/sla?days=30'),
          fetch('/api/analytics/tickets/agents?days=30'),
        ]);

        const [
          statsData,
          trendsData,
          pagesData,
          devicesData,
          countriesData,
          ticketStatsData,
          ticketsByTypeData,
          ticketTrendsData,
          slaResData,
          agentsResData,
        ] = await Promise.all([
          statsRes.json(),
          trendsRes.json(),
          pagesRes.json(),
          devicesRes.json(),
          countriesRes.json(),
          ticketStatsRes.json(),
          ticketsByTypeRes.json(),
          ticketTrendsRes.json(),
          slaRes.json(),
          agentsRes.json(),
        ]);

        setStats(statsData);
        setTrends(trendsData);
        setPages(pagesData);
        setDevices(devicesData);
        setCountries(countriesData);
        setTicketStats(ticketStatsData);
        setTicketsByType(ticketsByTypeData);
        setTicketTrends(ticketTrendsData);
        setSlaData(slaResData);
        setAgentStats(agentsResData);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  function formatMinutesToHours(minutes?: number): string {
    if (!minutes) return '0h';
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">데이터 로딩 중...</div>
      </div>
    );
  }

  return (
    <main className="container mx-auto p-8">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">웹 분석 대시보드</h1>
            <p className="text-muted-foreground">
              ClickHouse를 활용한 실시간 웹 분석 데이터
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/insights/bottleneck">
              <Button variant="outline">병목 분석</Button>
            </Link>
            <Link href="/insights/events">
              <Button variant="outline">이벤트 분석</Button>
            </Link>
          </div>
        </div>

        {/* 전체 통계 */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">총 페이지뷰</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.total_page_views.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">총 세션</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.total_sessions.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">총 이벤트</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.total_events.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">평균 체류 시간</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Math.round(stats?.avg_time_on_page || 0)}초</div>
            </CardContent>
          </Card>
        </div>

        {/* 트렌드 차트 */}
        <Card>
          <CardHeader>
            <CardTitle>최근 7일 트렌드</CardTitle>
            <CardDescription>페이지뷰와 세션 추이</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="page_views" stroke="#8884d8" name="페이지뷰" />
                <Line type="monotone" dataKey="sessions" stroke="#82ca9d" name="세션" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          {/* 디바이스별 분포 */}
          <Card>
            <CardHeader>
              <CardTitle>디바이스 분포</CardTitle>
              <CardDescription>디바이스 유형별 방문자</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={devices}
                    dataKey="count"
                    nameKey="device_type"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {devices.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 국가별 분포 */}
          <Card>
            <CardHeader>
              <CardTitle>국가별 방문자</CardTitle>
              <CardDescription>상위 10개 국가</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {countries.map((country, index) => (
                  <div key={country.country} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{index + 1}</Badge>
                      <span className="font-medium">{country.country}</span>
                    </div>
                    <span className="text-muted-foreground">{country.count.toLocaleString()}회</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 인기 페이지 */}
        <Card>
          <CardHeader>
            <CardTitle>인기 페이지</CardTitle>
            <CardDescription>최근 7일간 가장 많이 방문한 페이지</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>페이지</TableHead>
                  <TableHead>제목</TableHead>
                  <TableHead className="text-right">조회수</TableHead>
                  <TableHead className="text-right">순방문자</TableHead>
                  <TableHead className="text-right">평균 체류 시간</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pages.map((page) => (
                  <TableRow key={page.page_url}>
                    <TableCell className="font-mono text-sm">{page.page_url}</TableCell>
                    <TableCell>{page.page_title}</TableCell>
                    <TableCell className="text-right">{page.views.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{page.unique_visitors.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{Math.round(page.avg_time)}초</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 티켓 관리 시스템 분석 섹션 */}
        <div className="space-y-8 border-t pt-8 mt-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">티켓 처리 분석</h2>
            <p className="text-muted-foreground">ClickHouse를 활용한 고성능 티켓 관리 시스템</p>
          </div>

          {/* 티켓 전체 통계 */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">총 티켓</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{ticketStats?.total_tickets ? ticketStats.total_tickets.toLocaleString() : '0'}</div>
                <p className="text-xs text-muted-foreground">
                  활성: {ticketStats?.active_tickets || 0} / 완료: {ticketStats?.completed_tickets || 0}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">평균 해결 시간</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatMinutesToHours(ticketStats?.avg_resolution_time)}</div>
                <p className="text-xs text-muted-foreground">
                  중앙값: {formatMinutesToHours(ticketStats?.median_resolution_time)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">SLA 준수율</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {ticketStats ? (100 - (ticketStats.sla_violation_rate || 0)).toFixed(1) : '0'}%
                </div>
                <p className="text-xs text-muted-foreground">
                  위반: {(ticketStats?.sla_violation_rate || 0).toFixed(1)}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">평균 첫 응답 시간</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatMinutesToHours(ticketStats?.avg_first_response)}</div>
                <p className="text-xs text-muted-foreground">활성 담당자: {ticketStats?.active_agents || 0}</p>
              </CardContent>
            </Card>
          </div>

          {/* 티켓 종류별 파이 차트 */}
          <Card>
            <CardHeader>
              <CardTitle>티켓 종류별 분포</CardTitle>
              <CardDescription>최근 30일 완료된 티켓 기준</CardDescription>
            </CardHeader>
            <CardContent>
              {ticketsByType.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={ticketsByType}
                      dataKey="count"
                      nameKey="ticket_type"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={(entry) => `${entry.ticket_type}: ${entry.count}`}
                    >
                      {ticketsByType.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  데이터가 없습니다. 먼저 티켓 데이터를 생성해주세요.
                </div>
              )}
            </CardContent>
          </Card>

          {/* 주간 트렌드 라인 차트 */}
          <Card>
            <CardHeader>
              <CardTitle>주간 평균 처리 시간 트렌드</CardTitle>
              <CardDescription>최근 12주 데이터</CardDescription>
            </CardHeader>
            <CardContent>
              {ticketTrends.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={ticketTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis label={{ value: '시간 (h)', angle: -90, position: 'insideLeft' }} />
                    <Tooltip
                      formatter={(value: any) => {
                        if (typeof value === 'number') {
                          return formatMinutesToHours(value);
                        }
                        return value;
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="avg_pickup_time" stroke="#8884d8" name="픽업 시간" />
                    <Line type="monotone" dataKey="avg_first_response" stroke="#82ca9d" name="첫 응답" />
                    <Line type="monotone" dataKey="avg_total_time" stroke="#ffc658" name="전체 해결 시간" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  데이터가 없습니다. 먼저 티켓 데이터를 생성해주세요.
                </div>
              )}
            </CardContent>
          </Card>

          {/* SLA 준수율 바 차트 */}
          <Card>
            <CardHeader>
              <CardTitle>우선순위별 SLA 준수율</CardTitle>
              <CardDescription>최근 30일 기준</CardDescription>
            </CardHeader>
            <CardContent>
              {slaData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={slaData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="priority" />
                    <YAxis label={{ value: '준수율 (%)', angle: -90, position: 'insideLeft' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="sla_compliance_rate" fill="#82ca9d" name="SLA 준수율" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  데이터가 없습니다. 먼저 티켓 데이터를 생성해주세요.
                </div>
              )}
            </CardContent>
          </Card>

          {/* 담당자별 처리 현황 테이블 */}
          <Card>
            <CardHeader>
              <CardTitle>담당자별 처리 현황</CardTitle>
              <CardDescription>최근 30일 활동 기준</CardDescription>
            </CardHeader>
            <CardContent>
              {agentStats.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>담당자</TableHead>
                      <TableHead className="text-right">할당됨</TableHead>
                      <TableHead className="text-right">완료</TableHead>
                      <TableHead className="text-right">진행중</TableHead>
                      <TableHead className="text-right">대기중</TableHead>
                      <TableHead className="text-right">평균 처리 시간</TableHead>
                      <TableHead className="text-right">SLA 위반율</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {agentStats.map((agent) => (
                      <TableRow key={agent.assignee_name}>
                        <TableCell className="font-medium">{agent.assignee_name}</TableCell>
                        <TableCell className="text-right">{agent.total_assigned}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="bg-green-50">
                            {agent.completed}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="bg-blue-50">
                            {agent.in_progress}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="bg-yellow-50">
                            {agent.waiting}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{formatMinutesToHours(agent.avg_resolution_time)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={agent.violation_rate > 10 ? 'destructive' : 'secondary'}>
                            {agent.violation_rate.toFixed(1)}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                  데이터가 없습니다. 먼저 티켓 데이터를 생성해주세요.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
