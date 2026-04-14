# BGOS n8n Nodes — Pre-publish Test Checklist

Run every check below before submitting to the n8n community registry.
All curl commands target `https://api.brandgrowthos.ai`. Replace `YOUR_API_KEY` with a real key and `YOUR_N8N_WEBHOOK_URL` with the URL from your n8n trigger node.

---

## 0. Setup

### 0.1 Build the package
```bash
cd /Users/alinurdzjeenbekov/Desktop/projects/bgos-n8n-github-nodes
pnpm build
```
Expected: no TypeScript errors, `dist/` is populated with compiled JS + codex JSONs + SVG icon.

### 0.2 Install into n8n
```bash
cd ~/.n8n/custom
pnpm store prune
pnpm add link:/Users/alinurdzjeenbekov/Desktop/projects/bgos-n8n-github-nodes
```
Then restart n8n.

### 0.3 Verify nodes appear in n8n UI
- [ ] Search "BGOS" in the node picker → **BGOS** (action) appears
- [ ] Search "BGOS" in the node picker → **BGOS Action** appears
- [ ] Click **+** → search "BGOS" → expand the BGOS entry → **Triggers (N)** section shows all 17 event options
- [ ] BGOS icon (indigo chart logo) appears on all three nodes

### 0.4 Configure credentials
In n8n go to **Credentials → New → BGOS API**:
- [ ] **Base URL** pre-fills as `https://api.brandgrowthos.ai`
- [ ] Click **Test** → response shows `{ "service": "OK", "database": "OK" }`

---

## 1. BGOS Trigger — Webhook Lifecycle

### 1.1 Subscription registration (with API key set)
Create a workflow: `BGOS Trigger` node → any action node. Activate the workflow.

```bash
# Verify the subscription was registered on the backend
curl -s https://api.brandgrowthos.ai/api/v1/webhooks \
  -H "X-API-Key: YOUR_API_KEY" | jq .
```
- [ ] Response contains an entry with `webhookUrl` matching the n8n webhook URL
- [ ] `eventTypes` array matches the events selected in the node

### 1.2 Subscription cleanup on deactivation
Deactivate the workflow in n8n.

```bash
curl -s https://api.brandgrowthos.ai/api/v1/webhooks \
  -H "X-API-Key: YOUR_API_KEY" | jq .
```
- [ ] The subscription entry is gone (DELETE was called automatically)

### 1.3 Graceful degradation (no API key)
Create a trigger node with credentials left blank (no API key).
- [ ] Workflow still activates without error
- [ ] Events fired directly to the n8n webhook URL are still received and passed through

---

## 2. BGOS Trigger — All 17 Events

For each test: fire the curl command, check the n8n execution log shows the payload in the output JSON.

### 2.1 message
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "message",
    "timestamp": "2026-01-01T00:00:00Z",
    "user_id": "user_test",
    "chat_id": "1",
    "message_id": "100",
    "text": "Hello from test",
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "1", "title": "Test Chat" },
    "message": { "text": "Hello from test", "sender": "user" }
  }'
```
- [ ] Execution triggered, `event_type` = `"message"` in output

### 2.2 edited_message
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "edited_message",
    "timestamp": "2026-01-01T00:00:01Z",
    "user_id": "user_test",
    "chat_id": "1",
    "message_id": "100",
    "text": "Edited text",
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "1", "title": "Test Chat" },
    "message": { "text": "Edited text", "sender": "user" }
  }'
```
- [ ] Execution triggered, `event_type` = `"edited_message"` in output

### 2.3 voice_message
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "voice_message",
    "timestamp": "2026-01-01T00:00:02Z",
    "user_id": "user_test",
    "chat_id": "1",
    "message_id": "101",
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "1", "title": "Test Chat" },
    "message": { "sender": "user", "duration": 5 },
    "duration": 5
  }'
```
- [ ] Execution triggered, `event_type` = `"voice_message"` in output

### 2.4 new_chat
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "new_chat",
    "timestamp": "2026-01-01T00:00:03Z",
    "user_id": "user_test",
    "chat_id": "2",
    "chat_name": "New Test Chat",
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "2", "title": "New Test Chat" }
  }'
```
- [ ] Execution triggered, `event_type` = `"new_chat"` in output

