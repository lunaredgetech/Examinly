"use client"

import { useState, useEffect } from "react"
import { 
  CreditCard, 
  Download, 
  DollarSign, 
  MoreHorizontal, 
  FileText, 
  Receipt, 
  CalendarClock,
  CheckCircle,
  PieChart,
  Building,
  Search,
  ArrowUpDown,
  Filter,
  ChevronDown,
  User,
  BadgeCheck,
  AlertCircle,
  Eye,
  ArrowUpRight,
  Clock,
  Wallet,
  BarChart3,
  Settings,
  Plus,
  Edit,
  Trash2,
  EyeOff,
  XCircle,
  PlusCircle,
  Pencil
} from "lucide-react"
import { format, subDays } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"

// Define types
interface Transaction {
  id: string
  transactionId: string
  institution: string
  amount: number
  status: "completed" | "pending" | "failed"
  date: Date
  method: string
  description: string
  category: "subscription" | "onetime" | "exam" | "other"
}

interface SubscriptionPlan {
  id: string
  name: string
  institution: string
  billingCycle: "monthly" | "annually"
  amount: number
  status: "active" | "suspended" | "cancelled"
  startDate: Date
  nextBillingDate: Date
  features: string[]
}

interface StudentSubscription {
  id: string
  studentName: string
  studentId: string
  studentGrade: number
  planName: string
  amount: number
  billingPeriod: string
  status: string
  startDate: Date
  currentPeriodEnd: Date
  features: string[]
}

interface GroupedSubscription {
  parentId: string
  parentName: string
  parentEmail: string | null
  totalAmount: number
  subscriptionCount: number
  subscriptions: StudentSubscription[]
}

interface AdminSubscriptionPlan {
  id: string
  name: string
  description?: string
  minGrade: number
  maxGrade: number
  monthlyPrice: number | null
  termPrice: number | null
  yearlyPrice: number | null
  currency: string
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  stripeProductId?: string
  stripePriceId?: string
  isPopular: boolean
  ctaText?: string
  marketingFeatures?: string[]
  limitations?: string[]
  isActive: boolean
  isVisible: boolean
  sortOrder: number
  trialDays: number
  createdAt: Date
  updatedAt: Date
  activeSubscriptions?: number // This might be calculated field
  pricingOptions?: {
    period: "MONTHLY" | "PER_TERM" | "YEARLY"
    amount: number
  }[]
}

interface Invoice {
  id: string
  invoiceNumber: string
  institution: string
  parentEmail?: string
  amount: number
  status: "PAID" | "PENDING" | "OVERDUE" | "FAILED"
  date: Date
  dueDate: Date | null
  paidAt?: Date | null
  description?: string
  currency: string
  planName?: string
  items?: InvoiceItem[]
}

interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

interface PaymentMethod {
  id: string
  type: string
  details: {
    name: string
    last4?: string
    brand?: string
    expiry?: string
  }
  isDefault: boolean
  isActive: boolean
  parentName: string
  parentEmail: string
  createdAt: Date
  updatedAt: Date
}

type PlanFormData = {
  name: string
  description: string
  minGrade: string
  maxGrade: string
  monthlyPrice: string
  termPrice: string
  yearlyPrice: string
  currency: string
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  isPopular: boolean
  ctaText: string
  isActive: boolean
  isVisible: boolean
  trialDays: string
  sortOrder: string
}

const createDefaultPlanFormData = (): PlanFormData => ({
  name: "",
  description: "",
  minGrade: "1",
  maxGrade: "12",
  monthlyPrice: "",
  termPrice: "",
  yearlyPrice: "",
  currency: "KES",
  examAccess: true,
  studyMaterialAccess: true,
  practiceTestAccess: false,
  prioritySupport: false,
  advancedAnalytics: false,
  isPopular: false,
  ctaText: "",
  isActive: true,
  isVisible: true,
  trialDays: "0",
  sortOrder: ""
})

