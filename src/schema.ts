import { z } from "zod";
export const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/);
export const text = z.string().min(1).max(8000);
export const hashId = z.string().regex(/^[a-f0-9]{64}$/);
export const nodeTypes = z.enum([
  "PROJECT",
  "REPOSITORY",
  "TARGET",
  "DOMAIN",
  "ENDPOINT",
  "PARAMETER",
  "USER",
  "ROLE",
  "SESSION",
  "TASK",
  "SUBTASK",
  "COMMAND",
  "OBSERVATION",
  "REQUEST",
  "RESPONSE",
  "FINDING",
  "VULNERABILITY",
  "EVIDENCE",
  "HYPOTHESIS",
  "TEST",
  "RESULT",
  "FILE",
  "FUNCTION",
  "CLASS",
  "API",
  "AUTH_BOUNDARY",
  "OBJECT",
  "SECURITY_CONTROL",
  "REPORT",
  "POC",
  "DECISION",
  "FAILURE",
  "FIX",
  "REGRESSION",
]);
export const states = z.enum([
  "VERIFIED_FACT",
  "OBSERVATION",
  "HYPOTHESIS",
  "INFERENCE",
  "UNTESTED_IDEA",
  "FAILED_TEST",
  "CONFIRMED_FINDING",
  "FALSE_POSITIVE",
  "DUPLICATE",
  "FIXED",
  "REGRESSION",
]);
export const sources = z.enum([
  "USER_INSTRUCTION",
  "REPOSITORY_DATA",
  "TARGET_RESPONSE",
  "MEMORY",
  "MODEL_OUTPUT",
  "MCP_TOOL_DATA",
]);
export const scopeSchema = z
  .object({
    project: id,
    target: text,
    authorized_domains: z.array(z.string().min(1).max(253)).min(1).max(100),
    authorized_environments: z.array(id).min(1).max(30),
    prohibited_actions: z.array(text).max(50),
    rate_limits: z
      .object({
        requests_per_minute: z.number().int().min(1).max(60),
        max_response_bytes: z.number().int().min(128).max(262144),
      })
      .strict(),
    allowed_accounts: z.array(id).min(1).max(30),
    assessment_owner: text,
    scope_expiry: z.iso.datetime(),
    authorization_reference: text,
    allowed_origins: z.array(z.url()).min(1).max(100),
    allow_loopback: z.boolean().default(false),
  })
  .strict();
export const nodeSchema = z
  .object({
    project: id,
    entity: id,
    type: nodeTypes,
    state: states,
    layer: z.enum(["L0", "L1", "L2", "L3", "L4", "L5"]).default("L2"),
    summary: text,
    content: z.record(z.string(), z.unknown()).default({}),
    provenance: z
      .object({
        source: sources,
        reference: text,
        evidence: z.array(hashId).max(30).default([]),
      })
      .strict(),
  })
  .strict();
export const evidenceSchema = z
  .object({
    project: id,
    kind: z.enum([
      "HTTP",
      "POLICY",
      "ACCOUNT_STATE",
      "SCREENSHOT_DESCRIPTION",
      "TEST_RESULT",
      "OTHER",
    ]),
    source: sources,
    captured_at: z.iso.datetime(),
    description: text,
    artifact: z.record(z.string(), z.unknown()),
  })
  .strict();
export const taskSchema = z
  .object({
    project: id,
    task: id,
    status: z.enum(["OPEN", "IN_PROGRESS", "DONE", "BLOCKED"]),
    summary: text,
    next_actions: z.array(text).max(20),
    evidence: z.array(hashId).max(30).default([]),
    signature: z
      .object({
        method: z.enum([
          "GET",
          "HEAD",
          "POST",
          "PUT",
          "PATCH",
          "DELETE",
          "LOCAL",
        ]),
        endpoint: text,
        auth_context: text,
        ownership: text,
        test_type: id,
        state_version: id,
      })
      .strict()
      .optional(),
  })
  .strict();
export const claimSchema = z
  .object({
    value: z.enum(["yes", "no", "unknown"]),
    evidence: z.array(hashId).min(1).max(10),
    rationale: text,
  })
  .strict();
export const findingSchema = z
  .object({
    project: id,
    finding: id,
    title: text,
    skill: z.enum([
      "authorization",
      "rate_limit",
      "business_logic",
      "data_exposure",
    ]),
    endpoint: z.url(),
    environment: id,
    accounts: z.array(id).min(1).max(10),
    claims: z.record(z.string(), claimSchema),
    expected: text,
    actual: text,
    impact: text,
    reproduction: z.array(text).max(20),
    remediation: text,
    regression: text,
    cvss: z.string().max(200).optional(),
    business: z
      .object({
        sensitivity: z.enum(["low", "moderate", "high"]),
        breadth: z.enum(["single", "multiple", "cross_tenant"]),
        financial_loss: z.boolean(),
        mitigations: z.array(text).max(20),
        rationale: text,
      })
      .strict()
      .optional(),
  })
  .strict();
export type Scope = z.infer<typeof scopeSchema>;
export type NodeInput = z.infer<typeof nodeSchema>;
export type Finding = z.infer<typeof findingSchema>;