### 2.5 chat_renamed
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "chat_renamed",
    "timestamp": "2026-01-01T00:00:04Z",
    "user_id": "user_test",
    "chat_id": "1",
    "old_name": "Test Chat",
    "new_name": "Renamed Chat",
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "1", "title": "Renamed Chat" }
  }'
```
- [ ] Execution triggered, `event_type` = `"chat_renamed"` in output

### 2.6 chat_deleted
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "chat_deleted",
    "timestamp": "2026-01-01T00:00:05Z",
    "user_id": "user_test",
    "chat_id": "1",
    "assistant_id": "1"
  }'
```
- [ ] Execution triggered, `event_type` = `"chat_deleted"` in output

### 2.7 new_assistant
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "new_assistant",
    "timestamp": "2026-01-01T00:00:06Z",
    "user_id": "user_test",
    "assistant_id": "2",
    "assistant_name": "New Bot",
    "assistant": { "id": "2", "name": "New Bot" }
  }'
```
- [ ] Execution triggered, `event_type` = `"new_assistant"` in output

### 2.8 assistant_updated
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "assistant_updated",
    "timestamp": "2026-01-01T00:00:07Z",
    "user_id": "user_test",
    "assistant_id": "1",
    "assistant_name": "Ava Updated"
  }'
```
- [ ] Execution triggered, `event_type` = `"assistant_updated"` in output

### 2.9 assistant_deleted
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "assistant_deleted",
    "timestamp": "2026-01-01T00:00:08Z",
    "user_id": "user_test",
    "assistant_id": "2"
  }'
```
- [ ] Execution triggered, `event_type` = `"assistant_deleted"` in output

### 2.10 voice_started
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "voice_started",
    "timestamp": "2026-01-01T00:00:09Z",
    "user_id": "user_test",
    "chat_id": "1",
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "1", "title": "Test Chat" }
  }'
```
- [ ] Execution triggered, `event_type` = `"voice_started"` in output

### 2.11 voice_ended
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "voice_ended",
    "timestamp": "2026-01-01T00:00:10Z",
    "user_id": "user_test",
    "chat_id": "1",
    "duration": 45,
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "1", "title": "Test Chat" }
  }'
```
- [ ] Execution triggered, `event_type` = `"voice_ended"` in output

### 2.12 reply_message
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "reply_message",
    "timestamp": "2026-01-01T00:00:11Z",
    "user_id": "user_test",
    "chat_id": "1",
    "message_id": "102",
    "reply_to_message_id": "100",
    "text": "Reply text",
    "assistant": { "id": "1", "name": "Ava" },
    "chat": { "id": "1", "title": "Test Chat" },
    "message": { "text": "Reply text", "sender": "user" }
  }'
```
- [ ] Execution triggered, `event_type` = `"reply_message"` in output

### 2.13 message_deleted
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "message_deleted",
    "timestamp": "2026-01-01T00:00:12Z",
    "user_id": "user_test",
    "chat_id": "1",
    "message_id": "100"
  }'
```
- [ ] Execution triggered, `event_type` = `"message_deleted"` in output

### 2.14 button_clicked
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "button_clicked",
    "timestamp": "2026-01-01T00:00:13Z",
    "user_id": "user_test",
    "chat_id": "1",
    "message_id": "100",
    "option_id": "5",
    "callback_data": "confirm_action",
    "button_text": "Confirm"
  }'
```
- [ ] Execution triggered, `event_type` = `"button_clicked"` in output
- [ ] `option_id`, `callback_data`, `button_text` all present in output

### 2.15 user_created
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "user_created",
    "timestamp": "2026-01-01T00:00:14Z",
    "user_id": "user_new",
    "email": "test@example.com",
    "name": "Test User"
  }'
```
- [ ] Execution triggered, `event_type` = `"user_created"` in output

### 2.16 user_updated
```bash
curl -s -X POST YOUR_N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "user_updated",
    "timestamp": "2026-01-01T00:00:15Z",
    "user_id": "user_test",
    "email": "updated@example.com",
    "name": "Updated User"
  }'
