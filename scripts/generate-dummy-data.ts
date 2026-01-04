import { createClient } from '@clickhouse/client';

const client = createClient({
  url: process.env.CLICKHOUSE_URL || 'https://wsl6akiw35.ap-northeast-2.aws.clickhouse.cloud:8443',
  username: process.env.CLICKHOUSE_USERNAME || 'default',
  password: process.env.CLICKHOUSE_PASSWORD || '0ibg.aKdekprm',
});

// 더미 데이터 생성용 헬퍼 함수들
const pages = [
  { url: '/home', title: '홈페이지' },
  { url: '/products', title: '상품 목록' },
  { url: '/products/laptop', title: '노트북 상세' },
  { url: '/products/phone', title: '스마트폰 상세' },
  { url: '/cart', title: '장바구니' },
  { url: '/checkout', title: '결제' },
  { url: '/about', title: '회사 소개' },
  { url: '/contact', title: '문의하기' },
];

const referrers = [
  null,
  'https://google.com',
  'https://naver.com',
  'https://facebook.com',
  'https://twitter.com',
  'https://instagram.com',
];

const countries = ['KR', 'US', 'JP', 'CN', 'DE', 'FR', 'GB'];
const cities = ['Seoul', 'New York', 'Tokyo', 'Shanghai', 'Berlin', 'Paris', 'London'];
const deviceTypes = ['desktop', 'mobile', 'tablet'];
const browsers = ['Chrome', 'Safari', 'Firefox', 'Edge'];
const os = ['Windows', 'macOS', 'iOS', 'Android', 'Linux'];

const eventTypes = ['click', 'scroll', 'hover', 'submit', 'view'];
const eventNames = [
  'button_click',
  'link_click',
  'form_submit',
  'page_scroll',
  'product_view',
  'add_to_cart',
  'checkout_start',
  'search',
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateSessionId(): string {
  return `session_${Date.now()}_${randomInt(1000, 9999)}`;
}

function generateUserId(): string | null {
  return Math.random() > 0.3 ? `user_${randomInt(1, 1000)}` : null;
}

function generateTimestamp(daysAgo: number): Date {
  const now = new Date();
  const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  timestamp.setHours(randomInt(0, 23), randomInt(0, 59), randomInt(0, 59));
  return timestamp;
}

async function generateDummyData() {
  try {
    console.log('🎲 더미 데이터 생성 시작...\n');

    const pageViews: any[] = [];
    const events: any[] = [];
    const numDays = 30; // 최근 30일 데이터
    const sessionsPerDay = 100; // 하루 평균 세션 수

    console.log(`📅 ${numDays}일 동안의 데이터 생성 중...`);

    for (let day = 0; day < numDays; day++) {
      for (let session = 0; session < sessionsPerDay; session++) {
        const sessionId = generateSessionId();
        const userId = generateUserId();
        const country = randomItem(countries);
        const city = randomItem(cities);
        const deviceType = randomItem(deviceTypes);
        const browser = randomItem(browsers);
        const userAgent = `${browser}/${randomInt(100, 120)}.0`;
        const ipAddress = `${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`;
        const osType = randomItem(os);

        // 세션당 1-5개의 페이지뷰
        const numPageViews = randomInt(1, 5);
        for (let i = 0; i < numPageViews; i++) {
          const page = randomItem(pages);
          const timestamp = generateTimestamp(day);

          pageViews.push({
            timestamp: timestamp.toISOString().replace('T', ' ').substring(0, 23),
            session_id: sessionId,
            user_id: userId,
            page_url: page.url,
            page_title: page.title,
            referrer: i === 0 ? randomItem(referrers) : null,
            user_agent: userAgent,
            ip_address: ipAddress,
            country: country,
            city: city,
            device_type: deviceType,
            browser: browser,
            os: osType,
            screen_width: deviceType === 'mobile' ? 375 : deviceType === 'tablet' ? 768 : 1920,
            screen_height: deviceType === 'mobile' ? 667 : deviceType === 'tablet' ? 1024 : 1080,
            viewport_width: deviceType === 'mobile' ? 375 : deviceType === 'tablet' ? 768 : 1200,
            viewport_height: deviceType === 'mobile' ? 667 : deviceType === 'tablet' ? 1024 : 800,
            page_load_time: randomInt(500, 3000),
            time_on_page: randomInt(5, 300),
          });

          // 페이지뷰마다 0-3개의 이벤트
          const numEvents = randomInt(0, 3);
          for (let j = 0; j < numEvents; j++) {
            const eventTimestamp = new Date(timestamp.getTime() + randomInt(1000, 60000));
            events.push({
              timestamp: eventTimestamp.toISOString().replace('T', ' ').substring(0, 23),
              session_id: sessionId,
              user_id: userId,
              event_type: randomItem(eventTypes),
              event_name: randomItem(eventNames),
              event_category: Math.random() > 0.5 ? 'user_interaction' : 'navigation',
              event_label: Math.random() > 0.5 ? `label_${randomInt(1, 10)}` : null,
              event_value: Math.random() > 0.7 ? randomInt(1, 100) : null,
              page_url: page.url,
              element_id: Math.random() > 0.5 ? `btn_${randomInt(1, 20)}` : null,
              element_class: Math.random() > 0.5 ? 'button-primary' : null,
              element_text: Math.random() > 0.5 ? '클릭하기' : null,
              x_position: randomInt(0, 1920),
              y_position: randomInt(0, 1080),
              user_agent: userAgent,
              ip_address: ipAddress,
              country: country,
              city: city,
            });
          }
        }
      }
      process.stdout.write(`\r진행률: ${Math.round(((day + 1) / numDays) * 100)}%`);
    }

    console.log(`\n\n✅ 총 ${pageViews.length}개의 페이지뷰와 ${events.length}개의 이벤트 생성 완료\n`);

    // 데이터 삽입
    console.log('1️⃣ page_views 데이터 삽입 중...');
    await client.insert({
      table: 'analytics.page_views',
      values: pageViews,
      format: 'JSONEachRow',
    });
    console.log('✅ page_views 데이터 삽입 완료\n');

    console.log('2️⃣ events 데이터 삽입 중...');
    await client.insert({
      table: 'analytics.events',
      values: events,
      format: 'JSONEachRow',
    });
    console.log('✅ events 데이터 삽입 완료\n');

    // 데이터 확인
    console.log('3️⃣ 삽입된 데이터 확인...');
    const pvCount = await client.query({
      query: 'SELECT COUNT(*) as count FROM analytics.page_views',
      format: 'JSONEachRow',
    });
    const evCount = await client.query({
      query: 'SELECT COUNT(*) as count FROM analytics.events',
      format: 'JSONEachRow',
    });

    const pvResult = await pvCount.json();
    const evResult = await evCount.json();

    console.log(`📊 page_views: ${pvResult[0].count}개`);
    console.log(`📊 events: ${evResult[0].count}개\n`);

    console.log('🎉 더미 데이터 생성이 완료되었습니다!');

    await client.close();
  } catch (error) {
    console.error('❌ 더미 데이터 생성 중 오류 발생:', error);
    process.exit(1);
  }
}

generateDummyData();
