# Vapi tool server template

[![Deploy on DeployVera](https://deployvera.com/badge/deploy.svg)](https://deployvera.com/register?next=%2Fclientarea%2Fdeployments%2Fnew%3Ftemplate%3Dvoice-webhook)

A tool-call server for Vapi voice agents that runs in its own always-on container. No dependencies, Node 20+.

The caller is on the line while your tool runs, so the server must answer the first call of the morning as fast as the hundredth. A container that never sleeps has no cold start.

- `POST /tools` handles Vapi `tool-calls` messages and returns `{ results: [{ toolCallId, result }] }`.
- Requests must carry your secret in the `x-vapi-secret` header (or `Authorization: Bearer`); others get `401`.
- Other server events are acknowledged with `200`.
- Two sample tools, `check_availability` and `business_hours`. Add yours to the `tools` object in `server.js`.

## Environment variables

| Name | Value |
|---|---|
| `VOICE_WEBHOOK_SECRET` | A long random string; enter the same value as the server secret in Vapi |

## Connect it to Vapi

1. Deploy with the button above and add `VOICE_WEBHOOK_SECRET` in the project's settings.
2. In Vapi, set the tool's server URL to `https://<your-domain>/tools` and its secret to the same value.
3. Give the tool the same name as a key in `tools` (for example `check_availability`).

Health check: `GET /health`. Run the tests with `npm test`.

## Türkçe

Vapi sesli ajanlarının araç çağrılarına uyumadan cevap veren sunucu. Düğmeyle kur, `VOICE_WEBHOOK_SECRET` ekle, Vapi'de sunucu adresini `https://alan-adin/tools` yap. Kendi araçlarını `server.js` içindeki `tools` nesnesine ekle.
