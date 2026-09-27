# Tool payload examples

All examples are JSON arguments to the named MCP tool. IDs are project-local. No endpoint in this document grants permission to test it.

## Project and scope

`project_open`:
```json
{"project":"assessment-1","name":"Authorized API review"}
```

`scope_register` (replace every authorization field with real operator-provided scope):
```json
{
  "project":"assessment-1",
  "target":"Controlled staging API",
  "authorized_domains":["staging.example.com"],
  "authorized_environments":["staging"],
  "prohibited_actions":["POST","PUT","PATCH","DELETE","MASS_SCANNING","CREDENTIAL_ATTACKS"],
  "rate_limits":{"requests_per_minute":10,"max_response_bytes":8192},
  "allowed_accounts":["owner-A","tester-B"],
  "assessment_owner":"REPLACE WITH OWNER",
  "scope_expiry":"2026-10-01T00:00:00Z",
  "authorization_reference":"REPLACE WITH APPROVAL REFERENCE",
  "allowed_origins":["https://staging.example.com"],
  "allow_loopback":false
}
```

Recognized prohibition tokens: GET, HEAD, POST, PUT, PATCH, DELETE, HTTP, ALL, ACTIVE_TESTING, MASS_SCANNING, CREDENTIAL_ATTACKS, DESTRUCTIVE_TESTING. Any unrecognized free-form restriction blocks active requests until the scope owner clarifies it. Active testing only exposes GET. Rate limits persist across process restarts. IPv6 public destinations are conservatively denied in this build; explicit literal local loopback can be enabled for the synthetic lab.

## Evidence

`evidence_store`:
```json
{
 "project":"assessment-1","kind":"HTTP","source":"TARGET_RESPONSE",
 "captured_at":"2026-09-27T14:00:00Z","description":"Controlled unrelated-account comparison",
 "artifact":{
   "request":{"method":"GET","url":"https://staging.example.com/objects/1","account":"tester-B","environment":"staging"},
   "response":{"status":200,"body":{"owner":"owner-A","private_data":"minimal controlled fixture"}}
 }
}
```

Save the returned 64-character evidence `id`, not the content `blob` hash, for claims. POLICY evidence should use source USER_INSTRUCTION and describe the authoritative expected behavior. HTTP evidence needs `request.url`, `request.account` and `response.status`; TEST_RESULT needs the same request context and `result.success`. Observations older than seven days require refresh for confirmation. Scope expiry is checked separately.

## Memory and tasks

`memory_store`:
```json
{"project":"assessment-1","entity":"invoice-endpoint","type":"ENDPOINT","state":"HYPOTHESIS","layer":"L2","summary":"Invoice endpoint may not enforce ownership","content":{"method":"GET","path":"/invoices/{id}"},"provenance":{"source":"USER_INSTRUCTION","reference":"assessment note","evidence":[]}}
```

`task_update`:
```json
{"project":"assessment-1","task":"invoice-boundary","status":"IN_PROGRESS","summary":"Compare controlled accounts","next_actions":["Establish owner baseline and unrelated-account response"],"evidence":[],"signature":{"method":"GET","endpoint":"/invoices/{id}","auth_context":"tester-B role=user","ownership":"owner-A, sharing disabled","test_type":"authorization","state_version":"release-2026-09-27"}}
```

Use the exact signature with `task_check_duplicate`. Include object/tenant distinctions in ownership/auth context and change state_version after a deployment or configuration change. A prior result without evidence requires retesting.

## Finding claims

`security_skills` returns each skill's required claim names and false-positive conditions. Every supplied claim has this form:
```json
{"value":"unknown","evidence":["REPLACE_WITH_64_HEX_EVIDENCE_ID"],"rationale":"Expected policy has not yet been established"}
```

Do not set every required claim to yes just to satisfy a gate. Values are yes/no/unknown. Triage requires explicit false-positive evaluations, policy evidence, independent observations and current authorization. Unknowns remain unconfirmed. Full finding shape is defined in `src/schema.ts`; `tests/helpers.ts` provides synthetic fixtures for local testing only.

`security_triage` fields: project, finding, title, skill, endpoint, environment, accounts, claims, expected, actual, impact, reproduction, remediation, regression, optional cvss and business. Required skill names are authorization, rate_limit, business_logic and data_exposure. CVSS accepts a complete CVSS:3.1 base vector. Business factors include sensitivity, breadth, financial_loss, mitigations and rationale; the returned business severity is provisional.

`security_report` takes project and finding and returns status, gates, technical Markdown, executive Markdown, PoC request template and saved report node. A historical human correction keeps this finding's final-report gate closed in this version; there is no automatic correction-resolution API. Preserve the correction and obtain analyst review rather than attempting to bypass it with repeated triage.

## Read resources

- `sentinel://skills`
- `sentinel://project/{project}/context`
- `sentinel://project/{project}/scope`
- `sentinel://project/{project}/evidence/{evidence}`
- `sentinel://project/{project}/report/{finding}` — historical snapshot; regenerate to revalidate

Six prompts support continue-investigation, validate-finding, compare-two-users, prepare-report, review-false-positive and regression-check.
