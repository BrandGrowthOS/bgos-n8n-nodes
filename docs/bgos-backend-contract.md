## BGOS → n8n webhook contract

**FORWARDER_WEBHOOK_URL** is the URL where the BGOS backend sends events.
Typically, this is the webhook URL exposed by the **BGOS Trigger** node in n8n.

- **HTTP method**: `POST`
- **Content-Type**: `application/json`
- **Request body**: `BGOSTriggerPayload`

### Body type: `BGOSTriggerPayload`

- **`BGOSTriggerPayload`** is an alias for `BGOSEvent`.
- **`BGOSEvent`** is a union of all possible events (MessageEvent, EditedMessageEvent, VoiceMessageEvent, NewChatEvent, ChatRenamedEvent, NewAssistantEvent, VoiceStartedEvent, VoiceEndedEvent, ReplyMessageEvent, MessageDeletedEvent, ChatDeletedEvent, AssistantUpdatedEvent, AssistantDeletedEvent, UserCreatedEvent, UserUpdatedEvent, ButtonClickedEvent).

### Field `event_type`

Every event contains the **`event_type`** field. Use it to determine which interface to use.

---

## BGOS forwarder behavior

The forwarder service in bgos-backend:

1. Receives a `BGOSEvent` from the internal BGOS system.
2. Sends an HTTP `POST` to `FORWARDER_WEBHOOK_URL` with `Content-Type: application/json` and body: JSON serialization of the event.

On the BGOS Trigger node side: accept this JSON, use `event_type` to choose the proper event interface, and expose the relevant fields in the node output for the next workflow steps.
