import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../lib/api'
import { clampText, createId } from '../lib/utils'
import { ChatContext } from './contexts'
import { useAuth, usePreferences, useToast } from './hooks'

const CONVERSATIONS_KEY = 'nexus-ai-conversations'
const ACTIVE_KEY = 'nexus-ai-active-conversation'

function loadConversations(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadActiveConversation(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function makeConversation(title, messages = []) {
  const now = Date.now()
  return {
    id: createId(),
    remoteId: null,
    title,
    messages,
    favorite: false,
    needsHydration: false,
    remoteMessageCount: 0,
    createdAt: now,
    updatedAt: now,
  }
}

function toTime(value) {
  if (typeof value === 'number') return value
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? Date.now() : time
}

function historyMessageToLocal(message) {
  return {
    id: message.id ?? createId(),
    role: message.role,
    content: message.content,
    status: 'complete',
    feedback: null,
    createdAt: toTime(message.created_at),
  }
}

function makeMessage(role, content = '') {
  return {
    id: createId(),
    role,
    content,
    status: content ? 'complete' : 'streaming',
    feedback: null,
    createdAt: Date.now(),
  }
}

export function ChatProvider({ children }) {
  const { preferences } = usePreferences()
  const { showToast } = useToast()
  const { user } = useAuth()
  const userId = user?.id ?? 'anonymous'
  const conversationsKey = `${CONVERSATIONS_KEY}:${userId}`
  const activeKey = `${ACTIVE_KEY}:${userId}`
  const [conversations, setConversations] = useState(() => loadConversations(conversationsKey))
  const [activeConversationId, setActiveConversationId] = useState(() => loadActiveConversation(activeKey))
  const [isGenerating, setIsGenerating] = useState(false)
  const streamRef = useRef(null)
  const streamMessageRef = useRef(null)
  const remoteSyncRef = useRef(false)
  const hydratingRef = useRef(new Set())

  useEffect(() => {
    localStorage.setItem(conversationsKey, JSON.stringify(conversations))
  }, [conversations, conversationsKey])

  useEffect(() => {
    if (activeConversationId) {
      localStorage.setItem(activeKey, activeConversationId)
    } else {
      localStorage.removeItem(activeKey)
    }
  }, [activeConversationId, activeKey])

  useEffect(() => () => {
    if (streamRef.current?.timeout) clearTimeout(streamRef.current.timeout)
    streamRef.current?.abortController?.abort()
  }, [])

  useEffect(() => {
    if (remoteSyncRef.current) return
    remoteSyncRef.current = true

    api.listConversations()
      .then((remoteConversations) => {
        const remoteIds = new Set(remoteConversations.map((conversation) => conversation.id))
        setConversations((current) => {
          const merged = current.map((conversation) => (
            conversation.remoteId && !remoteIds.has(conversation.remoteId)
              ? { ...conversation, remoteId: null, needsHydration: false }
              : conversation
          ))

          remoteConversations.forEach((remote) => {
            const existingIndex = merged.findIndex((conversation) => conversation.remoteId === remote.id)
            if (existingIndex >= 0) {
              const existing = merged[existingIndex]
              merged[existingIndex] = {
                ...existing,
                title: existing.title === 'New conversation' ? remote.title : existing.title,
                remoteMessageCount: remote.message_count ?? existing.remoteMessageCount,
                updatedAt: Math.max(existing.updatedAt, toTime(remote.updated_at)),
              }
              return
            }

            merged.push({
              ...makeConversation(remote.title, []),
              remoteId: remote.id,
              createdAt: toTime(remote.created_at),
              updatedAt: toTime(remote.updated_at),
              remoteMessageCount: remote.message_count ?? 0,
              needsHydration: (remote.message_count ?? 0) > 0,
            })
          })

          return merged
        })
      })
      .catch(() => {})
  }, [])

  const patchConversation = useCallback((conversationId, updater) => {
    setConversations((current) => current.map((conversation) => (
      conversation.id === conversationId ? updater(conversation) : conversation
    )))
  }, [])

  const patchMessage = useCallback((conversationId, messageId, updater) => {
    patchConversation(conversationId, (conversation) => ({
      ...conversation,
      updatedAt: Date.now(),
      messages: conversation.messages.map((message) => (
        message.id === messageId ? updater(message) : message
      )),
    }))
  }, [patchConversation])

  const streamSearchMessage = useCallback((conversationId, messageId, prompt, { remoteId, mode } = {}) => {
    const streamId = createId()
    const abortController = new AbortController()

    streamRef.current = {
      id: streamId,
      conversationId,
      messageId,
      stopped: false,
      timeout: null,
      abortController,
    }
    setIsGenerating(true)

    const finish = () => {
      if (streamRef.current?.id !== streamId) return
      streamRef.current = null
      setIsGenerating(false)
      patchMessage(conversationId, messageId, (message) => ({
        ...message,
        status: 'complete',
      }))
    }

    const failResponse = (error) => {
      if (streamRef.current?.id !== streamId) return
      streamRef.current = null
      setIsGenerating(false)
      patchMessage(conversationId, messageId, (message) => ({
        ...message,
        content: `**Error:** ${error.message}\n\nPlease check that the backend and AI provider are running.`,
        status: 'complete',
        searchStatus: 'error',
      }))
      showToast(error.message, 'error')
    }

    api.searchStream(
      {
        message: prompt,
        conversation_id: remoteId || undefined,
        mode,
        response_style: preferences.responseStyle,
      },
      {
        signal: abortController.signal,
        onStatus: (status) => patchMessage(conversationId, messageId, (message) => ({ ...message, searchStatus: status })),
        onDelta: (delta) => patchMessage(conversationId, messageId, (message) => ({
          ...message,
          content: `${message.content}${delta}`,
          status: 'streaming',
          searchStatus: 'generating',
        })),
      },
    )
      .then((data) => {
        if (streamRef.current?.id !== streamId || streamRef.current?.stopped) return
        if (data?.conversation_id && data.conversation_id !== remoteId) {
          patchConversation(conversationId, (conversation) => ({
            ...conversation,
            remoteId: data.conversation_id,
            updatedAt: Date.now(),
          }))
        }
        patchMessage(conversationId, messageId, (message) => ({
          ...message,
          content: data?.answer ?? message.content,
          sources: data?.sources ?? [],
          searchMode: mode,
          searchStatus: 'complete',
          searchId: data?.search_id ?? null,
        }))
        finish()
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        failResponse(error)
      })
  }, [patchConversation, patchMessage, preferences.responseStyle, showToast])

  const researchMessage = useCallback((conversationId, messageId, prompt, { remoteId, mode } = {}) => {
    const streamId = createId()
    const abortController = new AbortController()

    streamRef.current = {
      id: streamId,
      conversationId,
      messageId,
      stopped: false,
      timeout: null,
      abortController,
      researchTaskId: null,
    }
    setIsGenerating(true)

    const finish = () => {
      if (streamRef.current?.id !== streamId) return
      streamRef.current = null
      setIsGenerating(false)
      patchMessage(conversationId, messageId, (message) => ({ ...message, status: 'complete' }))
    }

    const failResponse = (error) => {
      if (streamRef.current?.id !== streamId) return
      streamRef.current = null
      setIsGenerating(false)
      patchMessage(conversationId, messageId, (message) => ({
        ...message,
        content: `**Research error:** ${error.message}`,
        status: 'complete',
        searchStatus: 'error',
      }))
      showToast(error.message, 'error')
    }

    const poll = async (taskId) => {
      try {
        const task = await api.getResearchTask(taskId)
        if (streamRef.current?.id !== streamId || streamRef.current?.stopped) return
        const done = ['completed', 'failed', 'cancelled'].includes(task.status)
        patchMessage(conversationId, messageId, (message) => ({
          ...message,
          research: {
            taskId: task.id,
            title: task.title,
            status: task.status,
            progress: task.progress,
            currentStage: task.current_stage,
            sourceCount: task.source_count,
          },
          searchMode: 'research',
          searchStatus: task.status === 'completed' ? 'complete' : task.status === 'failed' ? 'error' : task.current_stage || 'running',
          status: done ? 'complete' : 'streaming',
          ...(task.status === 'completed' ? { content: task.report || message.content, sources: task.sources || [] } : {}),
          ...(task.status === 'failed' ? { content: `**Research failed:** ${task.error || 'Unknown error'}` } : {}),
          ...(task.status === 'cancelled' ? { content: message.content || '**Research cancelled.**' } : {}),
        }))
        if (task.status === 'completed') {
          finish()
          return
        }
        if (done) {
          finish()
          return
        }
        streamRef.current.timeout = window.setTimeout(() => poll(taskId), 2000)
      } catch (error) {
        if (error?.name === 'AbortError') return
        failResponse(error)
      }
    }

    api.startResearch({
      message: prompt,
      mode: mode === 'deep' ? 'deep' : mode === 'quick' ? 'quick' : 'standard',
      conversation_id: remoteId || undefined,
    })
      .then((task) => {
        if (streamRef.current?.id !== streamId || streamRef.current?.stopped) return
        streamRef.current.researchTaskId = task.id
        patchMessage(conversationId, messageId, (message) => ({
          ...message,
          research: { taskId: task.id, title: task.title, status: task.status, progress: task.progress, currentStage: task.current_stage, sourceCount: task.source_count },
          searchMode: 'research',
          searchStatus: 'planning',
          status: 'streaming',
        }))
        poll(task.id)
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return
        failResponse(error)
      })
  }, [patchMessage, showToast])

  const streamMessage = useCallback((conversationId, messageId, prompt, { remoteId, regenerate = false, retried = false } = {}) => {
    const searchMode = preferences.searchMode || 'normal'
    if (!regenerate && searchMode === 'research') {
      researchMessage(conversationId, messageId, prompt, { remoteId, mode: 'standard' })
      return
    }
    if (!regenerate && searchMode !== 'normal') {
      streamSearchMessage(conversationId, messageId, prompt, { remoteId, mode: searchMode })
      return
    }

    const streamId = createId()
    const abortController = new AbortController()

    streamRef.current = {
      id: streamId,
      conversationId,
      messageId,
      stopped: false,
      timeout: null,
      abortController,
    }
    setIsGenerating(true)

    const finish = () => {
      if (streamRef.current?.id !== streamId) return
      streamRef.current = null
      setIsGenerating(false)
      patchMessage(conversationId, messageId, (message) => ({
        ...message,
        status: 'complete',
      }))
    }

    const animateResponse = (fullResponse) => {
      const tokens = fullResponse.match(/\S+\s*|\n+/g) ?? [fullResponse]
      const tokensPerTick = fullResponse.length > 1200 ? 5 : 3
      let index = 0

      const tick = () => {
        const stream = streamRef.current
        if (!stream || stream.id !== streamId || stream.stopped) return

        const chunk = tokens.slice(index, index + tokensPerTick).join('')
        index += tokensPerTick

        patchMessage(conversationId, messageId, (message) => ({
          ...message,
          content: `${message.content}${chunk}`,
          status: index >= tokens.length ? 'complete' : 'streaming',
        }))

        if (index >= tokens.length) {
          window.setTimeout(finish, 80)
          return
        }

        stream.timeout = window.setTimeout(tick, 22)
      }

      window.setTimeout(tick, 260)
    }

    const failResponse = (error) => {
      if (streamRef.current?.id !== streamId) return
      streamRef.current = null
      setIsGenerating(false)
      patchMessage(conversationId, messageId, (message) => ({
        ...message,
        content: `**Error:** ${error.message}\n\nPlease check that the backend and AI provider are running.`,
        status: 'complete',
      }))
      showToast(error.message, 'error')
    }

    api.sendMessage(
      {
        message: prompt,
        conversation_id: remoteId || undefined,
        response_style: preferences.responseStyle,
        regenerate,
      },
      abortController.signal,
    )
      .then((data) => {
        if (streamRef.current?.id !== streamId || streamRef.current?.stopped) return
        if (data.conversation_id && data.conversation_id !== remoteId) {
          patchConversation(conversationId, (conversation) => ({
            ...conversation,
            remoteId: data.conversation_id,
            updatedAt: Date.now(),
          }))
        }
        animateResponse(data.message)
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return

        const missingConversation = /conversation not found/i.test(error.message)
        if (missingConversation && remoteId) {
          patchConversation(conversationId, (conversation) => ({
            ...conversation,
            remoteId: null,
            remoteMessageCount: 0,
          }))
        }

        if (!retried && remoteId && missingConversation && !regenerate) {
          streamMessageRef.current?.(conversationId, messageId, prompt, { regenerate: false, retried: true })
          return
        }

        failResponse(error)
      })
  }, [patchConversation, patchMessage, preferences.responseStyle, preferences.searchMode, showToast, streamSearchMessage, researchMessage])

  useEffect(() => {
    streamMessageRef.current = streamMessage
  }, [streamMessage])

  const stopGeneration = useCallback(() => {
    const stream = streamRef.current
    if (!stream) return

    if (stream.timeout) clearTimeout(stream.timeout)
    stream.stopped = true
    stream.abortController?.abort()
    if (stream.researchTaskId) {
      api.cancelResearchTask(stream.researchTaskId).catch(() => {})
    }
    streamRef.current = null
    setIsGenerating(false)
    patchMessage(stream.conversationId, stream.messageId, (message) => ({
      ...message,
      status: 'complete',
    }))
  }, [patchMessage])

  const sendMessage = useCallback((text) => {
    const prompt = text.trim()
    if (!prompt || streamRef.current) return false

    const userMessage = makeMessage('user', prompt)
    const assistantMessage = makeMessage('assistant')
    const existingConversation = activeConversationId
      ? conversations.find((conversation) => conversation.id === activeConversationId)
      : null

    let targetConversationId = existingConversation?.id
    let nextConversations

    if (existingConversation) {
      nextConversations = conversations.map((conversation) => (
        conversation.id === existingConversation.id
          ? {
              ...conversation,
              title: conversation.messages.length === 0 ? clampText(prompt) : conversation.title,
              updatedAt: Date.now(),
              messages: [...conversation.messages, userMessage, assistantMessage],
            }
          : conversation
      ))
    } else {
      targetConversationId = createId()
      const conversation = {
        ...makeConversation(clampText(prompt), [userMessage, assistantMessage]),
        id: targetConversationId,
      }
      nextConversations = [conversation, ...conversations]
    }

    setConversations(nextConversations)
    setActiveConversationId(targetConversationId)
    streamMessage(targetConversationId, assistantMessage.id, prompt, {
      remoteId: existingConversation?.remoteId,
    })
    return true
  }, [activeConversationId, conversations, streamMessage])

  const regenerateResponse = useCallback(() => {
    const conversation = conversations.find((item) => item.id === activeConversationId)
    if (!conversation || streamRef.current) return false

    const assistantIndex = [...conversation.messages].map((message, index) => ({ message, index }))
      .reverse()
      .find(({ message }) => message.role === 'assistant')?.index

    if (assistantIndex === undefined) return false

    const prompt = [...conversation.messages.slice(0, assistantIndex)]
      .reverse()
      .find((message) => message.role === 'user')?.content

    if (!prompt) return false
    if (!conversation.remoteId) {
      showToast('This conversation is not synced with the backend yet.', 'info')
      return false
    }

    const assistantMessage = conversation.messages[assistantIndex]
    patchMessage(conversation.id, assistantMessage.id, (message) => ({
      ...message,
      content: '',
      status: 'streaming',
      feedback: null,
    }))
    streamMessage(conversation.id, assistantMessage.id, prompt, {
      remoteId: conversation.remoteId,
      regenerate: true,
    })
    return true
  }, [activeConversationId, conversations, patchMessage, streamMessage, showToast])

  const setMessageFeedback = useCallback((messageId, feedback) => {
    if (!activeConversationId) return
    patchMessage(activeConversationId, messageId, (message) => ({
      ...message,
      feedback: message.feedback === feedback ? null : feedback,
    }))
  }, [activeConversationId, patchMessage])

  const clearConversation = useCallback((conversationId = activeConversationId) => {
    if (!conversationId) return
    if (streamRef.current?.conversationId === conversationId) stopGeneration()

    const conversation = conversations.find((item) => item.id === conversationId)
    if (conversation?.remoteId) {
      api.deleteConversation(conversation.remoteId).catch(() => {
        showToast('Local chat cleared, but backend history could not be deleted.', 'error')
      })
    }

    patchConversation(conversationId, (item) => ({
      ...item,
      title: 'New conversation',
      remoteId: null,
      remoteMessageCount: 0,
      messages: [],
      updatedAt: Date.now(),
    }))
  }, [activeConversationId, conversations, patchConversation, showToast, stopGeneration])

  const deleteConversation = useCallback((conversationId) => {
    if (streamRef.current?.conversationId === conversationId) stopGeneration()

    const conversation = conversations.find((item) => item.id === conversationId)
    if (conversation?.remoteId) {
      api.deleteConversation(conversation.remoteId).catch(() => {
        showToast('Conversation removed locally, but backend history could not be deleted.', 'error')
      })
    }

    setConversations((current) => current.filter((conversation) => conversation.id !== conversationId))
    if (activeConversationId === conversationId) setActiveConversationId(null)
  }, [activeConversationId, conversations, showToast, stopGeneration])

  const toggleFavorite = useCallback((conversationId) => {
    patchConversation(conversationId, (conversation) => ({
      ...conversation,
      favorite: !conversation.favorite,
      updatedAt: Date.now(),
    }))
  }, [patchConversation])

  const renameConversation = useCallback((conversationId, title) => {
    const cleanTitle = title.trim()
    if (!cleanTitle) return

    const conversation = conversations.find((item) => item.id === conversationId)
    patchConversation(conversationId, (item) => ({
      ...item,
      title: clampText(cleanTitle, 120),
      updatedAt: Date.now(),
    }))

    if (conversation?.remoteId) {
      api.renameConversation(conversation.remoteId, cleanTitle).catch(() => {
        showToast('Conversation renamed locally, but backend sync failed.', 'error')
      })
    }
  }, [conversations, patchConversation, showToast])

  const hydrateConversation = useCallback((conversationId) => {
    const conversation = conversations.find((item) => item.id === conversationId)
    if (!conversation?.remoteId || !conversation.needsHydration || hydratingRef.current.has(conversationId)) return

    hydratingRef.current.add(conversationId)
    patchConversation(conversationId, (item) => ({ ...item, needsHydration: false }))

    api.getHistory(conversation.remoteId)
      .then((data) => {
        const messages = (data.messages ?? []).map(historyMessageToLocal)
        patchConversation(conversationId, (item) => ({
          ...item,
          messages,
          updatedAt: Math.max(item.updatedAt, ...messages.map((message) => message.createdAt), Date.now()),
        }))
      })
      .catch((error) => {
        if (/not found/i.test(error.message)) {
          patchConversation(conversationId, (item) => ({ ...item, remoteId: null, messages: [] }))
        }
      })
      .finally(() => {
        hydratingRef.current.delete(conversationId)
      })
  }, [conversations, patchConversation])

  const selectConversation = useCallback((conversationId) => {
    if (conversationId === activeConversationId) return
    setActiveConversationId(conversationId)
    hydrateConversation(conversationId)
  }, [activeConversationId, hydrateConversation])

  const createNewChat = useCallback(() => {
    setActiveConversationId(null)
  }, [])

  const sortedConversations = useMemo(() => (
    [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
  ), [conversations])

  const favoriteConversations = useMemo(() => (
    sortedConversations.filter((conversation) => conversation.favorite)
  ), [sortedConversations])

  const activeConversation = useMemo(() => (
    conversations.find((conversation) => conversation.id === activeConversationId) ?? null
  ), [activeConversationId, conversations])

  useEffect(() => {
    if (activeConversation?.remoteId && activeConversation.needsHydration) {
      hydrateConversation(activeConversation.id)
    }
  }, [activeConversation?.id, activeConversation?.remoteId, activeConversation?.needsHydration, hydrateConversation])

  const value = useMemo(() => ({
    conversations: sortedConversations,
    favoriteConversations,
    activeConversation,
    activeConversationId,
    isGenerating,
    sendMessage,
    regenerateResponse,
    stopGeneration,
    setMessageFeedback,
    selectConversation,
    createNewChat,
    clearConversation,
    deleteConversation,
    toggleFavorite,
    renameConversation,
  }), [
    sortedConversations,
    favoriteConversations,
    activeConversation,
    activeConversationId,
    isGenerating,
    sendMessage,
    regenerateResponse,
    stopGeneration,
    setMessageFeedback,
    selectConversation,
    createNewChat,
    clearConversation,
    deleteConversation,
    toggleFavorite,
    renameConversation,
  ])

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}