```
- [ ] Execution triggered, `event_type` = `"user_updated"` in output

### 2.17 Wildcard `*` — receives all event types
Change the trigger node Events to `*`. Fire any two different event types from the tests above.
- [ ] Both executions trigger without filtering

### 2.18 Event filtering — wrong event type is silently dropped
Set trigger to listen for `message` only. Fire a `new_chat` event.
- [ ] No execution triggered (silently dropped, no error)

---

## 3. BGOS Trigger — Rate Limiter

Fire 11 identical POST requests in rapid succession (within 1 second):
```bash
for i in $(seq 1 11); do
  curl -s -X POST YOUR_N8N_WEBHOOK_URL \
    -H "Content-Type: application/json" \
    -d '{"event_type":"message","user_id":"user_test","chat_id":"1","message_id":"1","text":"flood","assistant":{"id":"1","name":"Ava"},"chat":{"id":"1","title":"T"},"message":{"text":"flood","sender":"user"}}' &
done
wait
```
- [ ] At most 10 executions appear in the n8n execution log (11th is silently dropped)

---

## 4. BGOS Action — All 13 Operations

For each test: create a workflow with **BGOS Trigger** → **BGOS Action** (configured for the operation). Fire a trigger event, check n8n output JSON.

### 4.1 Send Message to Agent (`sendMessage`)
Trigger event: `message`. Set **Assistant Webhook URL** to a target agent webhook.
- [ ] Action output contains `{ "success": true }` or the response from the agent
- [ ] Agent webhook receives the forwarded payload

### 4.2 Send Message to BGOS (`sendMessageBackend`)
Trigger: any event with `chat_id` and `assistant_id`. Credentials must have Base URL set.
```
Operation: Send Message to BGOS
```
- [ ] Output: `{ "id": <number>, "chatId": ..., "text": ..., "sender": "assistant" }`
- [ ] Message appears in the BGOS app chat

### 4.3 Send Voice Message to BGOS (`sendVoiceMessageBackend`)
Input event must include `isAudioMessage: true`, `audioData` (base64), `audioMimeType`.
- [ ] Output: message object with `isAudioMessage: true`
- [ ] Audio message appears in the BGOS app

### 4.4 Send File to BGOS (`sendFileMessageBackend`)
Input event must include `files: [{ fileName, fileData, fileMimeType }]`.
- [ ] Output: message object with `hasAttachment: true`
- [ ] File attachment visible in the BGOS app

### 4.5 Send Code Artifact to BGOS (`sendCodeArtifactBackend`)
Input event must include `isCode: true`, `artifactCode: "print('hello')"`.
- [ ] Output: message object with `isCode: true`, `artifactCode` present

### 4.6 Send Article to BGOS (`sendArticleBackend`)
Input event must include `isArticle: true`, `articleText: "# My Article\n..."`.
- [ ] Output: message object with `isArticle: true`, `articleText` present

### 4.7 Report Callback Result (`reportCallbackResult`)
Trigger: `button_clicked` event with `message_id` and `option_id`.
Set **Callback Success** = true.
- [ ] Output: `{ "success": true }`
- [ ] Button in BGOS app stops spinning / shows resolved state

Test failure path: Set **Callback Success** = false, **Callback Error Message** = "Processing failed".
- [ ] Output: `{ "success": false }` (error reported upstream)

### 4.8 Create Assistant (`createAssistant`)
Trigger: `new_assistant` event. Credentials required.
- [ ] Output: new assistant object with `id` assigned
- [ ] Assistant appears in BGOS app sidebar

### 4.9 Update Assistant (`updateAssistant`)
Trigger: `assistant_updated` event with a valid `assistant_id`.
- [ ] Output: updated assistant object
- [ ] Changes reflected in BGOS app

### 4.10 Delete Assistant (`deleteAssistant`)
Trigger: `assistant_deleted` event with a valid `assistant_id`.
- [ ] Output: `{ "success": true }`
- [ ] Assistant removed from BGOS app

### 4.11 Rename Chat (`renameChat`)
Trigger: `chat_renamed` event with `chat_id` and `new_name`.
- [ ] Output: `{ "success": true }`
- [ ] Chat title updated in BGOS sidebar

### 4.12 Delete Chat (`deleteChat`)
Trigger: `chat_deleted` event with a valid `chat_id`.
- [ ] Output: `{ "success": true }`
- [ ] Chat removed from BGOS sidebar

### 4.13 Save Chat History (`saveChatHistory`)
Trigger: any event. Provide a `messages` array in the input.
- [ ] Output: array of saved message objects
- [ ] Messages stored in DB (verify via `GET /api/v1/chats/:chatId/messages`)

---

## 5. BGOS Action — Error Handling

### 5.1 Missing required fields
Trigger `sendMessage` with no `webhookUrl` and no assistant in the event data.
- [ ] Output: `{ "success": false, "error": "Webhook URL is required." }` (no workflow crash)

### 5.2 Missing credentials for backend operations
Remove credentials from `sendMessageBackend`.
- [ ] Output: `{ "success": false, "error": "BGOS API base URL is required..." }`

### 5.3 Wrong event type for typed operations
Connect `createAssistant` to a `message` event (not `new_assistant`).
- [ ] Output: `{ "success": false, "error": "Operation 'createAssistant' can only be used with NEW_ASSISTANT event..." }`

### 5.4 Backend returns 4xx
Point credentials Base URL to a valid server but use a non-existent `chat_id` for `deleteChat`.
- [ ] Error logged, output has `success: false` — workflow does not crash n8n

---

## 6. End-to-End — Core Workflow

This is the primary integration pattern. Build the full loop:

```
[BGOS Trigger]  (event: message)
      ↓
