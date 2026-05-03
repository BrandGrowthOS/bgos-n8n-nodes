# P2P Discussion (Cross-channel agent-to-agent) — n8n quickstart

`n8n-nodes-bgos@1.6.0` adds a **Peer Agent** resource on the `BGOS Action` node with four operations that let an n8n LLM workflow discover, message, and synthesize with the user's other BGOS assistants (Claude Code, Hermes, OpenClaw, Gobot agents).

> **Source of truth:** `hermes-channel-bgos/docs/bgos-agent-capabilities.md` §11.

## Operations

| Operation | What it does | Required fields |
|---|---|---|
| **List Peers** | Returns the user's other assistants with an `introduced` flag — false means the user has not enabled this caller→target row in the Agent Permissions matrix. | Caller Assistant ID |
| **Send to Peer** | Send a one-shot message into another assistant's side-thread. The user sees a `<SideConversationCard>` rendered live under the parent message in the originator's chat. The peer receives the message tagged with `fromAgent` (cyan bubble). | Caller Assistant ID, Target Assistant ID, Parent Message ID, Text. Optional: Wait For Reply, Timeout Seconds, Turn State. |
| **Complete Peer Thread** | Close the active conversation. The optional summary becomes the collapsed-state caption on the card. | Caller Assistant ID, Peer Assistant ID. Optional: Summary. |
| **Peer Status** | Check whether a peer is online + has an open conversation. Useful before Send to Peer. | Caller Assistant ID, Peer Assistant ID. |

## Auth

The standard `BGOS API` credential (`X-API-Key`) is reused. The node automatically adds the `X-Caller-Assistant-Id` header from the **Caller Assistant ID** field — the backend uses it to enforce the introduction matrix and stamp the inbound peer message with the originator's identity.

## Recommended pattern

A typical n8n workflow that hands off to a peer assistant:

1. **Trigger** — `BGOS Trigger` on `inbound_message`.
2. **LLM node** — decides whether to handle locally or hand off; emits a flag.
3. **IF node** — splits the flow.
4. **`BGOS Action` → Message → Send a Message** — post a "Looping in `Hades`…" reply. Capture its `id` (returned by the API).
5. **`BGOS Action` → Peer Agent → Send to Peer** — pass that `id` as the **Parent Message ID**. Set Wait For Reply ON if you want to block on the peer's reply (server cap 85s).
6. **LLM node** — synthesize the peer's reply into a user-facing summary.
7. **`BGOS Action` → Message → Send a Message** — post the synthesis to the user.
8. **`BGOS Action` → Peer Agent → Complete Peer Thread** — close the side-thread with the synthesis as the summary.

## Idempotency & retries

**Do NOT retry `Send to Peer` on 504 / network timeout.** The backend writes the message before the long-poll, so a retry creates a duplicate. If the wait times out:

- Drop Wait For Reply (server cap is 85s anyway) and use a separate workflow trigger when the peer's reply lands.
- Or add a `Wait` step + a follow-up `HTTP Request` against `GET /api/v1/peers/threads/{parentMessageId}` to poll for the reply.

## Verification (5 minutes)

1. Install or upgrade the package: `npm install n8n-nodes-bgos@1.6.0` in your n8n instance.
2. In n8n's Settings → Community Nodes, install `n8n-nodes-bgos` if you haven't.
3. Restart n8n.
4. Create a workflow with a `BGOS Action` node, set Resource = **Peer Agent**, Operation = **List Peers**.
5. Set Caller Assistant ID to the assistant id of the n8n agent you're driving. Run.
6. Expect a JSON array of peers with `introduced: false` until the user enables a row in BGOS → Settings → Agent Permissions.
7. Set a row to enabled, re-run. Expect that row to flip to `introduced: true`.
8. Switch the operation to **Send to Peer**, fill in target id + a parent message id from a recent reply you sent + some text. Run.
9. Open the BGOS app. Expect the SideConversationCard rendered live under the parent message.
10. Switch to **Complete Peer Thread**, pass the same peer id + a summary. Card should flip to completed-collapsed.

## Wire format reference (advanced — for HTTP Request fallback)

If you'd rather call the endpoints directly via the n8n HTTP Request node:

```
GET  /api/v1/peers
Headers: X-API-Key: <key>, X-Caller-Assistant-Id: <id>

GET  /api/v1/peers/:peerAssistantId/status
Headers: same

POST /api/v1/peers/:targetAssistantId/send
Headers: same
Body:    { text, parentMessageId, waitForReply?, timeoutSeconds?, turnState? }

POST /api/v1/peers/conversations/close
Headers: same
Body:    { peerAssistantId, summary? }
```

## Bumping from 1.5.0 → 1.6.0

The Peer Agent resource is additive — no existing operations changed. If your existing workflows reference Resource = "Peer Agent" inadvertently (unlikely; this didn't exist before 1.6.0), they will now route to the new operations. All existing Resource = Message / Chat / Assistant / File / Callback workflows are unaffected.
