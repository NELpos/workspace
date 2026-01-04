import { NextResponse } from 'next/server';
import { getClickHouseClient } from '@/lib/clickhouse';

export async function GET() {
  try {
    const client = getClickHouseClient();

    // 연결 테스트
    const testResult = await client.query({
      query: 'SELECT 1 as test',
      format: 'JSONEachRow',
    });
    const testData = await testResult.json();

    // 데이터베이스 정보 조회
    const dbResult = await client.query({
      query: 'SELECT name FROM system.databases',
      format: 'JSONEachRow',
    });
    const databases = await dbResult.json();

    return NextResponse.json({
      success: true,
      message: 'ClickHouse 연결 성공!',
      test: testData,
      databases: databases,
    });
  } catch (error) {
    console.error('ClickHouse connection error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'ClickHouse 연결 실패',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
