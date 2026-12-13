import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { MessagesView } from './MessagesView';
import { useState } from 'react';
import { api } from '../../api';

export const MessagesViewWrapper = () => {
  const { 
    profile,
    conversations,
    activeConversation,
    messages,
    newMessage,
    setActiveConversation,
    setNewMessage,
    sendMessage,
    setShowNewChatModal,
    fetchConversations
  } = useApp();
  const [assistantMessages, setAssistantMessages] = useState<{ question: string; answer: string }[]>([]);
  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState('');

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  if (!profile) return null;

  return (
    <MessagesView 
      profile={profile}
      conversations={conversations}
      activeConversation={activeConversation}
      messages={messages}
      newMessage={newMessage}
      setActiveConversation={setActiveConversation}
      setNewMessage={setNewMessage}
      sendMessage={sendMessage}
      setShowNewChatModal={setShowNewChatModal}
      assistantMessages={assistantMessages}
      assistantQuestion={assistantQuestion}
      setAssistantQuestion={setAssistantQuestion}
      assistantLoading={assistantLoading}
      assistantError={assistantError}
      askAssistant={async (presetQuestion?: string) => {
        const question = (presetQuestion ?? assistantQuestion).trim();
        if (!question || assistantLoading) return;
        setAssistantLoading(true);
        setAssistantError('');
        if (!presetQuestion) setAssistantQuestion('');
        try {
          const result = await api.post<{ answer: string }>('/api/admin/assistant', { question });
          setAssistantMessages((current) => [...current, { question, answer: result.answer }]);
        } catch (error) {
          setAssistantQuestion(question);
          setAssistantError(error instanceof Error ? error.message : 'Мэдээлэл авахад алдаа гарлаа.');
        } finally {
          setAssistantLoading(false);
        }
      }}
    />
  );
};
