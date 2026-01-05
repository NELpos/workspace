// Bottleneck Analysis Types

export interface TicketBottleneck {
  ticket_type: string;
  avg_pickup: number;
  avg_response_delay: number;
  avg_resolution_delay: number;
  avg_closure_delay: number;
  avg_total_time: number;
  bottleneck_stage: string;
  ticket_count: number;
}

export interface HourlyPattern {
  hour: number;
  tickets_created: number;
  active_agents: number;
  avg_pickup_time: number;
  agent_per_ticket_ratio: number;
}

export interface PerformanceBottleneck {
  page_url: string;
  page_views: number;
  avg_load_time: number;
  p90_load_time: number;
  p95_load_time: number;
  avg_time_on_page: number;
  slow_load_rate: number;
}

export interface EventTop {
  event_name: string;
  event_type: string;
  event_category: string;
  event_count: number;
  unique_sessions: number;
  unique_users: number;
  events_per_session: number;
  top_pages: string[];
}

export interface EventFunnel {
  step1_view: number;
  step2_cart: number;
  step3_checkout: number;
  step4_payment: number;
  view_to_cart_rate: number;
  cart_to_checkout_rate: number;
  checkout_to_payment_rate: number;
}