// Plans Tab Component
function PlansTabContent() {
  const [plans, setPlans] = useState<AdminSubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<AdminSubscriptionPlan | null>(null)
  const [formData, setFormData] = useState<PlanFormData>(createDefaultPlanFormData())
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Format currency helper function
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2
    }).format(amount);
  }

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch('/api/admin/subscription-plans')
        if (response.ok) {
          const data = await response.json()
          setPlans(data.plans || [])
        }
      } catch (error) {
        console.error('Error fetching plans:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchPlans()
  }, [])

  const filteredPlans = plans
    .filter(plan => {
      const matchesSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (plan.description && plan.description.toLowerCase().includes(searchTerm.toLowerCase()))
      const matchesStatus = filterStatus === "all" || 
                           (filterStatus === "active" && plan.isActive) ||
                           (filterStatus === "inactive" && !plan.isActive)
      return matchesSearch && matchesStatus
    })
    .sort((a, b) => a.sortOrder - b.sortOrder)

  const validateForm = (data: PlanFormData): Record<string, string> => {
    const errors: Record<string, string> = {}
    
    if (!data.name.trim()) errors.name = "Plan name is required"
    if (!data.description.trim()) errors.description = "Description is required"
    
    const minGrade = parseInt(data.minGrade, 10)
    const maxGrade = parseInt(data.maxGrade, 10)

    if (Number.isNaN(minGrade) || minGrade < 1 || minGrade > 12) {
      errors.minGrade = "Enter a valid minimum grade between 1 and 12"
    }

    if (Number.isNaN(maxGrade) || maxGrade < 1 || maxGrade > 12) {
      errors.maxGrade = "Enter a valid maximum grade between 1 and 12"
    }

    if (!errors.minGrade && !errors.maxGrade && minGrade > maxGrade) {
      errors.maxGrade = "Maximum grade must be greater than or equal to minimum grade"
    }

    const priceValues = [data.monthlyPrice, data.termPrice, data.yearlyPrice]
      .map(value => value.trim())
      .filter(value => value !== "")
      .map(value => Number(value))

    if (priceValues.length === 0) {
      errors.pricing = "Provide at least one billing price"
    } else if (priceValues.some(value => Number.isNaN(value) || value < 0)) {
      errors.pricing = "Prices must be valid positive numbers"
    }

    const trialDays = Number(data.trialDays)
    if (Number.isNaN(trialDays) || trialDays < 0) {
      errors.trialDays = "Trial days cannot be negative"
    }

    if (data.sortOrder.trim()) {
      const sortOrder = Number(data.sortOrder)
      if (Number.isNaN(sortOrder) || sortOrder < 0 || !Number.isInteger(sortOrder)) {
        errors.sortOrder = "Display order must be a whole number 0 or greater"
      }
    }
    
    return errors
  }

  const handleCreatePlan = async () => {
    console.log("Creating plan - form data:", formData)
    
    const errors = validateForm(formData)
    setFormErrors(errors)
    
    if (Object.keys(errors).length > 0) {
      console.log("Validation errors:", errors)
      return
    }
    
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        gradeRange: {
          min: parseInt(formData.minGrade, 10),
          max: parseInt(formData.maxGrade, 10)
        },
        pricing: {
          MONTHLY: formData.monthlyPrice.trim() ? Number(formData.monthlyPrice) : null,
          PER_TERM: formData.termPrice.trim() ? Number(formData.termPrice) : null,
          YEARLY: formData.yearlyPrice.trim() ? Number(formData.yearlyPrice) : null,
        },
        currency: formData.currency,
        examAccess: formData.examAccess,
        studyMaterialAccess: formData.studyMaterialAccess,
        practiceTestAccess: formData.practiceTestAccess,
        prioritySupport: formData.prioritySupport,
        advancedAnalytics: formData.advancedAnalytics,
        isActive: formData.isActive,
        isVisible: formData.isVisible,
        isPopular: formData.isPopular,
        ctaText: formData.ctaText,
        trialDays: Number(formData.trialDays),
        sortOrder: formData.sortOrder.trim() ? Number(formData.sortOrder) : undefined
      }

      console.log("Sending API request with payload:", payload)
      
      const response = await fetch('/api/admin/subscription-plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      console.log("API response status:", response.status)
      
      if (response.ok) {
        const newPlan = await response.json()
        console.log("Created plan successfully:", newPlan)
        setPlans(prev => [...prev, newPlan])
        setIsCreateModalOpen(false)
        setFormData(createDefaultPlanFormData())
        setFormErrors({})
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('Failed to create plan:', response.status, response.statusText, errorData)
        alert(`Failed to create plan: ${errorData.error || response.statusText}`)
      }
    } catch (error) {
      console.error("Error creating plan:", error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      alert(`Error creating plan: ${errorMessage}`)
    }
  }

  const handleEditPlan = async () => {
    if (!selectedPlan) return
    
    const errors = validateForm(formData)
    setFormErrors(errors)
    
    if (Object.keys(errors).length > 0) return
    
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        gradeRange: {
          min: parseInt(formData.minGrade, 10),
          max: parseInt(formData.maxGrade, 10)
        },
        pricing: {
          MONTHLY: formData.monthlyPrice.trim() ? Number(formData.monthlyPrice) : null,
          PER_TERM: formData.termPrice.trim() ? Number(formData.termPrice) : null,
          YEARLY: formData.yearlyPrice.trim() ? Number(formData.yearlyPrice) : null,
        },
        currency: formData.currency,
        examAccess: formData.examAccess,
        studyMaterialAccess: formData.studyMaterialAccess,
        practiceTestAccess: formData.practiceTestAccess,
        prioritySupport: formData.prioritySupport,
        advancedAnalytics: formData.advancedAnalytics,
        isActive: formData.isActive,
        isVisible: formData.isVisible,
        isPopular: formData.isPopular,
        ctaText: formData.ctaText,
        trialDays: Number(formData.trialDays),
        sortOrder: formData.sortOrder.trim() ? Number(formData.sortOrder) : undefined
      }

      const response = await fetch(`/api/admin/subscription-plans/${selectedPlan.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const updatedPlan = await response.json()
        setPlans(prev => prev.map(p => p.id === selectedPlan.id ? updatedPlan : p))
        setIsEditModalOpen(false)
        setSelectedPlan(null)
        setFormData(createDefaultPlanFormData())
        setFormErrors({})
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('Failed to update plan:', response.statusText, errorData)
        alert(`Failed to update plan: ${errorData.error || response.statusText}`)
      }
    } catch (error) {
      console.error("Error updating plan:", error)
    }
  }

  const handleDeletePlan = async (planId: string) => {
    if (!confirm("Are you sure you want to delete this plan? This action cannot be undone.")) {
      return
    }
    
    try {
      const response = await fetch(`/api/admin/subscription-plans/${planId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setPlans(prev => prev.filter(p => p.id !== planId))
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('Failed to delete plan:', response.statusText, errorData)
        alert(`Failed to delete plan: ${errorData.error || response.statusText}`)
      }
    } catch (error) {
      console.error("Error deleting plan:", error)
    }
  }

  const openEditModal = (plan: AdminSubscriptionPlan) => {
    console.log("Opening edit modal for plan:", plan)
    setSelectedPlan(plan)
    setFormData({
      name: plan.name,
      description: plan.description || "",
      minGrade: String(plan.minGrade),
      maxGrade: String(plan.maxGrade),
      monthlyPrice: plan.monthlyPrice !== null ? String(plan.monthlyPrice) : "",
      termPrice: plan.termPrice !== null ? String(plan.termPrice) : "",
      yearlyPrice: plan.yearlyPrice !== null ? String(plan.yearlyPrice) : "",
      currency: plan.currency,
      examAccess: plan.examAccess,
      studyMaterialAccess: plan.studyMaterialAccess,
      practiceTestAccess: plan.practiceTestAccess,
      prioritySupport: plan.prioritySupport,
      advancedAnalytics: plan.advancedAnalytics,
      isPopular: plan.isPopular,
      ctaText: plan.ctaText || "",
      isActive: plan.isActive,
      isVisible: plan.isVisible,
      trialDays: String(plan.trialDays),
      sortOrder: String(plan.sortOrder)
    })
    setFormErrors({})
    setIsEditModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Subscription Plans</h3>
          <p className="text-sm text-muted-foreground">
            Create and manage subscription plans for your customers
          </p>
        </div>
        <Button onClick={() => {
          console.log("Create Plan button clicked!")
          setIsCreateModalOpen(true)
        }} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Plan
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search plans..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as "all" | "active" | "inactive")}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Plans</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Plan Name</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Pricing</TableHead>
              <TableHead>Features</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Subscribers</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  Loading plans...
                </TableCell>
              </TableRow>
            ) : filteredPlans.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No plans found.
                </TableCell>
              </TableRow>
            ) : (
              filteredPlans.map((plan) => {
                const prices = [
                  plan.monthlyPrice !== null ? `${formatCurrency(plan.monthlyPrice)}/mo` : null,
                  plan.termPrice !== null ? `${formatCurrency(plan.termPrice)}/term` : null,
                  plan.yearlyPrice !== null ? `${formatCurrency(plan.yearlyPrice)}/yr` : null,
                ].filter(Boolean).join(", ")

                return (
                <TableRow key={plan.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{plan.name}</div>
                      <div className="text-sm text-muted-foreground">{plan.description || "No description"}</div>
                      <div className="text-xs text-muted-foreground">Grades {plan.minGrade}-{plan.maxGrade}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{plan.sortOrder}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{prices || "No pricing"}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>
                        {[
                          plan.examAccess && "Exams",
                          plan.studyMaterialAccess && "Study Materials",
                          plan.practiceTestAccess && "Practice Tests",
                          plan.prioritySupport && "Priority Support"
                        ].filter(Boolean).join(", ")}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={plan.isActive ? "default" : "secondary"}>
                      {plan.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>{plan.activeSubscriptions}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          console.log("View plan details clicked for:", plan.id)
                          // TODO: Implement view details functionality
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEditModal(plan)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Plan
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600" onClick={() => handleDeletePlan(plan.id)}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Plan
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )})
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Create Plan Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Subscription Plan</DialogTitle>
            <DialogDescription>
              Configure the subscription plan details and features.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Basic Information</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Plan Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Family Monthly"
                    className={formErrors.name ? "border-red-500" : ""}
                  />
                  {formErrors.name && <p className="text-sm text-red-500">{formErrors.name}</p>}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, currency: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="KES">KES (KSh)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Brief description of what this plan includes"
                  className={formErrors.description ? "border-red-500" : ""}
                />
                {formErrors.description && <p className="text-sm text-red-500">{formErrors.description}</p>}
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-medium">Grade Range *</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="minGrade">Minimum Grade</Label>
                    <Input
                      id="minGrade"
                      type="number"
                      min="1"
                      max="12"
                      value={formData.minGrade}
                      onChange={(e) => setFormData(prev => ({ ...prev, minGrade: e.target.value }))}
                      placeholder="1"
                      className={formErrors.minGrade ? "border-red-500" : ""}
                    />
                    {formErrors.minGrade && <p className="text-sm text-red-500">{formErrors.minGrade}</p>}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="maxGrade">Maximum Grade</Label>
                    <Input
                      id="maxGrade"
                      type="number"
                      min="1"
                      max="12"
                      value={formData.maxGrade}
                      onChange={(e) => setFormData(prev => ({ ...prev, maxGrade: e.target.value }))}
                      placeholder="12"
                      className={formErrors.maxGrade ? "border-red-500" : ""}
                    />
                    {formErrors.maxGrade && <p className="text-sm text-red-500">{formErrors.maxGrade}</p>}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-medium">Pricing (Provide at least one) *</h4>
                {formErrors.pricing && <p className="text-sm text-red-500">{formErrors.pricing}</p>}
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="monthlyPrice">Monthly Price</Label>
                    <Input
                      id="monthlyPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.monthlyPrice}
                      onChange={(e) => setFormData(prev => ({ ...prev, monthlyPrice: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="termPrice">Term Price</Label>
                    <Input
                      id="termPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.termPrice}
                      onChange={(e) => setFormData(prev => ({ ...prev, termPrice: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="yearlyPrice">Yearly Price</Label>
                    <Input
                      id="yearlyPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.yearlyPrice}
                      onChange={(e) => setFormData(prev => ({ ...prev, yearlyPrice: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="trialDays">Trial Days</Label>
                  <Input
                    id="trialDays"
                    type="number"
                    min="0"
                    value={formData.trialDays}
                    onChange={(e) => setFormData(prev => ({ ...prev, trialDays: e.target.value }))}
                    placeholder="0"
                    className={formErrors.trialDays ? "border-red-500" : ""}
                  />
                  {formErrors.trialDays && <p className="text-sm text-red-500">{formErrors.trialDays}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sortOrder">Display Order</Label>
                  <Input
                    id="sortOrder"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData(prev => ({ ...prev, sortOrder: e.target.value }))}
                    placeholder="Auto if empty"
                    className={formErrors.sortOrder ? "border-red-500" : ""}
                  />
                  {formErrors.sortOrder && <p className="text-sm text-red-500">{formErrors.sortOrder}</p>}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="ctaText">Call-to-Action Text</Label>
                  <Input
                    id="ctaText"
                    value={formData.ctaText}
                    onChange={(e) => setFormData(prev => ({ ...prev, ctaText: e.target.value }))}
                    placeholder="e.g., Get Started, Subscribe Now"
                  />
                </div>
              </div>
              
              <div className="space-y-4">
                <h4 className="text-lg font-medium">Plan Features</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="examAccess"
                      checked={formData.examAccess}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, examAccess: !!checked }))
                      }
                    />
                    <Label htmlFor="examAccess">Exam Access</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="studyMaterialAccess"
                      checked={formData.studyMaterialAccess}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, studyMaterialAccess: !!checked }))
                      }
                    />
                    <Label htmlFor="studyMaterialAccess">Study Materials</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="practiceTestAccess"
                      checked={formData.practiceTestAccess}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, practiceTestAccess: !!checked }))
                      }
                    />
                    <Label htmlFor="practiceTestAccess">Practice Tests</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="prioritySupport"
                      checked={formData.prioritySupport}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, prioritySupport: !!checked }))
                      }
                    />
                    <Label htmlFor="prioritySupport">Priority Support</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="advancedAnalytics"
                      checked={formData.advancedAnalytics}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, advancedAnalytics: !!checked }))
                      }
                    />
                    <Label htmlFor="advancedAnalytics">Advanced Analytics</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isPopular"
                      checked={formData.isPopular}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, isPopular: !!checked }))
                      }
                    />
                    <Label htmlFor="isPopular">Mark as Popular</Label>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-medium">Plan Status</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isActive"
                      checked={formData.isActive}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, isActive: !!checked }))
                      }
                    />
                    <Label htmlFor="isActive">Active</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isVisible"
                      checked={formData.isVisible}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, isVisible: !!checked }))
                      }
                    />
                    <Label htmlFor="isVisible">Visible to Users</Label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreatePlan}>
              Create Plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Plan Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Subscription Plan</DialogTitle>
            <DialogDescription>
              Update the subscription plan details and features.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Basic Information</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Plan Name *</Label>
                  <Input
                    id="edit-name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className={formErrors.name ? "border-red-500" : ""}
                  />
                  {formErrors.name && <p className="text-sm text-red-500">{formErrors.name}</p>}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="edit-currency">Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, currency: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="KES">KES (KSh)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Brief description of what this plan includes"
                  className={formErrors.description ? "border-red-500" : ""}
                />
                {formErrors.description && <p className="text-sm text-red-500">{formErrors.description}</p>}
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-medium">Grade Range *</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-minGrade">Minimum Grade</Label>
                    <Input
                      id="edit-minGrade"
                      type="number"
                      min="1"
                      max="12"
                      value={formData.minGrade}
                      onChange={(e) => setFormData(prev => ({ ...prev, minGrade: e.target.value }))}
                      placeholder="1"
                      className={formErrors.minGrade ? "border-red-500" : ""}
                    />
                    {formErrors.minGrade && <p className="text-sm text-red-500">{formErrors.minGrade}</p>}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-maxGrade">Maximum Grade</Label>
                    <Input
                      id="edit-maxGrade"
                      type="number"
                      min="1"
                      max="12"
                      value={formData.maxGrade}
                      onChange={(e) => setFormData(prev => ({ ...prev, maxGrade: e.target.value }))}
                      placeholder="12"
                      className={formErrors.maxGrade ? "border-red-500" : ""}
                    />
                    {formErrors.maxGrade && <p className="text-sm text-red-500">{formErrors.maxGrade}</p>}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-medium">Pricing (Provide at least one) *</h4>
                {formErrors.pricing && <p className="text-sm text-red-500">{formErrors.pricing}</p>}
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-monthlyPrice">Monthly Price</Label>
                    <Input
                      id="edit-monthlyPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.monthlyPrice}
                      onChange={(e) => setFormData(prev => ({ ...prev, monthlyPrice: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-termPrice">Term Price</Label>
                    <Input
                      id="edit-termPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.termPrice}
                      onChange={(e) => setFormData(prev => ({ ...prev, termPrice: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-yearlyPrice">Yearly Price</Label>
                    <Input
                      id="edit-yearlyPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.yearlyPrice}
                      onChange={(e) => setFormData(prev => ({ ...prev, yearlyPrice: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-trialDays">Trial Days</Label>
                  <Input
                    id="edit-trialDays"
                    type="number"
                    min="0"
                    value={formData.trialDays}
                    onChange={(e) => setFormData(prev => ({ ...prev, trialDays: e.target.value }))}
                    placeholder="0"
                    className={formErrors.trialDays ? "border-red-500" : ""}
                  />
                  {formErrors.trialDays && <p className="text-sm text-red-500">{formErrors.trialDays}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-sortOrder">Display Order</Label>
                  <Input
                    id="edit-sortOrder"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData(prev => ({ ...prev, sortOrder: e.target.value }))}
                    placeholder="Auto if empty"
                    className={formErrors.sortOrder ? "border-red-500" : ""}
                  />
                  {formErrors.sortOrder && <p className="text-sm text-red-500">{formErrors.sortOrder}</p>}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="edit-ctaText">Call-to-Action Text</Label>
                  <Input
                    id="edit-ctaText"
                    value={formData.ctaText}
                    onChange={(e) => setFormData(prev => ({ ...prev, ctaText: e.target.value }))}
                    placeholder="e.g., Get Started, Subscribe Now"
                  />
                </div>
              </div>
              
              <div className="space-y-4">
                <h4 className="text-lg font-medium">Plan Features</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-examAccess"
                      checked={formData.examAccess}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, examAccess: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-examAccess">Exam Access</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-studyMaterialAccess"
                      checked={formData.studyMaterialAccess}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, studyMaterialAccess: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-studyMaterialAccess">Study Materials</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-practiceTestAccess"
                      checked={formData.practiceTestAccess}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, practiceTestAccess: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-practiceTestAccess">Practice Tests</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-prioritySupport"
                      checked={formData.prioritySupport}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, prioritySupport: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-prioritySupport">Priority Support</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-advancedAnalytics"
                      checked={formData.advancedAnalytics}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, advancedAnalytics: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-advancedAnalytics">Advanced Analytics</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-isPopular"
                      checked={formData.isPopular}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, isPopular: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-isPopular">Mark as Popular</Label>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-medium">Plan Status</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-isActive"
                      checked={formData.isActive}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, isActive: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-isActive">Active</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="edit-isVisible"
                      checked={formData.isVisible}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, isVisible: !!checked }))
                      }
                    />
                    <Label htmlFor="edit-isVisible">Visible to Users</Label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditPlan}>
              Update Plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Invoices Tab Component
function InvoicesTabContent() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0
  })
  const [filters, setFilters] = useState({
    status: "all",
    search: ""
  })

  // Format currency helper function
  const formatCurrency = (amount: number, currency: string = 'KES') => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount);
  }

  // Fetch invoices from API
  const fetchInvoices = async (page = 1) => {
    try {
      setLoading(true)
      setError(null)
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "10",
        ...(filters.status !== "all" && { status: filters.status }),
        ...(filters.search && { search: filters.search })
      })

      const response = await fetch(`/api/admin/invoices?${params}`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch invoices: ${response.status}`)
      }

      const data = await response.json()
      
      setInvoices(data.invoices.map((invoice: any) => ({
        ...invoice,
        date: new Date(invoice.date),
        dueDate: invoice.dueDate ? new Date(invoice.dueDate) : null,
        paidAt: invoice.paidAt ? new Date(invoice.paidAt) : null
      })))
      
      setPagination({
        currentPage: data.currentPage,
        totalPages: data.totalPages,
        totalCount: data.totalCount
      })
      
    } catch (err) {
      console.error('Error fetching invoices:', err)
      setError('Failed to load invoices. Please try again.')
      setInvoices([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInvoices(1)
  }, [filters])

  const handlePageChange = (page: number) => {
    fetchInvoices(page)
  }

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ ...prev, status }))
  }

  const handleSearch = (search: string) => {
    setFilters(prev => ({ ...prev, search }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Invoices</h3>
          <p className="text-sm text-muted-foreground">
            Manage and track all billing invoices ({pagination.totalCount} total)
          </p>
        </div>
        <Button onClick={() => {
          console.log("Create Invoice clicked")
          // TODO: Implement create invoice modal
        }} className="gap-2">
          <PlusCircle className="h-4 w-4" />
          Create Invoice
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Search invoices..."
            value={filters.search}
            onChange={(e) => handleSearch(e.target.value)}
            className="max-w-sm w-full"
          />
        </div>
        <Select value={filters.status} onValueChange={handleStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="PAID">Paid</SelectItem>
            <SelectItem value="OVERDUE">Overdue</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600">{error}</div>
          </CardContent>
        </Card>
      )}

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Institution</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  Loading invoices...
                </TableCell>
              </TableRow>
            ) : invoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                  No invoices found
                </TableCell>
              </TableRow>
            ) : (
              invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{invoice.institution}</div>
                      {invoice.parentEmail && (
                        <div className="text-sm text-muted-foreground">{invoice.parentEmail}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{invoice.planName || "-"}</TableCell>
                  <TableCell>{formatCurrency(invoice.amount, invoice.currency)}</TableCell>
                  <TableCell>
                    <Badge variant={
                      invoice.status === "PAID" ? "default" : 
                      invoice.status === "PENDING" ? "outline" : 
                      invoice.status === "OVERDUE" ? "secondary" :
                      "destructive"
                    }>
                      {invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{format(invoice.date, 'MMM dd, yyyy')}</TableCell>
                  <TableCell>
                    {invoice.dueDate ? format(invoice.dueDate, 'MMM dd, yyyy') : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          console.log("View Invoice clicked for:", invoice.invoiceNumber)
                          // TODO: Implement invoice view functionality
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Invoice
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          console.log("Download PDF clicked for:", invoice.invoiceNumber)
                          // TODO: Implement PDF download functionality
                        }}>
                          <Download className="mr-2 h-4 w-4" />
                          Download PDF
                        </DropdownMenuItem>
                        {invoice.status === "PENDING" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => {
                              console.log("Mark as Paid clicked for:", invoice.invoiceNumber)
                              // TODO: Implement mark as paid functionality
                            }}>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Mark as Paid
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        
        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4">
            <div className="text-sm text-muted-foreground">
              Showing {((pagination.currentPage - 1) * 10) + 1} to {Math.min(pagination.currentPage * 10, pagination.totalCount)} of {pagination.totalCount} invoices
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={pagination.currentPage <= 1}
              >
                Previous
              </Button>
              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  const page = i + 1
                  return (
                    <Button
                      key={page}
                      variant={pagination.currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(page)}
                    >
                      {page}
                    </Button>
                  )
                })}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={pagination.currentPage >= pagination.totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

// Payment Methods Tab Component
function PaymentMethodsTabContent() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [addFormData, setAddFormData] = useState({
    type: "card",
    parentId: "",
    cardLast4: "",
    cardBrand: "",
    cardExpMonth: "",
    cardExpYear: "",
    isDefault: false
  })

  // Fetch payment methods from API
  const fetchPaymentMethods = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('/api/admin/payment-methods')
      
      if (!response.ok) {
        throw new Error(`Failed to fetch payment methods: ${response.status}`)
      }

      const data = await response.json()
      
      setPaymentMethods(data.paymentMethods.map((method: any) => ({
        ...method,
        createdAt: new Date(method.createdAt),
        updatedAt: new Date(method.updatedAt)
      })))
      
    } catch (err) {
      console.error('Error fetching payment methods:', err)
      setError('Failed to load payment methods. Please try again.')
      setPaymentMethods([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPaymentMethods()
  }, [])

  // Handle add payment method
  const handleAddPaymentMethod = async () => {
    try {
      if (!addFormData.type || !addFormData.parentId) {
        alert('Please fill in all required fields')
        return
      }

      setLoading(true)
      
      const response = await fetch('/api/admin/payment-methods', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: addFormData.type,
          parentId: addFormData.parentId,
          cardLast4: addFormData.cardLast4 || undefined,
          cardBrand: addFormData.cardBrand || undefined,
          cardExpMonth: addFormData.cardExpMonth ? parseInt(addFormData.cardExpMonth) : undefined,
          cardExpYear: addFormData.cardExpYear ? parseInt(addFormData.cardExpYear) : undefined,
          isDefault: addFormData.isDefault
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to add payment method')
      }

      await fetchPaymentMethods()
      setIsAddModalOpen(false)
      setAddFormData({
        type: "card",
        parentId: "",
        cardLast4: "",
        cardBrand: "",
        cardExpMonth: "",
        cardExpYear: "",
        isDefault: false
      })
      
    } catch (err) {
      console.error('Error adding payment method:', err)
      alert(`Error: ${err instanceof Error ? err.message : 'Failed to add payment method'}`)
    } finally {
      setLoading(false)
    }
  }

  // Handle set as default
  const handleSetAsDefault = async (methodId: string) => {
    try {
      const response = await fetch('/api/admin/payment-methods', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: methodId,
          isDefault: true
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update payment method')
      }

      await fetchPaymentMethods()
      
    } catch (err) {
      console.error('Error setting default payment method:', err)
      alert(`Error: ${err instanceof Error ? err.message : 'Failed to update payment method'}`)
    }
  }

  // Handle remove payment method
  const handleRemovePaymentMethod = async (methodId: string) => {
    if (!confirm('Are you sure you want to remove this payment method?')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/payment-methods?id=${methodId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to remove payment method')
      }

      await fetchPaymentMethods()
      
    } catch (err) {
      console.error('Error removing payment method:', err)
      alert(`Error: ${err instanceof Error ? err.message : 'Failed to remove payment method'}`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Payment Methods</h3>
          <p className="text-sm text-muted-foreground">
            Manage accepted payment methods and configurations ({paymentMethods.length} active)
          </p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)} className="gap-2">
          <PlusCircle className="h-4 w-4" />
          Add Payment Method
        </Button>
      </div>

      {error && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600">{error}</div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {loading ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">Loading payment methods...</div>
            </CardContent>
          </Card>
        ) : paymentMethods.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-muted-foreground">
                No payment methods configured yet
              </div>
            </CardContent>
          </Card>
        ) : (
          paymentMethods.map((method) => (
            <Card key={method.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted flex-shrink-0">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium">{method.details.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {method.type.replace('_', ' ').toUpperCase()}
                        {method.isDefault && " • Default"}
                        {!method.isActive && " • Inactive"}
                      </div>
                      <div className="text-xs text-muted-foreground break-words">
                        {method.parentName} ({method.parentEmail})
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => {
                        console.log("Edit payment method clicked for:", method.id)
                        // TODO: Implement edit payment method functionality
                      }}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      {!method.isDefault && method.isActive && (
                        <DropdownMenuItem onClick={() => handleSetAsDefault(method.id)}>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Set as Default
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        className="text-red-600" 
                        onClick={() => handleRemovePaymentMethod(method.id)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Payment Method Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Payment Method</DialogTitle>
            <DialogDescription>
              Configure a new payment method for the platform
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="type">Payment Type *</Label>
              <Select
                value={addFormData.type}
                onValueChange={(value) => setAddFormData(prev => ({ ...prev, type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="card">Credit/Debit Card</SelectItem>
                  <SelectItem value="mobile_money">Mobile Money</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="parentId">Parent User ID *</Label>
              <Input
                id="parentId"
                value={addFormData.parentId}
                onChange={(e) => setAddFormData(prev => ({ ...prev, parentId: e.target.value }))}
                placeholder="Enter parent user ID"
              />
            </div>

            {addFormData.type === "card" && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="cardBrand">Card Brand</Label>
                    <Select
                      value={addFormData.cardBrand}
                      onValueChange={(value) => setAddFormData(prev => ({ ...prev, cardBrand: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select brand" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="visa">Visa</SelectItem>
                        <SelectItem value="mastercard">Mastercard</SelectItem>
                        <SelectItem value="amex">American Express</SelectItem>
                        <SelectItem value="discover">Discover</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="cardLast4">Last 4 Digits</Label>
                    <Input
                      id="cardLast4"
                      value={addFormData.cardLast4}
                      onChange={(e) => setAddFormData(prev => ({ ...prev, cardLast4: e.target.value }))}
                      placeholder="1234"
                      maxLength={4}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="cardExpMonth">Exp Month</Label>
                    <Input
                      id="cardExpMonth"
                      type="number"
                      min="1"
                      max="12"
                      value={addFormData.cardExpMonth}
                      onChange={(e) => setAddFormData(prev => ({ ...prev, cardExpMonth: e.target.value }))}
                      placeholder="12"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="cardExpYear">Exp Year</Label>
                    <Input
                      id="cardExpYear"
                      type="number"
                      min={new Date().getFullYear()}
                      max={new Date().getFullYear() + 10}
                      value={addFormData.cardExpYear}
                      onChange={(e) => setAddFormData(prev => ({ ...prev, cardExpYear: e.target.value }))}
                      placeholder="2026"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isDefault"
                checked={addFormData.isDefault}
                onCheckedChange={(checked) => 
                  setAddFormData(prev => ({ ...prev, isDefault: !!checked }))
                }
              />
              <Label htmlFor="isDefault">Set as default payment method</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddPaymentMethod} disabled={loading}>
              {loading ? "Adding..." : "Add Payment Method"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function BillingPage() {
  const [activeTab, setActiveTab] = useState("overview")
  const [dateFilter, setDateFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set())
  const [billingData, setBillingData] = useState<{
    transactions: Transaction[],
    subscriptions: SubscriptionPlan[],
    groupedSubscriptions?: GroupedSubscription[],
    stats: {
      totalRevenue: number,
      activeSubscriptions: number,
      pendingPayments: number,
      revenueGrowth: number
    }
  }>({
    transactions: [],
    subscriptions: [],
    groupedSubscriptions: [],
    stats: {
      totalRevenue: 0,
      activeSubscriptions: 0,
      pendingPayments: 0,
      revenueGrowth: 0
    }
  })
  
  // Fetch billing data from our API route
  useEffect(() => {
    const fetchBillingData = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          dateRange: dateFilter === "today" ? "1" : dateFilter === "week" ? "7" : dateFilter === "month" ? "30" : "365",
          status: statusFilter,
          category: categoryFilter
        });
        
        const response = await fetch(`/api/admin/billing?${params}`);
        
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        setBillingData(data);
        setError(null);
      } catch (err) {
        console.error('Error fetching billing data:', err);
        setError('Failed to load billing data. Please try again later.');
        // Fallback to mock data on error for development
        setBillingData({
          transactions: [],
          subscriptions: [],
          stats: {
            totalRevenue: 0,
            activeSubscriptions: 0,
            pendingPayments: 0,
            revenueGrowth: 0
          }
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchBillingData();
  }, [dateFilter, statusFilter, categoryFilter]);
  
  // Format currency helper function
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2
    }).format(amount);
  }

  // Toggle expand/collapse for parent subscription groups
  const toggleParent = (parentId: string) => {
    setExpandedParents(prev => {
      const newSet = new Set(prev)
      if (newSet.has(parentId)) {
        newSet.delete(parentId)
      } else {
        newSet.add(parentId)
      }
      return newSet
    })
  }

  // Use the data from API response
  const transactions = billingData.transactions;
  const subscriptions = billingData.subscriptions;
  const groupedSubscriptions = billingData.groupedSubscriptions || [];
  const stats = billingData.stats;

  // Loading state
  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold">Billing & Payments</h1>
          <p className="text-muted-foreground">
            Loading billing data...
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container mx-auto p-6 space-y-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold">Billing & Payments</h1>
        </div>
        <div className="flex flex-col items-center justify-center h-[400px] text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-2xl font-semibold mb-2">Error Loading Data</h2>
          <p className="text-gray-500 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    );
  }

  // Filter transactions based on selected filters
  const filteredTransactions = transactions.filter(transaction => {
    // Date filter
    if (dateFilter === "today" && !isToday(transaction.date)) return false;
    if (dateFilter === "week" && !isThisWeek(transaction.date)) return false;
    if (dateFilter === "month" && !isThisMonth(transaction.date)) return false;
    
    // Status filter
    if (statusFilter !== "all" && transaction.status !== statusFilter) return false;
    
    // Category filter
    if (categoryFilter !== "all" && transaction.category !== categoryFilter) return false;
    
    // Search filter
    if (searchQuery && !transactionMatchesSearch(transaction, searchQuery)) return false;
    
    return true;
  });

  // Helper functions for filtering
  function isToday(date: Date) {
    const today = new Date();
    return date.getDate() === today.getDate() && 
           date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear();
  }
  
  function isThisWeek(date: Date) {
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);
    return date >= weekAgo;
  }
  
  function isThisMonth(date: Date) {
    const today = new Date();
    const monthAgo = new Date(today);
    monthAgo.setMonth(today.getMonth() - 1);
    return date >= monthAgo;
  }
  
  function transactionMatchesSearch(transaction: Transaction, query: string) {
    const lowerQuery = query.toLowerCase();
    return (
      transaction.transactionId.toLowerCase().includes(lowerQuery) ||
      transaction.institution.toLowerCase().includes(lowerQuery) ||
      transaction.description.toLowerCase().includes(lowerQuery) ||
      transaction.method.toLowerCase().includes(lowerQuery)
    );
  }



  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold">Billing & Payments</h1>
        <p className="text-muted-foreground">
          Manage your institution's billing, subscriptions, and payment methods
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
              <ArrowUpRight className="h-4 w-4 text-green-500" />
              <span className="text-green-500">+{stats.revenueGrowth}%</span>
              <span>from last month</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeSubscriptions}</div>
            <div className="text-sm text-muted-foreground">
              Across {subscriptions.length} institutions
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingPayments}</div>
            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
              <span>Requiring attention</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Transaction</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(transactions.reduce((sum, t) => sum + t.amount, 0) / transactions.length)}
            </div>
            <div className="text-sm text-muted-foreground">
              Over last 30 days
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full md:w-auto grid-cols-3 md:grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
          <TabsTrigger value="plans">Plans</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payment-methods">Payment Methods</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Recent Transactions */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Transactions</CardTitle>
                  <Button variant="ghost" size="sm" className="gap-1 text-xs" asChild>
                    <a href="/admin/billing/transactions">
                      View All
                      <ChevronDown className="h-3 w-3 rotate-[-90deg]" />
                    </a>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-0">
                <ScrollArea className="h-[300px]">
                  <div className="flex flex-col">
                    {transactions.slice(0, 5).map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between border-b py-3 px-6 last:border-0"
                      >
                        <div className="grid gap-1">
                          <div className="font-medium">{transaction.institution}</div>
                          <div className="text-sm text-muted-foreground">{transaction.description}</div>
                          <div className="text-xs text-muted-foreground">
                            {format(transaction.date, 'MMM dd, yyyy')} · {transaction.method}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={transaction.status === "completed" ? "text-green-500" : transaction.status === "pending" ? "text-amber-500" : "text-red-500"}>
                            {formatCurrency(transaction.amount)}
                          </span>
                          <Badge variant={transaction.status === "completed" ? "default" : transaction.status === "pending" ? "outline" : "destructive"}>
                            {transaction.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                  <ScrollBar orientation="vertical" />
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Active Subscriptions - Grouped by Parent */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle>Active Subscriptions</CardTitle>
                  <Button variant="ghost" size="sm" className="gap-1 text-xs" asChild>
                    <a href="/admin/billing/subscriptions">
                      View All
                      <ChevronDown className="h-3 w-3 rotate-[-90deg]" />
                    </a>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-0">
                <ScrollArea className="h-[300px]">
                  <div className="flex flex-col">
                    {groupedSubscriptions.slice(0, 10).map((parentGroup) => (
                      <div key={parentGroup.parentId} className="border-b last:border-0">
                        {/* Parent Row */}
                        <div
                          className="flex items-center justify-between py-3 px-6 cursor-pointer hover:bg-muted/50 transition-colors"
                          onClick={() => toggleParent(parentGroup.parentId)}
                        >
                          <div className="flex items-center gap-2 flex-1">
                            <ChevronDown 
                              className={`h-4 w-4 transition-transform text-muted-foreground ${
                                expandedParents.has(parentGroup.parentId) ? 'rotate-0' : '-rotate-90'
                              }`}
                            />
                            <div className="grid gap-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{parentGroup.parentName}</span>
                                <CheckCircle className="h-3 w-3 text-green-500" />
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {parentGroup.subscriptionCount} student{parentGroup.subscriptionCount !== 1 ? 's' : ''}
                                {parentGroup.parentEmail && ` · ${parentGroup.parentEmail}`}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold">{formatCurrency(parentGroup.totalAmount)}</div>
                            <div className="text-xs text-muted-foreground">Total</div>
                          </div>
                        </div>
                        
                        {/* Expanded Student Rows */}
                        {expandedParents.has(parentGroup.parentId) && (
                          <div className="bg-muted/30">
                            {parentGroup.subscriptions.map((sub) => (
                              <div
                                key={sub.id}
                                className="flex items-center justify-between py-2 px-6 pl-12 border-t border-border/50"
                              >
                                <div className="grid gap-1 flex-1">
                                  <div className="flex items-center gap-2">
                                    <User className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-sm font-medium">{sub.studentName}</span>
                                    <Badge variant="outline" className="text-xs">Grade {sub.studentGrade}</Badge>
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {sub.planName} · {sub.billingPeriod}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Next billing: {format(new Date(sub.currentPeriodEnd), 'MMM dd, yyyy')}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-medium text-sm">{formatCurrency(sub.amount)}</div>
                                  <div className="text-xs text-muted-foreground capitalize">
                                    /{sub.billingPeriod === "monthly" ? "mo" : sub.billingPeriod === "yearly" ? "yr" : "term"}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <ScrollBar orientation="vertical" />
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>All Transactions</CardTitle>
              <CardDescription>
                View and manage all payment transactions across your platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search transactions..."
                      className="pl-8 w-full"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <Select value={dateFilter} onValueChange={(value) => setDateFilter(value)}>
                      <SelectTrigger className="w-[120px]">
                        <SelectValue placeholder="Date" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All time</SelectItem>
                        <SelectItem value="today">Today</SelectItem>
                        <SelectItem value="week">This week</SelectItem>
                        <SelectItem value="month">This month</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value)}>
                      <SelectTrigger className="w-[120px]">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Select value={categoryFilter} onValueChange={(value) => setCategoryFilter(value)}>
                      <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All categories</SelectItem>
                        <SelectItem value="subscription">Subscription</SelectItem>
                        <SelectItem value="onetime">One-time</SelectItem>
                        <SelectItem value="exam">Exam fees</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <Button onClick={() => {
                  console.log("Export transactions clicked")
                  // TODO: Implement export transactions functionality
                }}>
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </div>
              
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[180px]">Transaction ID</TableHead>
                      <TableHead>Institution</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center">
                          No transactions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTransactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell className="font-medium">{transaction.transactionId}</TableCell>
                          <TableCell>{transaction.institution}</TableCell>
                          <TableCell>{format(transaction.date, 'MMM dd, yyyy')}</TableCell>
                          <TableCell>{transaction.method}</TableCell>
                          <TableCell className="capitalize">{transaction.category}</TableCell>
                          <TableCell className="text-right">{formatCurrency(transaction.amount)}</TableCell>
                          <TableCell>
                            <Badge variant={
                              transaction.status === "completed" ? "default" : 
                              transaction.status === "pending" ? "outline" : 
                              "destructive"
                            }>
                              {transaction.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Open menu</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => {
                                  console.log("View transaction details clicked for:", transaction.transactionId)
                                  // TODO: Implement view transaction details functionality
                                }}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View details
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => {
                                  console.log("Download receipt clicked for:", transaction.transactionId)
                                  // TODO: Implement download receipt functionality
                                }}>
                                  <Download className="mr-2 h-4 w-4" />
                                  Download receipt
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => {
                                  console.log("View institution clicked for:", transaction.institution)
                                  // TODO: Implement view institution functionality
                                }}>
                                  <Building className="mr-2 h-4 w-4" />
                                  View institution
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subscriptions Tab */}
        <TabsContent value="subscriptions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Active Subscriptions</CardTitle>
              <CardDescription>
                View and manage all active subscriptions grouped by parent
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parent / Student</TableHead>
                      <TableHead>Plan / Details</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Next Billing</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groupedSubscriptions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          No subscriptions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      groupedSubscriptions.map((parentGroup) => (
                        <>
                          {/* Parent Row */}
                          <TableRow 
                            key={parentGroup.parentId}
                            className="cursor-pointer hover:bg-muted/50 font-medium"
                            onClick={() => toggleParent(parentGroup.parentId)}
                          >
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <ChevronDown 
                                  className={`h-4 w-4 transition-transform ${
                                    expandedParents.has(parentGroup.parentId) ? 'rotate-0' : '-rotate-90'
                                  }`}
                                />
                                <div>
                                  <div className="font-semibold">{parentGroup.parentName}</div>
                                  {parentGroup.parentEmail && (
                                    <div className="text-xs text-muted-foreground">{parentGroup.parentEmail}</div>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {parentGroup.subscriptionCount} Student{parentGroup.subscriptionCount !== 1 ? 's' : ''}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-green-500" />
                                <span>Active</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="font-semibold">{formatCurrency(parentGroup.totalAmount)}</div>
                              <div className="text-xs text-muted-foreground">Total</div>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-muted-foreground">Multiple dates</span>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  console.log("View parent billing:", parentGroup.parentId)
                                }}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                          
                          {/* Expanded Student Rows */}
                          {expandedParents.has(parentGroup.parentId) && parentGroup.subscriptions.map((sub) => (
                            <TableRow key={sub.id} className="bg-muted/30">
                              <TableCell className="pl-12">
                                <div className="flex items-center gap-2">
                                  <User className="h-3 w-3 text-muted-foreground" />
                                  <div>
                                    <div className="font-medium">{sub.studentName}</div>
                                    <div className="text-xs text-muted-foreground">Grade {sub.studentGrade}</div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <div className="font-medium">{sub.planName}</div>
                                  <div className="text-xs text-muted-foreground capitalize">{sub.billingPeriod}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">{sub.status}</Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <div>{formatCurrency(sub.amount)}</div>
                                <div className="text-xs text-muted-foreground capitalize">
                                  /{sub.billingPeriod === "monthly" ? "mo" : sub.billingPeriod === "yearly" ? "yr" : "term"}
                                </div>
                              </TableCell>
                              <TableCell>
                                <span className="text-sm">{format(new Date(sub.currentPeriodEnd), 'MMM dd, yyyy')}</span>
                              </TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                      <MoreHorizontal className="h-4 w-4" />
                                      <span className="sr-only">Open menu</span>
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => {
                                      console.log("View subscription details:", sub.id)
                                    }}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => {
                                      console.log("Manage subscription:", sub.id)
                                    }}>
                                      <Settings className="mr-2 h-4 w-4" />
                                      Manage
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem className="text-red-600" onClick={() => {
                                      console.log("Cancel subscription:", sub.id)
                                    }}>
                                      <XCircle className="mr-2 h-4 w-4" />
                                      Cancel subscription
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))}
                        </>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Plans Tab */}
        <TabsContent value="plans" className="space-y-6">
          <PlansTabContent />
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6">
          <InvoicesTabContent />
        </TabsContent>

        {/* Payment Methods Tab */}
        <TabsContent value="payment-methods" className="space-y-6">
          <PaymentMethodsTabContent />
        </TabsContent>


      </Tabs>
    </div>
  )
}
