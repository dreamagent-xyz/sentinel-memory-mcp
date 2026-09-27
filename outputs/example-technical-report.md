## Title

Controlled boundary failure

## Status

FINAL

## Summary

Controlled boundary failure

## Environment

lab

## Preconditions

Current scope and controlled accounts; confirm fixture ownership and expected policy before reproduction.

## Test accounts

```json
[
  "A",
  "B"
]
```

## Affected endpoint

https://example.com/objects/1

## Reproduction steps

```json
[
  "Create object as account A with sharing disabled.",
  "Request same object as unrelated account B.",
  "Compare returned protected fields with owner baseline."
]
```

## Expected result

Account B should receive 403 for private owner A object.

## Actual result

Account B received controlled private object.

## Security impact

Exposure of one controlled private fixture; wider exposure not established.

## Why this is a bug

```json
{
  "classification": "CONFIRMED",
  "stages": [
    {
      "stage": "Authorization",
      "pass": true
    },
    {
      "stage": "Reproducibility",
      "pass": true
    },
    {
      "stage": "Expected behavior",
      "pass": true
    },
    {
      "stage": "Security boundary",
      "pass": true
    },
    {
      "stage": "Impact",
      "pass": true
    },
    {
      "stage": "Exploitability",
      "pass": true
    },
    {
      "stage": "Existing controls",
      "pass": true
    },
    {
      "stage": "False-positive review",
      "pass": true
    },
    {
      "stage": "Evidence quality",
      "pass": true
    }
  ]
}
```

## Severity

```json
{
  "version": "3.1",
  "vector": "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N",
  "score": 6.5,
  "rating": "MEDIUM",
  "metrics": {
    "AV": "N",
    "AC": "L",
    "PR": "L",
    "UI": "N",
    "S": "U",
    "C": "H",
    "I": "N",
    "A": "N"
  },
  "impact": 3.5952,
  "exploitability": 2.83525473,
  "limitation": "Base score only; supplied metric values require evidence. CVSS 4.0 not implemented."
}
```

## Business severity

UNASSESSED

## CWE

```json
[
  "CWE-639",
  "CWE-862"
]
```

## Evidence

```json
[
  {
    "id": "aa6d7dc1ed6c88c7e77a7dfa1bfd790495ab7b97028469e9cf8a5c4cb20b8c06",
    "hash": "08261fc0c590f4649a92b3115850e282188a714f84f6a561a96c65c5d83c5d68",
    "captured": "2026-09-27T13:56:10.449Z",
    "source": "USER_INSTRUCTION",
    "artifact": {
      "policy": "Only owner A may read object. B is unrelated."
    }
  },
  {
    "id": "761335156ec5187b4d184e36be737ce247075c86a9dc12247c8f281bda7f0b8b",
    "hash": "9fd7b19573fd8917d836334c732ca10dc5959517ee6f17d3e331d850df699229",
    "captured": "2026-09-27T13:56:10.451Z",
    "source": "TARGET_RESPONSE",
    "artifact": {
      "request": {
        "account": "A",
        "url": "https://example.com/objects/1"
      },
      "response": {
        "body": {
          "owner": "A",
          "private": "controlled fixture"
        },
        "status": 200
      }
    }
  },
  {
    "id": "0ae447f01b0f1892b8ccbe0351af535e08099b6ecf033205b93be68985212ca0",
    "hash": "426b124349bfabaaa25177674a90385a704eb284a1dfc7cc8d440d59b017cbe8",
    "captured": "2026-09-27T13:56:10.452Z",
    "source": "TARGET_RESPONSE",
    "artifact": {
      "request": {
        "account": "B",
        "url": "https://example.com/objects/1"
      },
      "response": {
        "body": {
          "owner": "A",
          "private": "controlled fixture"
        },
        "status": 200
      }
    }
  }
]
```

## Remediation

Enforce object ownership on the server before returning protected fields.

## Regression test

Assert unrelated account B receives 403 while owner A succeeds.

## Cleanup

No automatic state changes performed by this server. Verify cleanup for imported tests.