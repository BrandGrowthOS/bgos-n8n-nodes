/**
 * Mock event data for testing BGOS Trigger node.
 */

export function getMockEventData(eventType: string): Record<string, unknown> {
  const mockEvents: Record<string, Record<string, unknown>> = {
    message: {
      event_type: 'message',
      message_id: 'mock_msg_123',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      text: 'This is a mock message for testing',
      timestamp: new Date().toISOString(),
    },
    edited_message: {
      event_type: 'edited_message',
      message_id: 'mock_msg_123',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      text: 'This is an edited mock message',
      timestamp: new Date().toISOString(),
    },
    voice_message: {
      event_type: 'voice_message',
      message_id: 'mock_voice_123',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      voice_url: 'https://example.com/voice.mp3',
      duration: 30,
      timestamp: new Date().toISOString(),
    },
    new_chat: {
      event_type: 'new_chat',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      chat_name: 'Mock Chat',
      timestamp: new Date().toISOString(),
    },
    chat_renamed: {
      event_type: 'chat_renamed',
      chat_id: 'mock_chat_456',
      old_name: 'Old Chat Name',
      new_name: 'New Chat Name',
      timestamp: new Date().toISOString(),
    },
    new_assistant: {
      event_type: 'new_assistant',
      assistant_id: 'mock_assistant_123',
      chat_id: 'mock_chat_456',
      assistant_name: 'Mock Assistant',
      timestamp: new Date().toISOString(),
    },
    voice_started: {
      event_type: 'voice_started',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      timestamp: new Date().toISOString(),
    },
    voice_ended: {
      event_type: 'voice_ended',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      duration: 120,
      timestamp: new Date().toISOString(),
    },
    button_clicked: {
      event_type: 'button_clicked',
      button_id: 'mock_button_123',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      timestamp: new Date().toISOString(),
    },
    reply_message: {
      event_type: 'reply_message',
      message_id: 'mock_msg_123',
      reply_to_message_id: 'mock_msg_456',
      chat_id: 'mock_chat_456',
      user_id: 'mock_user_789',
      text: 'This is a reply message',
      timestamp: new Date().toISOString(),
    },
  };
  return mockEvents[eventType] ?? mockEvents.message;
}
