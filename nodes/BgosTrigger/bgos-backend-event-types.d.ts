/**
 * BGOS backend event types (aligned with bgos-backend event.types.ts).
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

export interface BaseEvent {
  event_type: EventType;
  timestamp: string;
}

export interface MessageEvent extends BaseEvent {
  event_type: EventType.MESSAGE;
  message_id: string;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
  message: Record<string, unknown>;
  text: string;
}

export interface EditedMessageEvent extends BaseEvent {
  event_type: EventType.EDITED_MESSAGE;
  message_id: string;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
  message: Record<string, unknown>;
  text: string;
}

export interface VoiceMessageEvent extends BaseEvent {
  event_type: EventType.VOICE_MESSAGE;
  message_id: string;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
  message: Record<string, unknown>;
  voice_url?: string;
  duration?: number;
}

export interface NewChatEvent extends BaseEvent {
  event_type: EventType.NEW_CHAT;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
  chat_name: string;
}

export interface ChatRenamedEvent extends BaseEvent {
  event_type: EventType.CHAT_RENAMED;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
  old_name: string;
  new_name: string;
}

export interface NewAssistantEvent extends BaseEvent {
  event_type: EventType.NEW_ASSISTANT;
  assistant_id: string;
  chat_id?: string;
  user_id: string;
  assistant: Record<string, unknown>;
  assistant_name: string;
}

export interface VoiceStartedEvent extends BaseEvent {
  event_type: EventType.VOICE_STARTED;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
}

export interface VoiceEndedEvent extends BaseEvent {
  event_type: EventType.VOICE_ENDED;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
  duration: number;
}

export interface ReplyMessageEvent extends BaseEvent {
  event_type: EventType.REPLY_MESSAGE;
  message_id: string;
  reply_to_message_id: string;
  chat_id: string;
  user_id: string;
  assistant: Record<string, unknown>;
  chat: Record<string, unknown>;
  message: Record<string, unknown>;
  text: string;
}

export interface MessageDeletedEvent extends BaseEvent {
  event_type: EventType.MESSAGE_DELETED;
  message_id: string;
  chat_id: string;
  user_id: string;
  timestamp: string;
}

export interface ChatDeletedEvent extends BaseEvent {
  event_type: EventType.CHAT_DELETED;
  chat_id: string;
  user_id: string;
  assistant_id: string;
  timestamp: string;
}

export interface AssistantUpdatedEvent extends BaseEvent {
  event_type: EventType.ASSISTANT_UPDATED;
  assistant_id: string;
  user_id: string;
  assistant_name: string;
  timestamp: string;
}

export interface AssistantDeletedEvent extends BaseEvent {
  event_type: EventType.ASSISTANT_DELETED;
  assistant_id: string;
  user_id: string;
  timestamp: string;
}

export interface UserCreatedEvent extends BaseEvent {
  event_type: EventType.USER_CREATED;
  user_id: string;
  email: string;
  name: string;
  timestamp: string;
}

export interface UserUpdatedEvent extends BaseEvent {
  event_type: EventType.USER_UPDATED;
  user_id: string;
  email: string;
  name: string;
  timestamp: string;
}

export interface ButtonClickedEvent extends BaseEvent {
  event_type: EventType.BUTTON_CLICKED;
  message_id: string;
  option_id: string;
  chat_id: string;
  user_id: string;
  callback_data: string;
  button_text: string;
  timestamp: string;
  message?: Record<string, unknown>;
  options?: Record<string, unknown>[];
}

export type BGOSEvent =
  | MessageEvent
  | EditedMessageEvent
  | VoiceMessageEvent
  | NewChatEvent
  | ChatRenamedEvent
  | NewAssistantEvent
  | VoiceStartedEvent
  | VoiceEndedEvent
  | ReplyMessageEvent
  | MessageDeletedEvent
  | ChatDeletedEvent
  | AssistantUpdatedEvent
  | AssistantDeletedEvent
  | UserCreatedEvent
  | UserUpdatedEvent
  | ButtonClickedEvent;

export type BGOSTriggerPayload = BGOSEvent;
