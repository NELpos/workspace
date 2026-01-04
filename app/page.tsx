import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 w-full max-w-5xl space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">
            ClickHouse Analytics Dashboard
          </h1>
          <p className="text-lg mb-2">
            Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui
          </p>
          <p className="text-muted-foreground">
            ClickHouse를 활용한 웹 분석 대시보드 프로젝트
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>ClickHouse 연동</CardTitle>
              <CardDescription>
                데이터베이스 연결 테스트 및 기본 정보 조회
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/clickhouse">
                <Button className="w-full">연결 테스트 페이지로 이동</Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>분석 대시보드</CardTitle>
              <CardDescription>
                웹 분석 데이터 시각화 및 통계
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/dashboard">
                <Button className="w-full" variant="secondary">
                  대시보드로 이동
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
