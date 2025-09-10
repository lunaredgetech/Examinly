"use client"

import { CreditCard, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"

interface PaymentFormProps {
  plan: string | null
  parentData: any
  studentData: any[]
  onBack: () => void
  loading: boolean
  setLoading: (loading: boolean) => void
}

export function PaymentForm({ plan, parentData, studentData, onBack, loading, setLoading }: PaymentFormProps) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    // Mock payment processing
    setTimeout(() => {
      alert("Registration completed successfully!")
      setLoading(false)
    }, 2000)
  }

  return (
    <div className="space-y-6">
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          Your payment information is secure and encrypted. We use industry-standard security measures to protect your data.
        </AlertDescription>
      </Alert>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="cardNumber">Card Number</Label>
          <div className="relative">
            <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              id="cardNumber"
              placeholder="1234 5678 9012 3456"
              className="pl-10"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="expiry">Expiry Date</Label>
            <Input
              id="expiry"
              placeholder="MM/YY"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cvv">CVV</Label>
            <Input
              id="cvv"
              placeholder="123"
              maxLength={4}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cardName">Cardholder Name</Label>
          <Input
            id="cardName"
            placeholder="Name on card"
            required
          />
        </div>

        <Separator />

        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg">
          <h4 className="font-medium mb-2">Order Summary</h4>
          <div className="flex justify-between text-sm">
            <span>Selected Plan:</span>
            <span className="font-medium">{plan || "Not selected"}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Students:</span>
            <span>{studentData.length}</span>
          </div>
          <Separator className="my-2" />
          <div className="flex justify-between font-medium">
            <span>Total:</span>
            <span>$29.00</span>
          </div>
        </div>

        <div className="flex space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="flex-1"
          >
            Back
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={loading}
          >
            {loading ? "Processing..." : "Complete Registration"}
          </Button>
        </div>
      </form>
    </div>
  )
}

