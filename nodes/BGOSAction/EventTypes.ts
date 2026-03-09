/**
 * Event types — aligned with bgos-backend EventType (event.types.ts)
 */
export enum EventType {
  MESSAGE = 'message',
  EDITED_MESSAGE = 'edited_message',
  VOICE_MESSAGE = 'voice_message',
  NEW_CHAT = 'new_chat',
  CHAT_RENAMED = 'chat_renamed',
  NEW_ASSISTANT = 'new_assistant',
  VOICE_STARTED = 'voice_started',
  VOICE_ENDED = 'voice_ended',
  REPLY_MESSAGE = 'reply_message',
  MESSAGE_DELETED = 'message_deleted',
  CHAT_DELETED = 'chat_deleted',
  ASSISTANT_UPDATED = 'assistant_updated',
  ASSISTANT_DELETED = 'assistant_deleted',
  USER_CREATED = 'user_created',
  USER_UPDATED = 'user_updated',
  BUTTON_CLICKED = 'button_clicked',
}
