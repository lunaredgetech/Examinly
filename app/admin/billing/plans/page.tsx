"use client"

import { useEffect, useState } from "react"
import { 
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  MoreHorizontal,
  Search,
  Filter,
  DollarSign,
  Users,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  Settings
} from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"

interface SubscriptionPlan {
  id: string
  name: string
  description: string
  interval: "MONTHLY" | "QUARTERLY" | "YEARLY"
  intervalCount: number
  price: number
  currency: string
  maxStudents: number
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  isActive: boolean
  isVisible: boolean
  sortOrder: number
  trialDays: number
  createdAt: Date
  updatedAt: Date
  activeSubscriptions: number
}

interface PlanFormData {
  name: string
  description: string
  interval: "MONTHLY" | "QUARTERLY" | "YEARLY"
  intervalCount: number
  price: string
  currency: string
  maxStudents: string
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  isActive: boolean
  isVisible: boolean
  trialDays: string
}

const defaultFormData: PlanFormData = {
  name: "",
  description: "",
  interval: "MONTHLY",
  intervalCount: 1,
  price: "0",
  currency: "USD",
  maxStudents: "1",
  examAccess: true,
  studyMaterialAccess: true,
  practiceTestAccess: false,
  prioritySupport: false,
  advancedAnalytics: false,
  isActive: true,
  isVisible: true,
  trialDays: "0"
}

