"use client"

import { useState } from "react"
import { MessageCircle, X, MessageSquare, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

interface SupportButtonProps {
  whatsappNumber?: string
  whatsappMessage?: string
}

export function SupportButton({ 
  whatsappNumber = "254700000000", // Default WhatsApp number - replace with actual
  whatsappMessage = "Hello! I need help with Excellenta."
}: SupportButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [showChatbot, setShowChatbot] = useState(false)
  const [chatMessage, setChatMessage] = useState("")
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'bot', message: string }>>([
    { role: 'bot', message: 'Hello! How can I help you today?' }
  ])
  const [isSending, setIsSending] = useState(false)

  const handleWhatsApp = () => {
    const encodedMessage = encodeURIComponent(whatsappMessage)
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`
    window.open(whatsappUrl, '_blank')
    setIsOpen(false)
  }

  const handleChatbot = () => {
    setShowChatbot(true)
    setIsOpen(false)
  }

  const handleSendMessage = async () => {
    if (!chatMessage.trim()) return

    // Add user message to chat
    const userMessage = chatMessage.trim()
    setChatMessages(prev => [...prev, { role: 'user', message: userMessage }])
    setChatMessage("")
    setIsSending(true)

    // Simulate bot response (replace with actual chatbot API integration)
    setTimeout(() => {
      const botResponse = generateBotResponse(userMessage)
      setChatMessages(prev => [...prev, { role: 'bot', message: botResponse }])
      setIsSending(false)
    }, 1000)
  }

  const generateBotResponse = (message: string): string => {
    const lowerMessage = message.toLowerCase()
    
    // Simple keyword-based responses (replace with actual AI/chatbot integration)
    if (lowerMessage.includes('exam') || lowerMessage.includes('test')) {
      return "You can access your exams from the dashboard. If you're having trouble finding or taking an exam, please contact our support team via WhatsApp."
    } else if (lowerMessage.includes('subscription') || lowerMessage.includes('payment')) {
      return "For subscription and payment issues, please check your subscription status in your account settings. You can also contact us via WhatsApp for immediate assistance."
    } else if (lowerMessage.includes('password') || lowerMessage.includes('login')) {
      return "If you're having trouble logging in, you can reset your password on the login page. If the issue persists, please contact support via WhatsApp."
    } else if (lowerMessage.includes('grade') || lowerMessage.includes('result')) {
      return "Your exam results and grades are available in the 'My Results' section of your dashboard. If you can't see your results, please contact us."
    } else {
      return "Thank you for your message. For personalized assistance, please contact us via WhatsApp or describe your issue in more detail."
    }
  }

  return (
    <>
      {/* Floating Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          onClick={() => setIsOpen(!isOpen)}
          size="lg"
          className="h-14 w-14 rounded-full shadow-lg bg-emerald-600 hover:bg-emerald-700 transition-all duration-200 hover:scale-110"
          aria-label="Help & Support"
        >
          {isOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <MessageCircle className="h-6 w-6" />
          )}
        </Button>
      </div>

      {/* Options Menu */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-40 animate-in slide-in-from-bottom-5 duration-200">
          <Card className="w-80 shadow-xl border-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Need Help?</CardTitle>
              <CardDescription>
                Choose how you'd like to get support
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                onClick={handleWhatsApp}
                variant="outline"
                className="w-full justify-start gap-3 h-auto py-3 hover:bg-green-50 hover:border-green-500 transition-colors"
              >
                <div className="flex items-center justify-center h-10 w-10 rounded-full bg-green-100">
                  <MessageSquare className="h-5 w-5 text-green-600" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">WhatsApp Support</div>
                  <div className="text-xs text-muted-foreground">
                    Chat with our support team
                  </div>
                </div>
              </Button>

              <Button
                onClick={handleChatbot}
                variant="outline"
                className="w-full justify-start gap-3 h-auto py-3 hover:bg-emerald-50 hover:border-emerald-500 transition-colors"
              >
                <div className="flex items-center justify-center h-10 w-10 rounded-full bg-emerald-100">
                  <MessageCircle className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">AI Assistant</div>
                  <div className="text-xs text-muted-foreground">
                    Get instant answers
                  </div>
                </div>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Chatbot Dialog */}
      <Dialog open={showChatbot} onOpenChange={setShowChatbot}>
        <DialogContent className="sm:max-w-[500px] h-[600px] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b">
            <DialogTitle className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
              </div>
              Support Assistant
            </DialogTitle>
            <DialogDescription>
              Ask me anything about Excellenta
            </DialogDescription>
          </DialogHeader>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {chatMessages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                  }`}
                >
                  <p className="text-sm">{msg.message}</p>
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg px-4 py-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Message Input */}
          <div className="px-6 py-4 border-t">
            <div className="flex gap-2">
              <Textarea
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSendMessage()
                  }
                }}
                placeholder="Type your message..."
                className="resize-none"
                rows={2}
                disabled={isSending}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!chatMessage.trim() || isSending}
                size="icon"
                className="h-full bg-emerald-600 hover:bg-emerald-700"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Need more help? Contact us on{" "}
              <button
                onClick={handleWhatsApp}
                className="text-green-600 hover:underline font-medium"
              >
                WhatsApp
              </button>
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
