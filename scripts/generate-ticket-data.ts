import { createClient } from '@clickhouse/client';

const client = createClient({
  url: process.env.CLICKHOUSE_URL || 'https://wsl6akiw35.ap-northeast-2.aws.clickhouse.cloud:8443',
  username: process.env.CLICKHOUSE_USERNAME || 'default',
  password: process.env.CLICKHOUSE_PASSWORD || '0ibg.aKdekprm',
});

// 티켓 종류 및 분포 (가중치 기반)
const ticketTypeDistribution = [
  { type: '문의', weight: 30 },
  { type: '버그', weight: 25 },
  { type: '기능요청', weight: 15 },
  { type: '개선', weight: 10 },
  { type: 'UI/UX', weight: 8 },
  { type: '성능', weight: 5 },
  { type: '문서화', weight: 3 },
  { type: '보안', weight: 2 },
  { type: '긴급', weight: 1.5 },
  { type: '기타', weight: 0.5 },
];

// 담당자 목록 (일부 티켓은 미할당)
const assignees = [
  { id: 'agent_001', name: '김철수' },
  { id: 'agent_002', name: '이영희' },
  { id: 'agent_003', name: '박지성' },
  { id: 'agent_004', name: '최민수' },
  { id: 'agent_005', name: '정하나' },
  { id: 'agent_006', name: '조민준' },
  { id: 'agent_007', name: '배지윤' },
];

// 고객 데이터
const customers = [
  { id: 'cust_001', name: '삼성 전자', email: 'support@samsung.com' },
  { id: 'cust_002', name: 'LG 화학', email: 'support@lg.com' },
  { id: 'cust_003', name: '현대 자동차', email: 'support@hyundai.com' },
  { id: 'cust_004', name: 'SK 하이닉스', email: 'support@skhynix.com' },
  { id: 'cust_005', name: 'KT 공사', email: 'support@kt.com' },
];

// 채널
const channels = ['이메일', '챗', '전화', '웹폼'];

// 상태 정의
const statuses = ['생성됨', '할당됨', '진행중', '대기중', '완료', '취소됨'];

// 헬퍼 함수들
function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function weightedRandom(items: Array<{ type: string; weight: number }>): string {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) {
      return item.type;
    }
  }
  return items[items.length - 1].type;
}

function getBusinessHourWeight(hour: number): number {
  if (hour >= 9 && hour < 12) return 0.7;
  if (hour >= 12 && hour < 13) return 0.2;
  if (hour >= 13 && hour < 18) return 0.7;
  return 0.1;
}

function getWeightedRandomHour(): number {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const weights = hours.map((h) => getBusinessHourWeight(h));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;
  for (let i = 0; i < hours.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return hours[i];
    }
  }
  return 9;
}

function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

function getPriorityForType(ticketType: string): string {
  if (ticketType === '긴급') return '긴급';
  if (ticketType === '버그') {
    const rand = Math.random();
    if (rand < 0.5) return '높음';
    if (rand < 0.9) return '보통';
    return '낮음';
  }
  if (ticketType === '보안') return '높음';
  if (ticketType === '성능') {
    const rand = Math.random();
    return rand < 0.5 ? '보통' : '낮음';
  }
  if (ticketType === '기능요청') return '낮음';
  if (ticketType === '문의') {
    const rand = Math.random();
    if (rand < 0.3) return '높음';
    if (rand < 0.7) return '보통';
    return '낮음';
  }
  return '보통';
}

function getSLATarget(priority: string, ticketType: string): number {
  const prioritySLA = {
    긴급: 60, // 1시간
    높음: 480, // 8시간
    보통: 1440, // 24시간
    낮음: 2880, // 48시간
  };
  return prioritySLA[priority as keyof typeof prioritySLA] || 1440;
}

function getResolutionTimeRange(ticketType: string, priority: string): [number, number] {
  // [최소 분, 최대 분]
  const typeRanges: { [key: string]: [number, number] } = {
    긴급: [60, 180], // 1-3시간
    버그: [480, 1440], // 8-24시간
    보안: [240, 720], // 4-12시간
    성능: [720, 2880], // 12-48시간
    문의: [120, 480], // 2-8시간
    기능요청: [2880, 7200], // 48-120시간
    'UI/UX': [1440, 4320], // 24-72시간
    개선: [2880, 5760], // 48-96시간
    문서화: [720, 2160], // 12-36시간
    기타: [240, 1440], // 4-24시간
  };
  return typeRanges[ticketType] || [1440, 2880];
}

