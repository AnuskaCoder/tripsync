import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, Send, Loader2, Sparkles, Lightbulb, TrendingDown, AlertTriangle, X, Copy, ThumbsUp, ThumbsDown, RefreshCw, Settings, Plus, CheckCircle, History } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { formatCurrency, cn } from '@/utils/cn';
import { aiApi } from '@/services/aiApi';
import type { AiRecommendation, AiConversation, AiMessage } from '@/types';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button } from '@/components/ui';

type ApiErrorLike = { response?: { data?: { message?: string } }; message?: string };

const quickActions = [
  { label: 'Daily budget status', icon: TrendingDown },
  { label: 'Who owes what?', icon: Lightbulb },
  { label: 'Optimize tomorrow', icon: Lightbulb },
  { label: 'Smart savings tips', icon: Sparkles },
];

const recommendationTypeIcons: Record<string, React.ReactNode> = {
  SAVINGS: <TrendingDown className="h-5 w-5 text-green-600" />,
  OPTIMIZATION: <Lightbulb className="h-5 w-5 text-yellow-600" />,
  EXPERIENCE: <Sparkles className="h-5 w-5 text-purple-600" />,
  REMINDER: <AlertTriangle className="h-5 w-5 text-orange-600" />,
};

const recommendationTypeColors: Record<string, string> = {
  SAVINGS: 'bg-green-50 border-green-200',
  OPTIMIZATION: 'bg-yellow-50 border-yellow-200',
  EXPERIENCE: 'bg-purple-50 border-purple-200',
  REMINDER: 'bg-orange-50 border-orange-200',
};

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  type?: 'text' | 'recommendation' | 'savings' | 'optimization';
  data?: unknown;
}

