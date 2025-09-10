interface ApiResponse<T = any> {
  success: boolean
  message?: string
  data?: T
  error?: string
  details?: any[]
}

class ApiClient {
  private baseUrl: string

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || ""
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}/api${endpoint}`

    const config: RequestInit = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(url, config)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`)
      }

      return data
    } catch (error) {
      console.error("API request failed:", error)
      throw error
    }
  }

  // Parent registration
  async registerParent(data: {
    parent: {
      name: string
      email: string
      phone: string
      password: string
    }
    students: Array<{
      name: string
      classId: string
      username: string
      password: string
    }>
    plan: {
      planType: string
      amount: number
    }
    payment: {
      phoneNumber?: string
      paymentMethod: string
    }
  }) {
    return this.request("/auth/register/parent", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  // Institution registration
  async registerInstitution(data: {
    institution: {
      name: string
      ownerName: string
      ownerEmail: string
      password: string
    }
    plan: {
      planType: string
      studentSlots: number
      amount: number
    }
    payment: {
      phoneNumber?: string
      paymentMethod: string
    }
  }) {
    return this.request("/auth/register/institution", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  // Student registration
  async registerStudent(data: {
    inviteCode: string
    student: {
      name: string
      username: string
      password: string
      classId: string
    }
  }) {
    return this.request("/auth/register/student", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  // Verify invite code
  async verifyInviteCode(inviteCode: string) {
    return this.request("/auth/verify-invite", {
      method: "POST",
      body: JSON.stringify({ inviteCode }),
    })
  }

  // Get classes
  async getClasses() {
    return this.request("/auth/classes")
  }
}

export const apiClient = new ApiClient()
