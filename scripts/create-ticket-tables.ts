import { createClient } from '@clickhouse/client';

const client = createClient({
  url: process.env.CLICKHOUSE_URL || 'https://wsl6akiw35.ap-northeast-2.aws.clickhouse.cloud:8443',
  username: process.env.CLICKHOUSE_USERNAME || 'default',
  password: process.env.CLICKHOUSE_PASSWORD || '0ibg.aKdekprm',
});

async function createTicketTables() {
  try {
    console.log('📊 티켓 관리 시스템 데이터베이스 및 테이블 생성 시작...\n');

    // 데이터베이스 확인 (이미 존재하면 스킵)
    console.log('1️⃣ analytics 데이터베이스 확인...');
    await client.command({
      query: `CREATE DATABASE IF NOT EXISTS analytics`,
    });
    console.log('✅ 데이터베이스 준비 완료\n');

    // tickets 테이블 생성
    console.log('2️⃣ tickets 테이블 생성...');
    await client.command({
      query: `
        CREATE TABLE IF NOT EXISTS analytics.tickets
        (
          -- 기본 식별자
          ticket_id UUID DEFAULT generateUUIDv4(),
          ticket_number String,

          -- 타임스탬프 필드
          created_at DateTime64(3) DEFAULT now64(3),
          assigned_at Nullable(DateTime64(3)),
          first_response_at Nullable(DateTime64(3)),
          in_progress_at Nullable(DateTime64(3)),
          waiting_at Nullable(DateTime64(3)),
          resolved_at Nullable(DateTime64(3)),
          closed_at Nullable(DateTime64(3)),

          -- 티켓 분류
          ticket_type String,
          status String,
          priority String,

          -- 담당자 및 고객 정보 (비정규화)
          assignee_id Nullable(String),
          assignee_name Nullable(String),
          customer_id String,
          customer_name String,
          customer_email String,

          -- 채널 및 추가 정보
          channel String,
          subject String,
          description String,
          tags Array(String),

          -- SLA 관련
          sla_target_minutes UInt32,
          sla_violated Bool DEFAULT false,

          -- 계산된 메트릭
          pickup_time_minutes Nullable(Float64),
          first_response_time_minutes Nullable(Float64),
          resolution_time_minutes Nullable(Float64),
          total_time_minutes Nullable(Float64),

          -- 메타데이터
          created_by String,
          updated_at DateTime64(3) DEFAULT now64(3)
        )
        ENGINE = MergeTree()
        ORDER BY (created_at, ticket_type, status, priority)
        PARTITION BY toYYYYMM(created_at)
        SETTINGS index_granularity = 8192
      `,
    });
    console.log('✅ tickets 테이블 생성 완료\n');

    // 생성된 테이블 확인
    console.log('3️⃣ 생성된 테이블 확인...');
    const result = await client.query({
      query: 'SHOW TABLES FROM analytics',
      format: 'JSONEachRow',
    });
    const tables = await result.json();
    console.log('📋 생성된 테이블 목록:');
    tables.forEach((table: any) => {
      console.log(`   - ${table.name}`);
    });

    // 테이블 스키마 확인
    console.log('\n4️⃣ tickets 테이블 스키마 확인...');
    const schemaResult = await client.query({
      query: 'DESC TABLE analytics.tickets',
      format: 'JSONEachRow',
    });
    const schema = await schemaResult.json();
    console.log('\n📐 테이블 컬럼:');
    schema.forEach((col: any, index: number) => {
      console.log(`   ${String(index + 1).padStart(2, ' ')}. ${col.name.padEnd(30, ' ')} - ${col.type}`);
    });

    console.log('\n🎉 티켓 테이블이 성공적으로 생성되었습니다!');
    console.log('\n💡 ClickHouse 설계 포인트:');
    console.log('   • MergeTree 엔진: 대용량 데이터 빠른 집계');
    console.log('   • 월별 파티셔닝: 최근 30일 데이터 조회 시 2개 파티션만 스캔');
    console.log('   • ORDER BY 최적화: 자주 필터링되는 컬럼을 앞쪽에 배치');
    console.log('   • 비정규화 설계: JOIN 없이 모든 데이터를 단일 테이블에 저장\n');

    await client.close();
  } catch (error) {
    console.error('❌ 테이블 생성 중 오류 발생:', error);
    process.exit(1);
  }
}

createTicketTables();
