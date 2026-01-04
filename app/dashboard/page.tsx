'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, trendsRes, pagesRes, devicesRes, countriesRes] = await Promise.all([
          fetch('/api/analytics/stats'),
          fetch('/api/analytics/trends?days=7'),
          fetch('/api/analytics/pages'),
          fetch('/api/analytics/devices'),
          fetch('/api/analytics/countries'),
        ]);

        const [statsData, trendsData, pagesData, devicesData, countriesData] = await Promise.all([
          statsRes.json(),
          trendsRes.json(),
          pagesRes.json(),
          devicesRes.json(),
          countriesRes.json(),
        ]);

        setStats(statsData);
        setTrends(trendsData);
        setPages(pagesData);
        setDevices(devicesData);
        setCountries(countriesData);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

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
        <div>
          <h1 className="text-4xl font-bold mb-2">웹 분석 대시보드</h1>
          <p className="text-muted-foreground">
            ClickHouse를 활용한 실시간 웹 분석 데이터
          </p>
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
      </div>
    </main>
  );
}
