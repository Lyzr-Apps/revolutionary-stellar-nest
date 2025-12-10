'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Menu, X, Plus, Settings, Send } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet'

interface Message {
  id: string
  content: string
  sender: 'user' | 'assistant'
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  timestamp: Date
}

export default function HomePage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)
  const agentId = '6939a7ee918f0918e0025f2a'

  const currentConversation = conversations.find(c => c.id === currentConversationId)

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  // Load conversation messages
  useEffect(() => {
    if (currentConversationId) {
      const conv = conversations.find(c => c.id === currentConversationId)
      if (conv) {
        setMessages(conv.messages)
      }
    }
  }, [currentConversationId, conversations])

  const createNewConversation = () => {
    const newId = Date.now().toString()
    const newConversation: Conversation = {
      id: newId,
      title: 'New Conversation',
      messages: [],
      timestamp: new Date(),
    }
    setConversations(prev => [newConversation, ...prev])
    setCurrentConversationId(newId)
    setMessages([])
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!input.trim()) return
    if (!currentConversationId) {
      createNewConversation()
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input,
      sender: 'user',
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          agent_id: agentId,
          session_id: currentConversationId,
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        const assistantResponse = typeof data.response === 'string'
          ? data.response
          : (data.response?.result ?? data.response?.response ?? data.raw_response ?? 'No response generated')

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: assistantResponse,
          sender: 'assistant',
          timestamp: new Date(),
        }

        setMessages(prev => [...prev, assistantMessage])

        // Update conversation title from first user message
        setConversations(prev => prev.map(conv => {
          if (conv.id === currentConversationId && conv.title === 'New Conversation') {
            return {
              ...conv,
              title: input.slice(0, 30) + (input.length > 30 ? '...' : ''),
              messages: [...conv.messages, userMessage, assistantMessage]
            }
          }
          if (conv.id === currentConversationId) {
            return {
              ...conv,
              messages: [...conv.messages, userMessage, assistantMessage]
            }
          }
          return conv
        }))
      }
    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: 'Sorry, there was an error processing your message. Please try again.',
        sender: 'assistant',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleNewChat = (e: React.MouseEvent) => {
    e.preventDefault()
    createNewConversation()
    setSidebarOpen(false)
  }

  const selectConversation = (id: string) => {
    setCurrentConversationId(id)
    setSidebarOpen(false)
  }

  const suggestedPrompts = [
    'What can you help me with?',
    'Tell me an interesting fact',
    'How can I be more productive?',
    'Explain machine learning to me',
  ]

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 left-4 md:hidden z-40"
          >
            <Menu className="h-6 w-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <div className="h-full flex flex-col bg-gray-50">
            {/* Sidebar Header */}
            <div className="p-4 border-b">
              <Button
                onClick={handleNewChat}
                className="w-full bg-gray-900 hover:bg-gray-800 text-white rounded-lg flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                New Chat
              </Button>
            </div>

            {/* Conversation History */}
            <ScrollArea className="flex-1 border-r">
              <div className="p-3 space-y-2">
                {conversations.length === 0 ? (
                  <div className="text-sm text-gray-500 py-8 text-center">
                    No conversations yet
                  </div>
                ) : (
                  conversations.map(conv => (
                    <button
                      key={conv.id}
                      onClick={() => selectConversation(conv.id)}
                      className={`w-full text-left p-3 rounded-lg transition-colors text-sm ${
                        currentConversationId === conv.id
                          ? 'bg-gray-200 text-gray-900 font-medium'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="font-medium truncate">{conv.title}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {conv.messages.length} messages
                      </div>
                    </button>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:w-64 bg-gray-50 border-r flex-col">
        {/* Sidebar Header */}
        <div className="p-4 border-b">
          <Button
            onClick={handleNewChat}
            className="w-full bg-gray-900 hover:bg-gray-800 text-white rounded-lg flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
        </div>

        {/* Conversation History */}
        <ScrollArea className="flex-1">
          <div className="p-3 space-y-2">
            {conversations.length === 0 ? (
              <div className="text-sm text-gray-500 py-8 text-center">
                No conversations yet
              </div>
            ) : (
              conversations.map(conv => (
                <button
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={`w-full text-left p-3 rounded-lg transition-colors text-sm ${
                    currentConversationId === conv.id
                      ? 'bg-gray-200 text-gray-900 font-medium'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="font-medium truncate">{conv.title}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {conv.messages.length} messages
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Header */}
        <div className="border-b bg-white px-6 py-4 flex items-center justify-between md:ml-0 ml-12">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Chat Assistant</h1>
            <p className="text-sm text-gray-500">Powered by GPT-4</p>
          </div>
          <Button variant="ghost" size="icon">
            <Settings className="h-5 w-5 text-gray-600" />
          </Button>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 px-6 py-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center pb-32">
              <div className="mb-8">
                <div className="text-4xl mb-4">Hello</div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  How can I help you today?
                </h2>
                <p className="text-gray-500 max-w-md">
                  Ask me anything or choose a suggestion below to get started
                </p>
              </div>

              {/* Suggested Prompts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
                {suggestedPrompts.map((prompt, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (!currentConversationId) {
                        createNewConversation()
                      }
                      setInput(prompt)
                    }}
                    className="p-4 border border-gray-200 rounded-lg text-left hover:bg-gray-50 transition-colors text-sm text-gray-700 font-medium"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 pb-32">
              {messages.map((msg, index) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-xl lg:max-w-2xl rounded-lg px-4 py-3 ${
                      msg.sender === 'user'
                        ? 'bg-gray-900 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                    <p className={`text-xs mt-2 ${
                      msg.sender === 'user' ? 'text-gray-300' : 'text-gray-500'
                    }`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 text-gray-900 rounded-lg px-4 py-3">
                    <div className="flex gap-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={scrollRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t bg-white px-6 py-4">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              disabled={!currentConversationId && messages.length === 0 && !input}
              className="flex-1 rounded-lg border-gray-300 focus:border-gray-900 focus:ring-gray-900"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !loading) {
                  handleSendMessage(e as unknown as React.FormEvent)
                }
              }}
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-gray-900 hover:bg-gray-800 text-white rounded-lg"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <p className="text-xs text-gray-500 mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}
