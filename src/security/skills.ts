export interface Skill {
  name: string;
  category: string;
  description: string;
  preconditions: string[];
  signals: string[];
  test_strategy: string[];
  required_evidence: string[];
  false_positive_conditions: string[];
  severity_factors: string[];
  business_impact_factors: string[];
  safe_validation_method: string;
  cleanup_requirements: string;
  report_template: string[];
  cwe: string[];
  owasp: string[];
}
const common = [
  "reproducible",
  "expected_rule",
  "boundary_violation",
  "meaningful_impact",
  "controls_checked",
  "fresh_response",
  "poc_verified",
];
const report = [
  "Title",
  "Summary",
  "Environment",
  "Preconditions",
  "Test accounts",
  "Affected endpoint",
  "Reproduction steps",
  "Expected result",
  "Actual result",
  "Security impact",
  "Evidence",
  "Remediation",
  "Regression test",
];
const build = (
  name: string,
  description: string,
  required: string[],
  fp: string[],
  cwe: string[],
  owasp: string[],
): Skill => ({
  name,
  category: name,
  description,
  preconditions: [
    "Documented authorization",
    "Controlled accounts",
    "Established expected behavior",
  ],
  signals: required,
  test_strategy: [
    "Establish baseline and negative control",
    "Change one variable",
    "Repeat minimally and compare protected results",
    "Evaluate every false-positive condition",
  ],
  required_evidence: [...common, ...required],
  false_positive_conditions: fp,
  severity_factors: [
    "Confidentiality",
    "Integrity",
    "Availability",
    "Privileges",
    "User interaction",
    "Attack complexity",
    "Existing controls",
  ],
  business_impact_factors: [
    "Data sensitivity",
    "Tenant boundary",
    "Object count",
    "Financial impact",
    "Scalability",
  ],
  safe_validation_method:
    "Use the minimum controlled test data and requests; stop after demonstrating the boundary.",
  cleanup_requirements:
    "Restore any lab fixtures; record cleanup or explicitly state no state changed.",
  report_template: report,
  cwe,
  owasp,
});
export const skills: Record<string, Skill> = {
  authorization: build(
    "authorization",
    "Validate object ownership, role and tenant boundaries; status codes alone are insufficient.",
    [
      "ownership_established",
      "unauthorized_account",
      "protected_data_returned",
    ],
    [
      "public_object",
      "shared_object",
      "admin_expected",
      "test_data_only",
      "cached_response",
    ],
    ["CWE-639", "CWE-862"],
    ["API1:2023", "API5:2023"],
  ),
  rate_limit: build(
    "rate_limit",
    "Assess bounded observations of throttling and demonstrable security or business impact.",
    ["sensitive_operation", "limit_absent", "abuse_feasible"],
    ["effective_throttling", "no_security_impact", "cached_response"],
    ["CWE-770", "CWE-799"],
    ["API4:2023", "API6:2023"],
  ),
  business_logic: build(
    "business_logic",
    "Validate backend entitlement and documented workflow rules.",
    [
      "entitlement_required",
      "entitlement_absent",
      "backend_operation_succeeded",
    ],
    [
      "intentional_free",
      "trial_active",
      "promotion_active",
      "frontend_only",
      "feature_flag_expected",
      "cached_response",
    ],
    ["CWE-841", "CWE-862"],
    ["API6:2023"],
  ),
  data_exposure: build(
    "data_exposure",
    "Validate sensitive fields against the caller role and response contract.",
    ["sensitive_fields", "caller_not_permitted", "protected_data_returned"],
    [
      "public_object",
      "shared_object",
      "admin_expected",
      "test_data_only",
      "cached_response",
    ],
    ["CWE-200", "CWE-213"],
    ["API3:2023"],
  ),
};
