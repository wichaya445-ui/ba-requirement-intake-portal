export const TEAMS = ["Sales", "Marketing", "Ops", "Product"] as const;
export const PRIORITIES = ["High", "Medium", "Low"] as const;
export const STATUSES = ["Pending", "In Progress", "Done"] as const;
export type Team = (typeof TEAMS)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];
export interface RequirementInput {
  requester_name: string;
  team: Team;
  title: string;
  impact: string;
  priority: Priority;
}
export interface Requirement extends RequirementInput {
  id: string;
  req_code: string;
  status: Status;
  created_at: string;
}
export interface UpdateInput {
  req_code: string;
  requester_name: string;
  status: Status | "Cancelled";
}
export type ApiResult<T> =
  | { success: true; data: T }
  | {
      success: false;
      error: { code: string; message: string; fields?: Record<string, string> };
    };
export interface RequirementStore {
  list(status?: Status): Promise<Requirement[]>;
  create(input: RequirementInput): Promise<Requirement>;
  update(input: UpdateInput): Promise<Requirement | null>;
}
export const FIELD_LIMITS = {
  requester_name: 100,
  title: 200,
  impact: 4000,
} as const;