function generateTimestamps(
  createdAt: Date,
  ticketType: string,
  priority: string
): {
  assignedAt: Date | null;
  firstResponseAt: Date | null;
  inProgressAt: Date | null;
  waitingAt: Date | null;
  resolvedAt: Date | null;
  closedAt: Date | null;
  status: string;
  pickupTime: number;
  firstResponseTime: number;
  resolutionTime: number;
  totalTime: number;
  slaViolated: boolean;
} {
  // 픽업 시간: 5분 ~ 2시간
  const pickupMinutes = randomInt(5, 120);
  const assignedAt = new Date(createdAt.getTime() + pickupMinutes * 60000);

  // 첫 응답 시간: 픽업 후 5분 ~ 1시간
  const firstResponseMinutes = randomInt(5, 60);
  const firstResponseAt = new Date(assignedAt.getTime() + firstResponseMinutes * 60000);

  // 진행 시작: 첫 응답과 동시 또는 약간 후
  const inProgressAt = new Date(firstResponseAt.getTime() + randomInt(0, 15) * 60000);

  // 해결 시간: 티켓 종류와 우선순위에 따라
  const [minResolution, maxResolution] = getResolutionTimeRange(ticketType, priority);
  const resolutionMinutes = randomInt(minResolution, maxResolution);
  const resolvedAt = new Date(assignedAt.getTime() + resolutionMinutes * 60000);

  // 종료 시간: 해결 후 1~24시간
  const closureDelay = randomInt(60, 1440);
  const closedAt = new Date(resolvedAt.getTime() + closureDelay * 60000);

  // 전체 시간
  const totalTime = Math.round((closedAt.getTime() - createdAt.getTime()) / 60000);
  const slaTarget = getSLATarget(priority, ticketType);
  const slaViolated = totalTime > slaTarget;

  // 상태 결정
  let status: string;
  if (Math.random() < 0.75) {
    status = '완료'; // 75% 완료
  } else if (Math.random() < 0.8) {
    status = '진행중'; // 5% 진행중
  } else if (Math.random() < 0.9) {
    status = '대기중'; // 10% 대기중
  } else {
    status = '취소됨'; // 5% 취소됨
  }

  return {
    assignedAt,
    firstResponseAt,
    inProgressAt,
    waitingAt: Math.random() > 0.7 ? new Date(inProgressAt.getTime() + randomInt(30, 240) * 60000) : null,
    resolvedAt: status === '완료' || status === '취소됨' ? resolvedAt : null,
    closedAt: status === '완료' ? closedAt : null,
    status,
    pickupTime: pickupMinutes,
    firstResponseTime: firstResponseMinutes,
    resolutionTime: resolutionMinutes,
    totalTime,
    slaViolated: slaViolated && (status === '완료' || status === '취소됨'),
  };
}

