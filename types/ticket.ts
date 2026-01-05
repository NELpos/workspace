/**
 * 티켓 관리 시스템 분석용 TypeScript 타입 정의
 * ClickHouse의 tickets 테이블과 대응되는 인터페이스
 */

// 기본 티켓 정보
export interface Ticket {
  ticket_id: string;
  ticket_number: string;
  created_at: string;
  assigned_at?: string | null;
  first_response_at?: string | null;
  in_progress_at?: string | null;
  waiting_at?: string | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  ticket_type: string;
  status: string;
  priority: string;
  assignee_id?: string | null;
  assignee_name?: string | null;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  channel: string;
  subject: string;
  description: string;
  tags: string[];
  sla_target_minutes: number;
  sla_violated: boolean;
  pickup_time_minutes?: number | null;
  first_response_time_minutes?: number | null;
  resolution_time_minutes?: number | null;
  total_time_minutes?: number | null;
  created_by: string;
  updated_at: string;
}

// 전체 티켓 통계
export interface TicketStats {
  total_tickets: number;
  active_agents: number;
  completed_tickets: number;
  active_tickets: number;
  avg_resolution_time: number;
  median_resolution_time: number;
  total_sla_violations?: number;
  sla_violation_rate: number;
  avg_first_response: number;
}

// 티켓 종류별 분석
export interface TicketByType {
  ticket_type: string;
  count: number;
  avg_resolution_time: number;
  median_resolution_time: number;
  p90_resolution_time: number;
  sla_violations: number;
  violation_rate: number;
}

// 시간대별 트렌드
export interface TicketTrend {
  week: string;
  ticket_type: string;
  avg_pickup_time: number;
  avg_first_response: number;
  avg_resolution_time: number;
  avg_total_time: number;
  ticket_count: number;
}

// SLA 데이터
export interface SLAData {
  priority: string;
  total_tickets: number;
  met_sla: number;
  sla_compliance_rate: number;
  avg_resolution_time: number;
  avg_target_time: number;
}

// 담당자별 처리 현황
export interface AgentStats {
  assignee_name: string;
  total_assigned: number;
  completed: number;
  in_progress: number;
  waiting: number;
  avg_resolution_time: number;
  sla_violations: number;
  violation_rate: number;
  last_resolved_ticket: string;
}

// 우선순위별 분석
export interface TicketByPriority {
  priority: string;
  ticket_type: string;
  count: number;
  avg_pickup: number;
  avg_first_response: number;
  avg_total: number;
  median_total: number;
}

// 다른 분석 타입들
export interface TicketStats2 {
  ticket_type: string;
  total_count: number;
  avg_resolution_time: number;
  median_resolution_time: number;
  p90_resolution_time: number;
  sla_violations: number;
  sla_violation_rate: number;
}
