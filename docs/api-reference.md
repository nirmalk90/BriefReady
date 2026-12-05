# API reference

Both endpoints accept anonymous requests. Responses are JSON with `Cache-Control: no-store`. Use the same origin as the frontend or an exact origin from `ALLOWED_ORIGINS`.

## GET /api/health

Returns service availability and the active processing configuration. A null provider means the service will use basic rules.

```json
{ "status": "ok", "provider": null, "maxRequestLength": 15000, "fallbackEnabled": true }
```

## POST /api/analyze

Send `Content-Type: application/json` and a single string field named `request`.

```json
{ "request": "Build a modern website quickly." }
```

The default limit is 15,000 UTF-16 code units. The trimmed input must contain at least 10. Validation preserves the original string and rejects unsupported control characters, additional fields and oversized bodies.

A `200` response contains `originalRequest`, `projectTitle`, `projectType`, `requirements`, `brief`, `deliverables`, `questions`, `risks`, `readiness`, `analysisMode`, `provider`, `id` and `createdAt`. Each confirmed or unclear finding carries at least one `{quote,start,end}` citation. The end offset is exclusive. Missing findings have an empty evidence array. The shared Zod contract includes the exact field types. [Response schema](../packages/shared/src/schema.ts)

## Errors

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many reviews. Please retry in a minute.",
    "retryable": true
  }
}
```

| HTTP status | Condition                                                        |
| ----------- | ---------------------------------------------------------------- |
| 400         | Invalid input or malformed JSON                                  |
| 403         | Browser origin rejected                                          |
| 404 / 405   | Unknown endpoint or wrong method                                 |
| 413 / 415   | Body exceeds the byte limit or has an unsupported media type     |
| 429         | Per-client rate limit reached. Respect `Retry-After`             |
| 503         | A provider review could not be produced and fallback is disabled |

A provider outage with fallback enabled returns a normal `200` result marked `rule-based`. The API accepts no client-supplied provider URL, tools or executable instructions.