export function TripAICopilotPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(true);
  const [showItinerary, setShowItinerary] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Fetch recommendations
  const { data: recommendations, isLoading: recsLoading } = useQuery({
    queryKey: ['ai', 'recommendations', tripId],
    queryFn: () => aiApi.getRecommendations(tripId!),
    enabled: !!tripId,
  });

  // Fetch conversations
  const { data: conversations } = useQuery({
    queryKey: ['ai', 'conversations', tripId],
    queryFn: () => aiApi.getConversations(tripId!),
    enabled: !!tripId,
  });

  // Fetch active itinerary
  const { data: activeItinerary } = useQuery({
    queryKey: ['ai', 'itinerary', 'active', tripId],
    queryFn: () => aiApi.getActiveItinerary(tripId!),
    enabled: !!tripId,
  });

  // Chat mutation
  const chatMutation = useMutation({
    mutationFn: ({ message, conversationId }: { message: string; conversationId?: string }) =>
      aiApi.chat(tripId!, message, conversationId),
    onSuccess: (response) => {
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: response.response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      setActiveConversationId(response.conversationId);
      setIsLoading(false);
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to send message');
      setIsLoading(false);
    },
  });

  // Generate recommendations mutation
  const generateRecsMutation = useMutation({
    mutationFn: () => aiApi.generateRecommendations(tripId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'recommendations', tripId] });
      toast.success('Recommendations generated');
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to generate recommendations');
    },
  });

  // Apply recommendation mutation
  const applyRecMutation = useMutation({
    mutationFn: (recommendationId: string) => aiApi.applyRecommendation(tripId!, recommendationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'recommendations', tripId] });
      toast.success('Recommendation applied');
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to apply recommendation');
    },
  });

  // Dismiss recommendation mutation
  const dismissRecMutation = useMutation({
    mutationFn: (recommendationId: string) => aiApi.dismissRecommendation(tripId!, recommendationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'recommendations', tripId] });
      toast.success('Recommendation dismissed');
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to dismiss recommendation');
    },
  });

  // Generate itinerary mutation
  const generateItineraryMutation = useMutation({
    mutationFn: (data: { baseItineraryId?: string; provider?: string; model?: string }) =>
      aiApi.generateItinerary(tripId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'itinerary', 'active', tripId] });
      queryClient.invalidateQueries({ queryKey: ['ai', 'itinerary', tripId] });
      toast.success('Itinerary generated');
      setShowItinerary(false);
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to generate itinerary');
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    chatMutation.mutate({ message: currentInput, conversationId: activeConversationId || undefined });
  };

  const handleQuickAction = (label: string) => {
    if (isLoading) return;
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: label,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    chatMutation.mutate({ message: label, conversationId: activeConversationId || undefined });
  };

  const handleNewConversation = () => {
    setMessages([]);
    setActiveConversationId(null);
  };

  const handleLoadConversation = (conversation: AiConversation) => {
    try {
      const history: AiMessage[] = typeof conversation.messagesJson === 'string'
        ? JSON.parse(conversation.messagesJson) as AiMessage[]
        : conversation.messagesJson;
      const loadedMessages = history.map((msg, idx): Message => ({
        id: `${conversation.id}-${idx}`,
        role: msg.role,
        content: msg.content,
        timestamp: new Date(msg.timestamp),
      }));
      setMessages(loadedMessages);
      setActiveConversationId(conversation.id);
      setShowHistory(false);
    } catch {
      toast.error('Failed to load conversation');
    }
  };

  const handleApplyRecommendation = (rec: AiRecommendation) => {
    applyRecMutation.mutate(rec.id);
  };

  const handleDismissRecommendation = (rec: AiRecommendation) => {
    dismissRecMutation.mutate(rec.id);
  };

  const handleGenerateItinerary = () => {
    generateItineraryMutation.mutate({});
  };

  if (!tripId) {
    return <div className="p-4 text-red-600">No trip ID provided</div>;
  }

  return (
    <div className="flex h-[calc(100vh-200px)] flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border-b border-navy-200 bg-white">
        <div>
          <h1 className="text-xl font-bold text-navy-900 flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary-600" aria-hidden="true" />
            AI Travel Copilot
          </h1>
          <p className="text-sm text-navy-600">Your intelligent travel assistant</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={handleNewConversation} aria-label="New conversation">
            <Plus className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleGenerateItinerary} disabled={generateItineraryMutation.isPending} aria-label="Generate itinerary">
            <Sparkles className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowHistory(true)} aria-label="Conversation history">
            <History className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => generateRecsMutation.mutate()} disabled={generateRecsMutation.isPending} aria-label="Generate recommendations">
            <RefreshCw className={cn('h-5 w-5', generateRecsMutation.isPending && 'animate-spin')} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowItinerary(!showItinerary)} aria-label={showItinerary ? 'Hide itinerary' : 'Show itinerary'}>
            {showItinerary ? <X className="h-5 w-5" /> : <Settings className="h-5 w-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowRecommendations(!showRecommendations)} aria-pressed={showRecommendations} aria-label="Toggle recommendations">
            <Sparkles className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Area */}
        <div className={cn('flex-1 flex flex-col min-w-0', showRecommendations ? 'lg:w-2/3' : '')}>
          <div className="flex-1 overflow-y-auto p-4 space-y-4" role="log" aria-live="polite">
            {messages.length === 0 && !isLoading && (
              <div className="text-center py-12 text-navy-500">
                <Bot className="mx-auto h-12 w-12 text-primary-600/50 mb-4" aria-hidden="true" />
                <h3 className="text-lg font-medium text-navy-900 mb-2">Start a conversation</h3>
                <p className="text-sm mb-4">Ask me about budgets, itineraries, savings, or anything trip-related!</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {quickActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <Button key={action.label} variant="outline" size="sm" onClick={() => handleQuickAction(action.label)}>
                        <Icon className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                        {action.label}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div key={message.id} className={cn('flex gap-3 max-w-[85%]', message.role === 'user' ? 'ml-auto flex-row-reverse' : '')}>
                <div className={cn('flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center', message.role === 'user' ? 'bg-primary-600' : 'bg-primary-100')}>
                  {message.role === 'user' ? (
                    <span className="text-white text-sm font-medium">U</span>
                  ) : (
                    <Bot className="h-4 w-4 text-primary-600" aria-hidden="true" />
                  )}
                </div>
                <div className={cn('rounded-2xl px-4 py-2', message.role === 'user' ? 'bg-primary-600 text-white' : 'bg-navy-100 text-navy-900')}>
                  <p className="whitespace-pre-wrap">{message.content}</p>
                  <div className="flex items-center gap-2 mt-1 opacity-60">
                    <span className="text-xs">{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {message.role === 'assistant' && (
                      <>
                        <Button variant="ghost" size="icon" className="h-6 w-6 p-0" aria-label="Copy">
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 p-0" aria-label="Helpful">
                          <ThumbsUp className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 p-0" aria-label="Not helpful">
                          <ThumbsDown className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}

            <div ref={messagesEndRef} />

            {isLoading && (
              <div className="flex gap-3 max-w-[85%] mx-auto">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-primary-600" aria-hidden="true" />
                </div>
                <div className="bg-navy-100 rounded-2xl px-4 py-2 flex items-center gap-2">
                  <span className="h-2 w-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="h-2 w-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="h-2 w-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="p-4 border-t border-navy-200 bg-white">
            <p className="text-xs text-navy-500 mb-2">Quick actions:</p>
            <div className="flex flex-wrap gap-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Button key={action.label} variant="outline" size="sm" onClick={() => handleQuickAction(action.label)} disabled={isLoading}>
                    <Icon className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    {action.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-navy-200 bg-white">
            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything about your trip..."
                className="flex-1 input resize-none min-h-[44px] max-h-32"
                rows={1}
                disabled={isLoading}
                aria-label="Message input"
              />
              <Button type="submit" disabled={!input.trim() || isLoading} className="btn-primary p-3 flex-shrink-0" aria-label="Send message">
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </Button>
            </div>
          </form>
        </div>

        {/* Right Sidebar - Recommendations or Itinerary */}
        {showRecommendations && (
          <div className="lg:w-1/3 border-l border-navy-200 bg-navy-50/50 overflow-y-auto p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-navy-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary-600" aria-hidden="true" />
                Recommendations
              </h2>
              <Button variant="ghost" size="icon" onClick={() => generateRecsMutation.mutate()} disabled={generateRecsMutation.isPending} aria-label="Generate recommendations">
                <RefreshCw className="h-5 w-5" />
              </Button>
            </div>
            {recsLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
              </div>
            ) : recommendations && recommendations.length > 0 ? (
              <div className="space-y-3">
                {recommendations.map((rec) => (
                  <div key={rec.id} className={cn('card p-4', recommendationTypeColors[rec.type] || 'bg-gray-50 border-gray-200')}>
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 p-2 rounded-lg bg-white">{recommendationTypeIcons[rec.type] || recommendationTypeIcons.REMINDER}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-navy-900">{rec.title}</h3>
                          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-white">{rec.type}</span>
                        </div>
                        <p className="text-sm text-navy-600 mt-1">{rec.description}</p>
                        {rec.impactEstimateMinor && (
                          <p className="text-sm font-medium text-green-600 mt-2">Est. savings: {formatCurrency(rec.impactEstimateMinor, 'INR')}</p>
                        )}
                        <div className="flex gap-2 mt-3">
                          {rec.status === 'ACTIVE' && (
                            <>
                              <Button size="sm" className="flex-1" onClick={() => handleApplyRecommendation(rec)} disabled={applyRecMutation.isPending}>
                                <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                Apply
                              </Button>
                              <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 flex-1" onClick={() => handleDismissRecommendation(rec)} disabled={dismissRecMutation.isPending}>
                                <X className="h-3.5 w-3.5 mr-1" />
                                Dismiss
                              </Button>
                            </>
                          )}
                          {rec.status === 'APPLIED' && (
                            <span className="text-sm text-green-600">✓ Applied</span>
                          )}
                          {rec.status === 'DISMISSED' && (
                            <span className="text-sm text-gray-500">Dismissed</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-navy-500">
                <Sparkles className="mx-auto h-8 w-8 mb-2" aria-hidden="true" />
                <p className="mb-2">No active recommendations</p>
                <Button variant="outline" onClick={() => generateRecsMutation.mutate()} disabled={generateRecsMutation.isPending}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Generate Recommendations
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Itinerary Panel */}
        {showItinerary && (
          <div className="lg:w-1/3 border-l border-navy-200 bg-navy-50/50 overflow-y-auto p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-navy-900 flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary-600" aria-hidden="true" />
                Itinerary
              </h2>
              <Button variant="ghost" size="icon" onClick={handleGenerateItinerary} disabled={generateItineraryMutation.isPending} aria-label="Generate itinerary">
                <Plus className="h-5 w-5" />
              </Button>
            </div>
            {activeItinerary ? (
              <div className="space-y-4">
                <div className="card p-4">
                  <h3 className="font-semibold text-navy-900">{activeItinerary.title}</h3>
                  <p className="text-sm text-navy-600 mt-1">{activeItinerary.description}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-navy-500">
                    <span>{activeItinerary.aiGenerated ? 'AI Generated' : 'Manual'}</span>
                    <span>v{activeItinerary.version}</span>
                  </div>
                </div>
                {activeItinerary.days && activeItinerary.days.map((day) => (
                  <div key={day.id} className="card p-4">
                    <div className="font-medium text-navy-900 mb-2">Day {day.dayNumber} ({day.date})</div>
                    {day.notes && <p className="text-sm text-navy-600 mb-2">{day.notes}</p>}
                    {day.activities && day.activities.map((act) => (
                      <div key={act.id} className="flex items-center gap-3 py-2 border-b border-navy-100 last:border-0">
                        <div className="flex-shrink-0 text-navy-500 w-16">{act.startTime || '--:--'}</div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-navy-900 truncate">{act.title}</p>
                          <p className="text-xs text-navy-500">{act.location || ''}{act.category ? ` · ${act.category}` : ''}</p>
                        </div>
                        {act.estimatedCostMinor && (
                          <span className="text-sm text-navy-600">{formatCurrency(act.estimatedCostMinor, 'INR')}</span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-navy-500">
                <Settings className="mx-auto h-8 w-8 mb-2" aria-hidden="true" />
                <p className="mb-2">No active itinerary</p>
                <Button onClick={handleGenerateItinerary} disabled={generateItineraryMutation.isPending}>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate Itinerary
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Conversation History */}
        <Dialog open={showHistory} onOpenChange={setShowHistory}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Conversation History</DialogTitle>
            </DialogHeader>
            {conversations && conversations.length > 0 ? (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {conversations.map((conv) => (
                  <Button
                    key={conv.id}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => handleLoadConversation(conv)}
                  >
                    <div className="flex-1 text-left">
                      <p className="font-medium text-navy-900 truncate">Conversation {conv.id.slice(0, 8)}</p>
                      <p className="text-xs text-navy-500">{new Date(conv.updatedAt).toLocaleDateString()}</p>
                    </div>
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-navy-500 py-4 text-center">No saved conversations yet.</p>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}