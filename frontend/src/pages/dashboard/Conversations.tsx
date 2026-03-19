import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MessageSquare, Search, User, Loader2, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { conversationAPI } from "@/lib/api";

interface Message {
  id: string;
  content: string;
  created_at: string;
  direction: "incoming" | "outgoing";
}

interface Conversation {
  id: string;
  customer_name: string;
  customer_phone: string;
  last_message_text: string;
  last_message_time: string;
  unread_count: number;
}

const Conversations = () => {
  const { toast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchConversations = async () => {
    setIsLoadingList(true);
    try {
      const response = await conversationAPI.getAll();
      if (response.success) {
        setConversations(response.data.conversations);
      }
    } catch (error: any) {
      toast({
        title: "Failed to load conversations",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoadingList(false);
    }
  };

  const selectConversation = async (conv: Conversation) => {
    setSelectedId(conv.id);
    setSelectedConv(conv);
    setIsLoadingMessages(true);
    setReplyText("");
    try {
      const response = await conversationAPI.getById(conv.id);
      if (response.success) {
        setMessages(response.data.messages);
      }
    } catch (error: any) {
      toast({
        title: "Failed to load messages",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoadingMessages(false);
      // Focus the input after loading
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleSendMessage = async () => {
    if (!replyText.trim() || !selectedId || isSending) return;

    const messageText = replyText.trim();
    setIsSending(true);
    setReplyText("");

    // Optimistically add message to UI
    const optimisticMsg: Message = {
      id: `temp-${Date.now()}`,
      content: messageText,
      created_at: new Date().toISOString(),
      direction: "outgoing",
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const response = await conversationAPI.sendMessage(selectedId, messageText);
      if (response.success) {
        // Replace optimistic message with real one (keep optimistic if API returned null)
        const realMessage = response.data?.message;
        if (realMessage) {
          setMessages((prev) =>
            prev.map((m) => (m.id === optimisticMsg.id ? realMessage : m))
          );
        }
        // Update conversation list
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedId
              ? { ...c, last_message_text: messageText, last_message_time: new Date().toISOString() }
              : c
          )
        );
        toast({ title: "Message sent ✅" });
      }
    } catch (error: any) {
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m.id !== optimisticMsg.id));
      setReplyText(messageText); // Restore the text
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    }
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  const formatMessageTime = (dateString: string) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getInitials = (name: string) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const filteredConversations = conversations.filter(
    (c) =>
      (c.customer_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.customer_phone || "").includes(searchQuery)
  );

  return (
    <div className="space-y-6 h-[calc(100vh-12rem)]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            Conversations
          </h1>
          <p className="text-muted-foreground mt-1">
            Chat with your WhatsApp customers.
            {conversations.length > 0 && (
              <span className="ml-2 text-xs text-primary">
                {conversations.length} conversation{conversations.length !== 1 ? "s" : ""}
              </span>
            )}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchConversations} disabled={isLoadingList}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingList ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
        {/* Conversation List */}
        <Card variant="glass" className="lg:col-span-1 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoadingList ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="ml-2 text-sm text-muted-foreground">Loading...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-12 px-4">
                <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  {searchQuery ? "No matches found" : "No conversations yet"}
                </p>
              </div>
            ) : (
              filteredConversations.map((conversation) => (
                <motion.div
                  key={conversation.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`p-4 cursor-pointer transition-colors border-b border-border/50 ${selectedId === conversation.id
                    ? "bg-primary/10"
                    : "hover:bg-secondary/50"
                    }`}
                  onClick={() => selectConversation(conversation)}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-medium text-foreground">
                        {getInitials(conversation.customer_name || conversation.customer_phone)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-foreground truncate">
                          {conversation.customer_name || conversation.customer_phone}
                        </p>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {formatTime(conversation.last_message_time)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate mt-1">
                        {conversation.last_message_text || "No messages"}
                      </p>
                    </div>
                    {conversation.unread_count > 0 && (
                      <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center flex-shrink-0">
                        {conversation.unread_count}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </Card>

        {/* Chat View */}
        <Card variant="glass" className="lg:col-span-2 overflow-hidden flex flex-col">
          {selectedConv ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-border flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center">
                  <User className="w-5 h-5 text-foreground" />
                </div>
                <div>
                  <p className="font-medium text-foreground">
                    {selectedConv.customer_name || selectedConv.customer_phone}
                  </p>
                  <p className="text-sm text-muted-foreground">{selectedConv.customer_phone}</p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {isLoadingMessages ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <span className="ml-2 text-muted-foreground">Loading messages...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">No messages in this conversation</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${message.direction === "outgoing" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[70%] p-3 rounded-2xl ${message.direction === "outgoing"
                          ? "bg-primary text-primary-foreground rounded-br-sm"
                          : "bg-secondary text-secondary-foreground rounded-bl-sm"
                          }`}
                      >
                        <p className="text-sm whitespace-pre-line">{message.content}</p>
                        <p
                          className={`text-xs mt-1 ${message.direction === "outgoing"
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground"
                            }`}
                        >
                          {formatMessageTime(message.created_at)}
                        </p>
                      </div>
                    </motion.div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-border">
                <div className="flex items-center gap-2">
                  <Input
                    ref={inputRef}
                    placeholder="Type a message..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isSending}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!replyText.trim() || isSending}
                    size="icon"
                    className="flex-shrink-0"
                  >
                    {isSending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Select a conversation to view messages</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Conversations;