export default function SubscriptionPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all")
  const [filterInterval, setFilterInterval] = useState<"all" | "MONTHLY" | "QUARTERLY" | "YEARLY">("all")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [formData, setFormData] = useState<PlanFormData>(defaultFormData)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Debug modal state changes
  useEffect(() => {
    console.log("isCreateModalOpen changed to:", isCreateModalOpen)
  }, [isCreateModalOpen])

  // Mock data for development
  useEffect(() => {
    const mockPlans: SubscriptionPlan[] = [
      {
        id: "plan_1",
        name: "Basic Monthly",
        description: "Perfect for small families with 1-2 students",
        interval: "MONTHLY",
        intervalCount: 1,
        price: 19.99,
        currency: "USD",
        maxStudents: 2,
        examAccess: true,
        studyMaterialAccess: true,
        practiceTestAccess: false,
        prioritySupport: false,
        advancedAnalytics: false,
        isActive: true,
        isVisible: true,
        sortOrder: 1,
        trialDays: 7,
        createdAt: new Date("2025-01-15"),
        updatedAt: new Date("2025-01-15"),
        activeSubscriptions: 45
      },
      {
        id: "plan_2",
        name: "Family Yearly",
        description: "Best value for families with up to 5 students",
        interval: "YEARLY",
        intervalCount: 1,
        price: 199.99,
        currency: "USD",
        maxStudents: 5,
        examAccess: true,
        studyMaterialAccess: true,
        practiceTestAccess: true,
        prioritySupport: true,
        advancedAnalytics: true,
        isActive: true,
        isVisible: true,
        sortOrder: 2,
        trialDays: 14,
        createdAt: new Date("2025-01-10"),
        updatedAt: new Date("2025-02-01"),
        activeSubscriptions: 128
      },
      {
        id: "plan_3",
        name: "Premium Termly",
        description: "Per-term billing for academic calendar alignment",
        interval: "QUARTERLY",
        intervalCount: 1,
        price: 89.99,
        currency: "USD",
        maxStudents: 3,
        examAccess: true,
        studyMaterialAccess: true,
        practiceTestAccess: true,
        prioritySupport: false,
        advancedAnalytics: true,
        isActive: false,
        isVisible: false,
        sortOrder: 3,
        trialDays: 10,
        createdAt: new Date("2025-02-01"),
        updatedAt: new Date("2025-02-15"),
        activeSubscriptions: 23
      }
    ]
    setPlans(mockPlans)
    setLoading(false)
  }, [])

  const filteredPlans = plans.filter(plan => {
    const matchesSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         plan.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === "all" || 
                         (filterStatus === "active" && plan.isActive) ||
                         (filterStatus === "inactive" && !plan.isActive)
    const matchesInterval = filterInterval === "all" || plan.interval === filterInterval
    
    return matchesSearch && matchesStatus && matchesInterval
  })

  const validateForm = (data: PlanFormData): Record<string, string> => {
    const errors: Record<string, string> = {}
    
    if (!data.name.trim()) errors.name = "Plan name is required"
    if (!data.description.trim()) errors.description = "Description is required"
    if (!data.price || parseFloat(data.price) < 0) errors.price = "Valid price is required"
    if (!data.maxStudents || parseInt(data.maxStudents) < 1) errors.maxStudents = "At least 1 student must be allowed"
    if (parseInt(data.trialDays) < 0) errors.trialDays = "Trial days cannot be negative"
    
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
        interval: formData.interval,
        intervalCount: formData.intervalCount,
        price: parseFloat(formData.price),
        currency: formData.currency,
        maxStudents: parseInt(formData.maxStudents),
        examAccess: formData.examAccess,
        studyMaterialAccess: formData.studyMaterialAccess,
        practiceTestAccess: formData.practiceTestAccess,
        prioritySupport: formData.prioritySupport,
        advancedAnalytics: formData.advancedAnalytics,
        isActive: formData.isActive,
        isVisible: formData.isVisible,
        trialDays: parseInt(formData.trialDays)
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
        setFormData(defaultFormData)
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
      const response = await fetch(`/api/admin/subscription-plans/${selectedPlan.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          interval: formData.interval,
          intervalCount: formData.intervalCount,
          price: parseFloat(formData.price),
          currency: formData.currency,
          maxStudents: parseInt(formData.maxStudents),
          examAccess: formData.examAccess,
          studyMaterialAccess: formData.studyMaterialAccess,
          practiceTestAccess: formData.practiceTestAccess,
          prioritySupport: formData.prioritySupport,
          advancedAnalytics: formData.advancedAnalytics,
          isActive: formData.isActive,
          isVisible: formData.isVisible,
          trialDays: parseInt(formData.trialDays)
        }),
      })

      if (response.ok) {
        const updatedPlan = await response.json()
        setPlans(prev => prev.map(p => p.id === selectedPlan.id ? updatedPlan : p))
        setIsEditModalOpen(false)
        setSelectedPlan(null)
        setFormData(defaultFormData)
        setFormErrors({})
      } else {
        console.error('Failed to update plan:', response.statusText)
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
        console.error('Failed to delete plan:', response.statusText)
      }
    } catch (error) {
      console.error("Error deleting plan:", error)
    }
  }

  const handleToggleVisibility = async (planId: string, isVisible: boolean) => {
    try {
      const response = await fetch(`/api/admin/subscription-plans/${planId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isVisible }),
      })

      if (response.ok) {
        const updatedPlan = await response.json()
        setPlans(prev => prev.map(p => 
          p.id === planId ? updatedPlan : p
        ))
      } else {
        console.error('Failed to toggle visibility:', response.statusText)
      }
    } catch (error) {
      console.error("Error toggling visibility:", error)
    }
  }

  const handleToggleStatus = async (planId: string, isActive: boolean) => {
    try {
      const response = await fetch(`/api/admin/subscription-plans/${planId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive }),
      })

      if (response.ok) {
        const updatedPlan = await response.json()
        setPlans(prev => prev.map(p => 
          p.id === planId ? updatedPlan : p
        ))
      } else {
        console.error('Failed to toggle status:', response.statusText)
      }
    } catch (error) {
      console.error("Error toggling status:", error)
    }
  }

  const openEditModal = (plan: SubscriptionPlan) => {
    console.log("Opening edit modal for plan:", plan)
    setSelectedPlan(plan)
    setFormData({
      name: plan.name,
      description: plan.description,
      interval: plan.interval,
      intervalCount: plan.intervalCount,
      price: plan.price.toString(),
      currency: plan.currency,
      maxStudents: plan.maxStudents.toString(),
      examAccess: plan.examAccess,
      studyMaterialAccess: plan.studyMaterialAccess,
      practiceTestAccess: plan.practiceTestAccess,
      prioritySupport: plan.prioritySupport,
      advancedAnalytics: plan.advancedAnalytics,
      isActive: plan.isActive,
      isVisible: plan.isVisible,
      trialDays: plan.trialDays.toString()
    })
    setFormErrors({})
    setIsEditModalOpen(true)
    console.log("Edit modal state set to open:", true)
  }

  const getIntervalLabel = (interval: string, count: number) => {
    const labels = {
      MONTHLY: count === 1 ? "Monthly" : `Every ${count} months`,
      QUARTERLY: count === 1 ? "Quarterly" : `Every ${count} quarters`,
      YEARLY: count === 1 ? "Yearly" : `Every ${count} years`
    }
    return labels[interval as keyof typeof labels] || interval
  }

  const getStatusIcon = (isActive: boolean) => {
    return isActive ? (
      <CheckCircle className="h-4 w-4 text-green-600" />
    ) : (
      <XCircle className="h-4 w-4 text-red-600" />
    )
  }

  const PlanFormModal = ({ isOpen, onClose, onSubmit, title, submitText }: {
    isOpen: boolean
    onClose: () => void
    onSubmit: () => void
    title: string
    submitText: string
  }) => {
    console.log("PlanFormModal rendered with isOpen:", isOpen)
    return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Configure the subscription plan details and features.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Basic Information */}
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
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="KES">KES (KSh)</SelectItem>
                    <SelectItem value="EUR">EUR (€)</SelectItem>
                    <SelectItem value="GBP">GBP (£)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description of what this plan includes"
                className={formErrors.description ? "border-red-500" : ""}
              />
              {formErrors.description && <p className="text-sm text-red-500">{formErrors.description}</p>}
            </div>
          </div>

          <Separator />

          {/* Pricing & Billing */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Pricing & Billing</h3>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  placeholder="0.00"
                  className={formErrors.price ? "border-red-500" : ""}
                />
                {formErrors.price && <p className="text-sm text-red-500">{formErrors.price}</p>}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="interval">Billing Interval</Label>
                <Select
                  value={formData.interval}
                  onValueChange={(value: "MONTHLY" | "QUARTERLY" | "YEARLY") => 
                    setFormData(prev => ({ ...prev, interval: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MONTHLY">Monthly</SelectItem>
                    <SelectItem value="QUARTERLY">Quarterly (Termly)</SelectItem>
                    <SelectItem value="YEARLY">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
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
            </div>
          </div>

          <Separator />

          {/* Plan Features */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Plan Features</h3>
            
            <div className="space-y-2">
              <Label htmlFor="maxStudents">Maximum Students *</Label>
              <Input
                id="maxStudents"
                type="number"
                min="1"
                value={formData.maxStudents}
                onChange={(e) => setFormData(prev => ({ ...prev, maxStudents: e.target.value }))}
                placeholder="1"
                className={formErrors.maxStudents ? "border-red-500" : ""}
              />
              {formErrors.maxStudents && <p className="text-sm text-red-500">{formErrors.maxStudents}</p>}
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="examAccess">Exam Access</Label>
                  <p className="text-sm text-muted-foreground">Access to take exams</p>
                </div>
                <Switch
                  id="examAccess"
                  checked={formData.examAccess}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, examAccess: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="studyMaterialAccess">Study Materials</Label>
                  <p className="text-sm text-muted-foreground">Access to study materials and resources</p>
                </div>
                <Switch
                  id="studyMaterialAccess"
                  checked={formData.studyMaterialAccess}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, studyMaterialAccess: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="practiceTestAccess">Practice Tests</Label>
                  <p className="text-sm text-muted-foreground">Access to practice tests and mock exams</p>
                </div>
                <Switch
                  id="practiceTestAccess"
                  checked={formData.practiceTestAccess}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, practiceTestAccess: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="prioritySupport">Priority Support</Label>
                  <p className="text-sm text-muted-foreground">Priority customer support</p>
                </div>
                <Switch
                  id="prioritySupport"
                  checked={formData.prioritySupport}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, prioritySupport: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="advancedAnalytics">Advanced Analytics</Label>
                  <p className="text-sm text-muted-foreground">Detailed progress analytics and insights</p>
                </div>
                <Switch
                  id="advancedAnalytics"
                  checked={formData.advancedAnalytics}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, advancedAnalytics: checked }))}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Plan Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Plan Settings</h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="isActive">Active Plan</Label>
                  <p className="text-sm text-muted-foreground">Whether this plan can be subscribed to</p>
                </div>
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="isVisible">Visible to Parents</Label>
                  <p className="text-sm text-muted-foreground">Show this plan in the parent dashboard</p>
                </div>
                <Switch
                  id="isVisible"
                  checked={formData.isVisible}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isVisible: checked }))}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit}>
            {submitText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Subscription Plans</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage subscription plans that parents can choose from
          </p>
        </div>
        <Button onClick={() => {
          console.log("Create Plan button clicked")
          alert("Create Plan button clicked!")
          setIsCreateModalOpen(true)
        }} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Plan
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Plans</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{plans.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Plans</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {plans.filter(p => p.isActive).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Subscribers</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {plans.reduce((acc, p) => acc + p.activeSubscriptions, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Monthly Revenue</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  ${plans.reduce((acc, p) => {
                    const monthlyPrice = p.interval === "YEARLY" ? p.price / 12 : 
                                      p.interval === "QUARTERLY" ? p.price / 3 : p.price
                    return acc + (monthlyPrice * p.activeSubscriptions)
                  }, 0).toFixed(0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search plans..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filterInterval} onValueChange={(value: any) => setFilterInterval(value)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by interval" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Intervals</SelectItem>
                <SelectItem value="MONTHLY">Monthly</SelectItem>
                <SelectItem value="QUARTERLY">Quarterly</SelectItem>
                <SelectItem value="YEARLY">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Plans Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan Details</TableHead>
                <TableHead>Pricing</TableHead>
                <TableHead>Features</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Subscribers</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPlans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{plan.name}</h3>
                        {!plan.isVisible && <EyeOff className="h-4 w-4 text-gray-400" />}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {plan.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline">
                          {plan.maxStudents} student{plan.maxStudents > 1 ? 's' : ''}
                        </Badge>
                        {plan.trialDays > 0 && (
                          <Badge variant="secondary">
                            {plan.trialDays} day trial
                          </Badge>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  
                  <TableCell>
                    <div>
                      <p className="font-semibold">
                        ${plan.price.toFixed(2)} {plan.currency}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {getIntervalLabel(plan.interval, plan.intervalCount)}
                      </p>
                    </div>
                  </TableCell>
                  
                  <TableCell>
                    <div className="space-y-1">
                      {plan.examAccess && <Badge variant="outline" className="text-xs mr-1">Exams</Badge>}
                      {plan.studyMaterialAccess && <Badge variant="outline" className="text-xs mr-1">Materials</Badge>}
                      {plan.practiceTestAccess && <Badge variant="outline" className="text-xs mr-1">Practice</Badge>}
                      {plan.prioritySupport && <Badge variant="outline" className="text-xs mr-1">Support</Badge>}
                      {plan.advancedAnalytics && <Badge variant="outline" className="text-xs mr-1">Analytics</Badge>}
                    </div>
                  </TableCell>
                  
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(plan.isActive)}
                      <span className="text-sm">
                        {plan.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    {plan.isVisible ? (
                      <Badge variant="secondary" className="text-xs mt-1">Visible</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs mt-1">Hidden</Badge>
                    )}
                  </TableCell>
                  
                  <TableCell>
                    <div>
                      <p className="font-semibold">{plan.activeSubscriptions}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        ${(plan.price * plan.activeSubscriptions).toFixed(0)}/period
                      </p>
                    </div>
                  </TableCell>
                  
                  <TableCell>
                    <div>
                      <p className="text-sm">{format(plan.updatedAt, 'MMM dd, yyyy')}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {format(plan.updatedAt, 'h:mm a')}
                      </p>
                    </div>
                  </TableCell>
                  
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Open menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditModal(plan)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Plan
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleToggleVisibility(plan.id, !plan.isVisible)}
                        >
                          {plan.isVisible ? (
                            <>
                              <EyeOff className="mr-2 h-4 w-4" />
                              Hide from Parents
                            </>
                          ) : (
                            <>
                              <Eye className="mr-2 h-4 w-4" />
                              Show to Parents
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleToggleStatus(plan.id, !plan.isActive)}
                        >
                          {plan.isActive ? (
                            <>
                              <XCircle className="mr-2 h-4 w-4" />
                              Deactivate Plan
                            </>
                          ) : (
                            <>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Activate Plan
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => handleDeletePlan(plan.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Plan
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {filteredPlans.length === 0 && (
            <div className="text-center py-12">
              <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">No plans found</h3>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                {plans.length === 0 
                  ? "Get started by creating your first subscription plan."
                  : "Try adjusting your search or filter criteria."
                }
              </p>
              {plans.length === 0 && (
                <Button onClick={() => {
                  console.log("Empty state Create Plan button clicked")
                  alert("Empty state Create Plan button clicked!")
                  setIsCreateModalOpen(true)
                }} className="mt-4 gap-2">
                  <Plus className="h-4 w-4" />
                  Create Plan
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Plan Modal */}
      <PlanFormModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          console.log("Create modal onClose called")
          setIsCreateModalOpen(false)
          setFormData(defaultFormData)
          setFormErrors({})
        }}
        onSubmit={handleCreatePlan}
        title="Create New Subscription Plan"
        submitText="Create Plan"
      />

      {/* Edit Plan Modal */}
      <PlanFormModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setSelectedPlan(null)
          setFormData(defaultFormData)
          setFormErrors({})
        }}
        onSubmit={handleEditPlan}
        title="Edit Subscription Plan"
        submitText="Update Plan"
      />
    </div>
  )
}