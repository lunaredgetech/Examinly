"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"

interface LoginFormProps {
  userType: "admin" | "parent" | "student"
  loginTypes: Array<"email" | "phone" | "username">
  onSubmit: (values: {
    identifier: string
    password: string
    loginType: "email" | "phone" | "username"
    userType: "admin" | "parent" | "student"
  }) => void
  loading: boolean
  placeholder: string
  description: string
}

export function LoginForm({ userType, loginTypes, onSubmit, loading, placeholder, description }: LoginFormProps) {
  const [loginType, setLoginType] = useState<"email" | "phone" | "username">(loginTypes[0])
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const formattedIdentifier = formatPhoneNumber(identifier)
    if (!formattedIdentifier || !password) {
      toast.error(`Please enter your ${loginType} and password`)
      return
    }
    if (loginType === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formattedIdentifier)) {
      toast.error("Please enter a valid email address")
      return
    }
    if (loginType === "phone" && !/^(\+254|254|0)?[17]\d{8}$/.test(formattedIdentifier)) {
      toast.error("Please enter a valid Kenyan phone number")
      return
    }
    onSubmit({ identifier: formattedIdentifier, password, loginType, userType })
  }

  const getInputType = () => {
    switch (loginType) {
      case "email":
        return "email"
      case "phone":
        return "tel"
      case "username":
        return "text"
      default:
        return "text"
    }
  }

  const formatPhoneNumber = (value: string) => {
    if (loginType === "phone" && value) {
      // Remove any non-digit characters
      const digits = value.replace(/\D/g, "")

      // Format Kenyan phone numbers
      if (digits.startsWith("0")) {
        return "254" + digits.slice(1)
      } else if (digits.startsWith("254")) {
        return digits
      } else if (digits.length === 9) {
        return "254" + digits
      }
    }
    return value
  }

  return (
    <div>
      <div className="text-center mb-6">
        <p className="text-gray-600 dark:text-gray-300">{description}</p>
      </div>

      {loginTypes.length > 1 && (
        <div className="mb-4">
          <p className="font-semibold mb-2">Login Method:</p>
          <Select value={loginType} onValueChange={(v: any) => setLoginType(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select login method" />
            </SelectTrigger>
            <SelectContent>
              {loginTypes.includes("email") && <SelectItem value="email">Email Address</SelectItem>}
              {loginTypes.includes("phone") && <SelectItem value="phone">Phone Number</SelectItem>}
              {loginTypes.includes("username") && <SelectItem value="username">Username</SelectItem>}
            </SelectContent>
          </Select>
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label className="text-sm font-medium">
            {loginType.charAt(0).toUpperCase() + loginType.slice(1)}
          </label>
          <Input
            placeholder={placeholder}
            type={getInputType()}
            autoComplete={loginType === "email" ? "email" : loginType === "phone" ? "tel" : "username"}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Password</label>
          <div className="relative">
            <Input
              placeholder="Enter your password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </Button>
      </form>

      {userType === "student" && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <p className="text-sm text-blue-700 dark:text-blue-300 m-0">
            <strong>Students:</strong> If you registered independently, use your email or phone number. 
            Otherwise, use the username provided by your parent or institution.
          </p>
        </div>
      )}

      {userType === "parent" && loginType === "phone" && (
        <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <p className="text-sm text-green-700 dark:text-green-300 m-0">
            <strong>Phone Login:</strong> Enter your phone number in the format 254XXXXXXXXX or 07XXXXXXXX.
          </p>
        </div>
      )}
    </div>
  )
}