async function generateTicketData() {
  try {
    console.log('🎲 티켓 더미 데이터 생성 시작...\n');

    const tickets: any[] = [];
    const numDays = 90; // 3개월
    const avgTicketsPerDay = 100;
    let ticketCounter = 1;

    console.log(`📅 ${numDays}일 동안의 데이터 생성 중...`);

    for (let day = 0; day < numDays; day++) {
      const baseDate = new Date();
      baseDate.setDate(baseDate.getDate() - (numDays - day));
      baseDate.setHours(0, 0, 0, 0);

      const isWeekendDay = isWeekend(baseDate);
      const dailyCount = isWeekendDay ? Math.round(avgTicketsPerDay * 0.3) : avgTicketsPerDay;

      for (let i = 0; i < dailyCount; i++) {
        const hour = getWeightedRandomHour();
        const minute = randomInt(0, 59);
        const second = randomInt(0, 59);

        const createdAt = new Date(baseDate);
        createdAt.setHours(hour, minute, second);

        const ticketType = weightedRandom(ticketTypeDistribution);
        const priority = getPriorityForType(ticketType);
        const slaTarget = getSLATarget(priority, ticketType);

        const timestamps = generateTimestamps(createdAt, ticketType, priority);

        // 일부 티켓은 미할당 (20%)
        const isAssigned = Math.random() > 0.2;
        const assignee = isAssigned ? randomItem(assignees) : null;

        const customer = randomItem(customers);

        tickets.push({
          ticket_number: `TKT-2024-${String(ticketCounter++).padStart(5, '0')}`,
          created_at: createdAt.toISOString().replace('T', ' ').substring(0, 23),
          assigned_at: timestamps.assignedAt ? timestamps.assignedAt.toISOString().replace('T', ' ').substring(0, 23) : null,
          first_response_at: timestamps.firstResponseAt
            ? timestamps.firstResponseAt.toISOString().replace('T', ' ').substring(0, 23)
            : null,
          in_progress_at: timestamps.inProgressAt
            ? timestamps.inProgressAt.toISOString().replace('T', ' ').substring(0, 23)
            : null,
          waiting_at: timestamps.waitingAt ? timestamps.waitingAt.toISOString().replace('T', ' ').substring(0, 23) : null,
          resolved_at: timestamps.resolvedAt ? timestamps.resolvedAt.toISOString().replace('T', ' ').substring(0, 23) : null,
          closed_at: timestamps.closedAt ? timestamps.closedAt.toISOString().replace('T', ' ').substring(0, 23) : null,
          ticket_type: ticketType,
          status: timestamps.status,
          priority: priority,
          assignee_id: assignee?.id || null,
          assignee_name: assignee?.name || null,
          customer_id: customer.id,
          customer_name: customer.name,
          customer_email: customer.email,
          channel: randomItem(channels),
          subject: `[${ticketType}] ${ticketType} 관련 문의 ${ticketCounter}`,
          description: `이 티켓은 ${ticketType} 유형의 자동 생성된 더미 데이터입니다. 우선순위: ${priority}`,
          tags: [ticketType, priority],
          sla_target_minutes: slaTarget,
          sla_violated: timestamps.slaViolated,
          pickup_time_minutes: timestamps.pickupTime,
          first_response_time_minutes: timestamps.firstResponseTime,
          resolution_time_minutes: timestamps.resolutionTime,
          total_time_minutes: timestamps.totalTime,
          created_by: 'system',
        });
      }

      process.stdout.write(`\r진행률: ${Math.round(((day + 1) / numDays) * 100)}%`);
    }

    console.log(`\n\n✅ 총 ${tickets.length}개의 티켓 데이터 생성 완료\n`);

    // 배치 삽입 (1000개씩)
    console.log('1️⃣ tickets 데이터 삽입 중...');
    const batchSize = 1000;
    for (let i = 0; i < tickets.length; i += batchSize) {
      const batch = tickets.slice(i, Math.min(i + batchSize, tickets.length));
      await client.insert({
        table: 'analytics.tickets',
        values: batch,
        format: 'JSONEachRow',
      });
      const progress = Math.min(i + batchSize, tickets.length);
      process.stdout.write(`\r   삽입 진행률: ${Math.round((progress / tickets.length) * 100)}%`);
    }
    console.log('\n✅ 데이터 삽입 완료\n');

    // 데이터 확인
    console.log('2️⃣ 삽입된 데이터 확인...');
    const ticketCount = await client.query({
      query: 'SELECT COUNT(*) as count FROM analytics.tickets',
      format: 'JSONEachRow',
    });

    const countResult = await ticketCount.json();
    console.log(`📊 총 티켓 수: ${countResult[0].count}개\n`);

    // 티켓 종류별 분포 확인
    console.log('3️⃣ 티켓 종류별 분포:');
    const typeDistribution = await client.query({
      query: `
        SELECT
          ticket_type,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM analytics.tickets), 2) as percentage
        FROM analytics.tickets
        GROUP BY ticket_type
        ORDER BY count DESC
      `,
      format: 'JSONEachRow',
    });

    const typeData = await typeDistribution.json();
    typeData.forEach((row: any) => {
      console.log(`   ${row.ticket_type.padEnd(15)} - ${String(row.count).padStart(5)} 개 (${String(row.percentage).padStart(5)}%)`);
    });

    // 우선순위별 분포
    console.log('\n4️⃣ 우선순위별 분포:');
    const priorityDistribution = await client.query({
      query: `
        SELECT
          priority,
          COUNT(*) as count,
          ROUND(AVG(total_time_minutes), 1) as avg_resolution_time
        FROM analytics.tickets
        WHERE status = '완료'
        GROUP BY priority
        ORDER BY
          CASE priority
            WHEN '긴급' THEN 1
            WHEN '높음' THEN 2
            WHEN '보통' THEN 3
            WHEN '낮음' THEN 4
          END
      `,
      format: 'JSONEachRow',
    });

    const priorityData = await priorityDistribution.json();
    priorityData.forEach((row: any) => {
      console.log(
        `   ${row.priority.padEnd(8)} - ${String(row.count).padStart(5)} 개, 평균 처리 시간: ${Math.round(row.avg_resolution_time / 60)}시간 ${Math.round(row.avg_resolution_time % 60)}분`
      );
    });

    // SLA 준수율
    console.log('\n5️⃣ SLA 준수율:');
    const slaCompliance = await client.query({
      query: `
        SELECT
          priority,
          COUNT(*) as total,
          SUM(CASE WHEN sla_violated = false THEN 1 ELSE 0 END) as met_sla,
          ROUND(SUM(CASE WHEN sla_violated = false THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) as compliance_rate
        FROM analytics.tickets
        WHERE status = '완료'
        GROUP BY priority
        ORDER BY
          CASE priority
            WHEN '긴급' THEN 1
            WHEN '높음' THEN 2
            WHEN '보통' THEN 3
            WHEN '낮음' THEN 4
          END
      `,
      format: 'JSONEachRow',
    });

    const slaData = await slaCompliance.json();
    slaData.forEach((row: any) => {
      console.log(`   ${row.priority.padEnd(8)} - ${String(row.compliance_rate).padStart(5)}% (${row.met_sla}/${row.total})`);
    });

    console.log('\n🎉 티켓 더미 데이터 생성이 완료되었습니다!');
    console.log('\n💡 생성된 데이터 특징:');
    console.log('   • 3개월(90일)의 현실적인 시간 분포');
    console.log('   • 업무시간(9-18시)에 70% 집중, 주말 30% 감소');
    console.log('   • 우선순위와 티켓 종류에 따른 현실적인 처리 시간');
    console.log('   • 타임스탬프 일관성 보장 (created < assigned < first_response < resolved)');
    console.log('   • SLA 위반 여부 자동 계산\n');

    await client.close();
  } catch (error) {
    console.error('❌ 더미 데이터 생성 중 오류 발생:', error);
    process.exit(1);
  }
}

generateTicketData();