[BGOS Action]   (operation: Send Message to BGOS)
```

Steps:
1. Open the BGOS desktop app and send a text message in any chat
2. The backend fires a `message` event to the registered n8n webhook
3. n8n trigger fires and passes the event to the action node
4. Action node calls `POST /api/v1/send-message` with `sender: "assistant"`
5. The response message appears in the BGOS chat

- [ ] Message from n8n appears in the BGOS app chat within ~2 seconds
- [ ] `sender` = `"assistant"` in the app
- [ ] No duplicate messages in the app

---

## 7. End-to-End — Button Callback Loop

```
[BGOS Trigger]  (event: button_clicked)
      ↓
[BGOS Action]   (operation: reportCallbackResult, success: true)
```

Steps:
1. In BGOS app, click an interactive button on a message that has options
2. The `button_clicked` event fires to n8n
3. Action node calls `POST /api/v1/messages/callback-result`

- [ ] Button animation stops in the BGOS app
- [ ] `{ "success": true }` in n8n output
- [ ] `option_id` and `message_id` correctly forwarded from the trigger event

---

## 8. Package Metadata (pre-publish checks)

```bash
cd /Users/alinurdzjeenbekov/Desktop/projects/bgos-n8n-github-nodes
cat package.json | jq '{name, version, description, keywords, n8n}'
```

- [ ] `name` = `"n8n-nodes-bgos"` (must match n8n community naming convention)
- [ ] `version` is correct semver (e.g. `"1.0.0"`)
- [ ] `keywords` includes `"n8n-community-node-package"`
- [ ] `n8n.nodes` lists all three nodes: `BgosTrigger`, `Bgos`, `BGOSAction`
- [ ] `n8n.credentials` lists `BgosApi`
- [ ] License is `"MIT"`

### 8.1 Verify dist/ after build
```bash
ls dist/nodes/BgosTrigger/
ls dist/nodes/Bgos/
ls dist/nodes/BGOSAction/
ls dist/credentials/
```
- [ ] `BgosTrigger.node.js` present
- [ ] `BgosTrigger.node.json` (codex) present
- [ ] `bgos.png` present in each node folder
- [ ] `Bgos.node.js` + `Bgos.node.json` present
- [ ] `BGOSAction.node.js` + `BGOSAction.node.json` present
- [ ] `BgosApi.credentials.js` present in `dist/credentials/`

### 8.2 Verify credentials default URL in built output
```bash
grep "brandgrowthos" dist/credentials/BgosApi.credentials.js
```
- [ ] Output contains `https://api.brandgrowthos.ai` (not `localhost`)

---

## 9. Final Sign-off

- [ ] All tests in sections 1–8 passed
- [ ] No TypeScript compile errors (`pnpm build` clean)
- [ ] `pnpm pack` produces a `.tgz` that installs cleanly into a fresh n8n instance
- [ ] README.md is accurate and up to date
- [ ] `CHANGELOG.md` or version notes exist for the release version

**Ready to publish** → `pnpm publish --access public`
