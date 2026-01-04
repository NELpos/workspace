import { createClient } from '@clickhouse/client';

const client = createClient({
  url: process.env.CLICKHOUSE_URL || 'https://wsl6akiw35.ap-northeast-2.aws.clickhouse.cloud:8443',
  username: process.env.CLICKHOUSE_USERNAME || 'default',
  password: process.env.CLICKHOUSE_PASSWORD || '0ibg.aKdekprm',
});

async function createTables() {
  try {
    console.log('📊 데이터베이스 및 테이블 생성 시작...\n');

    // 데이터베이스 생성
    console.log('1️⃣ 데이터베이스 생성...');
    await client.command({
      query: `CREATE DATABASE IF NOT EXISTS analytics`,
    });
    console.log('✅ 데이터베이스 생성 완료\n');

    // page_views 테이블 생성
    console.log('2️⃣ page_views 테이블 생성...');
    await client.command({
      query: `
        CREATE TABLE IF NOT EXISTS analytics.page_views
        (
          event_id UUID DEFAULT generateUUIDv4(),
          timestamp DateTime64(3) DEFAULT now64(3),
          session_id String,
          user_id Nullable(String),
          page_url String,
          page_title String,
          referrer Nullable(String),
          user_agent String,
          ip_address String,
          country Nullable(String),
          city Nullable(String),
          device_type String,
          browser String,
          os String,
          screen_width UInt16,
          screen_height UInt16,
          viewport_width UInt16,
          viewport_height UInt16,
          page_load_time UInt32,
          time_on_page UInt32
        )
        ENGINE = MergeTree()
        ORDER BY (timestamp, session_id)
        PARTITION BY toYYYYMM(timestamp)
        SETTINGS index_granularity = 8192
      `,
    });
    console.log('✅ page_views 테이블 생성 완료\n');

    // events 테이블 생성
    console.log('3️⃣ events 테이블 생성...');
    await client.command({
      query: `
        CREATE TABLE IF NOT EXISTS analytics.events
        (
          event_id UUID DEFAULT generateUUIDv4(),
          timestamp DateTime64(3) DEFAULT now64(3),
          session_id String,
          user_id Nullable(String),
          event_type String,
          event_name String,
          event_category Nullable(String),
          event_label Nullable(String),
          event_value Nullable(Float64),
          page_url String,
          element_id Nullable(String),
          element_class Nullable(String),
          element_text Nullable(String),
          x_position Nullable(UInt16),
          y_position Nullable(UInt16),
          user_agent String,
          ip_address String,
          country Nullable(String),
          city Nullable(String)
        )
        ENGINE = MergeTree()
        ORDER BY (timestamp, session_id, event_type)
        PARTITION BY toYYYYMM(timestamp)
        SETTINGS index_granularity = 8192
      `,
    });
    console.log('✅ events 테이블 생성 완료\n');

    // 테이블 확인
    console.log('4️⃣ 생성된 테이블 확인...');
    const result = await client.query({
      query: 'SHOW TABLES FROM analytics',
      format: 'JSONEachRow',
    });
    const tables = await result.json();
    console.log('📋 생성된 테이블 목록:', tables);
    console.log('\n🎉 모든 테이블이 성공적으로 생성되었습니다!');

    await client.close();
  } catch (error) {
    console.error('❌ 테이블 생성 중 오류 발생:', error);
    process.exit(1);
  }
}

createTables();
