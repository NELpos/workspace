'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ClickHousePage() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testConnection = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/clickhouse/test');
      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({
        success: false,
        message: '요청 실패',
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container mx-auto p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">ClickHouse 연동 테스트</h1>
          <p className="text-muted-foreground">
            Next.js 15와 ClickHouse 데이터베이스 연결 확인
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>연결 테스트</CardTitle>
            <CardDescription>
              ClickHouse 서버에 연결하고 기본 정보를 조회합니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={testConnection} disabled={loading}>
              {loading ? '테스트 중...' : '연결 테스트 시작'}
            </Button>

            {result && (
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">상태:</span>
                  {result.success ? (
                    <Badge variant="default" className="bg-green-500">
                      성공
                    </Badge>
                  ) : (
                    <Badge variant="destructive">실패</Badge>
                  )}
                </div>

                <div>
                  <p className="font-semibold mb-2">메시지:</p>
                  <p className="text-sm text-muted-foreground">{result.message}</p>
                </div>

                {result.success && result.databases && (
                  <div>
                    <p className="font-semibold mb-2">사용 가능한 데이터베이스:</p>
                    <div className="bg-muted p-4 rounded-lg">
                      <code className="text-sm">
                        {JSON.stringify(result.databases, null, 2)}
                      </code>
                    </div>
                  </div>
                )}

                {result.error && (
                  <div>
                    <p className="font-semibold mb-2 text-destructive">에러:</p>
                    <div className="bg-destructive/10 p-4 rounded-lg">
                      <code className="text-sm text-destructive">{result.error}</code>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
