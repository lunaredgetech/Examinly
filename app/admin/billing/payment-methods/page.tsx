"use client"

import { useEffect, useState } from "react"
import { 
  CreditCard, 
  PlusCircle, 
  MoreHorizontal,
  ChevronDown,
  Pencil,
  Trash2,
  AlertCircle
} from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"

interface PaymentMethod {
  id: string
  type: "credit_card" | "bank_account" | "mobile_money"
  details: {
    name?: string
    last4?: string
    expiry?: string
    bank?: string
    accountNumber?: string
    phone?: string
  }
  isDefault: boolean
}

export default function PaymentMethodsPage() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        setLoading(true)
        // In a real app, this would fetch from your API
        
        // Mock data for now
        const mockPaymentMethods: PaymentMethod[] = [
          {
            id: "pm1",
            type: "credit_card",
            details: {
              name: "Main Institution Card",
              last4: "4242",
              expiry: "04/26"
            },
            isDefault: true
          },
          {
            id: "pm2",
            type: "bank_account",
            details: {
              bank: "Central National Bank",
              accountNumber: "****5678"
            },
            isDefault: false
          },
          {
            id: "pm3",
            type: "mobile_money",
            details: {
              phone: "+254 7XX XXX XXX"
            },
            isDefault: false
          }
        ]
        
        setPaymentMethods(mockPaymentMethods)
        setError(null)
      } catch (err) {
        console.error('Error fetching payment methods:', err)
        setError('Failed to load payment methods. Please try again later.')
      } finally {
        setLoading(false)
      }
    }
    
    fetchPaymentMethods()
  }, [])
  
  const renderPaymentMethodCard = (method: PaymentMethod) => {
    let icon, title, details
    
    switch (method.type) {
      case "credit_card":
        icon = <CreditCard className="h-8 w-8 text-blue-500" />
        title = `•••• ${method.details.last4}`
        details = (
          <>
            <p className="text-sm text-gray-500">{method.details.name}</p>
            <p className="text-sm text-gray-500">Expires {method.details.expiry}</p>
          </>
        )
        break
      case "bank_account":
        icon = <CreditCard className="h-8 w-8 text-green-500" />
        title = method.details.bank
        details = <p className="text-sm text-gray-500">Account: {method.details.accountNumber}</p>
        break
      case "mobile_money":
        icon = <CreditCard className="h-8 w-8 text-purple-500" />
        title = "Mobile Money"
        details = <p className="text-sm text-gray-500">{method.details.phone}</p>
        break
    }
    
    return (
      <Card key={method.id} className="hover:shadow-md transition-shadow">
        <CardContent className="p-6">
          <div className="flex justify-between items-start">
            <div className="flex items-start space-x-4">
              {icon}
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-medium">{title}</h3>
                  {method.isDefault && (
                    <Badge variant="outline">Default</Badge>
                  )}
                </div>
                {details}
              </div>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreHorizontal className="h-4 w-4" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                {!method.isDefault && (
                  <DropdownMenuItem>
                    Set as Default
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-red-600">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Remove
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Payment Methods</h1>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Payment Method
        </Button>
      </div>
      
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
        </div>
      ) : error ? (
        <div className="py-8 text-center text-red-500 flex items-center justify-center">
          <AlertCircle className="mr-2 h-5 w-5" />
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paymentMethods.map(renderPaymentMethodCard)}
        </div>
      )}
    </div>
  )
}
