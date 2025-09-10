import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function SettingsPage() {
  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col gap-2">
        <Heading as="h1">Settings</Heading>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      <Tabs defaultValue="account" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
        </TabsList>
        
        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>
                Update your account details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" defaultValue="John" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" defaultValue="Doe" />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" defaultValue="john.doe@example.com" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" type="tel" defaultValue="+1 (555) 123-4567" />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end space-x-4">
              <button className="px-4 py-2 border rounded-md text-sm">
                Cancel
              </button>
              <button className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
                Save Changes
              </button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Password</CardTitle>
              <CardDescription>
                Change your password
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input id="currentPassword" type="password" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input id="newPassword" type="password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input id="confirmPassword" type="password" />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <button className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
                Update Password
              </button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Manage how you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Email Notifications</h3>
                <div className="space-y-3">
                  {["Exam reminders", "Grade updates", "Assignment notifications", "Course announcements"].map((item) => (
                    <div key={item} className="flex items-center justify-between">
                      <Label htmlFor={`email-${item.toLowerCase().replace(/\s+/g, '-')}`}>{item}</Label>
                      <Switch id={`email-${item.toLowerCase().replace(/\s+/g, '-')}`} defaultChecked={true} />
                    </div>
                  ))}
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">SMS Notifications</h3>
                <div className="space-y-3">
                  {["Exam reminders", "Grade updates", "Important announcements"].map((item) => (
                    <div key={item} className="flex items-center justify-between">
                      <Label htmlFor={`sms-${item.toLowerCase().replace(/\s+/g, '-')}`}>{item}</Label>
                      <Switch id={`sms-${item.toLowerCase().replace(/\s+/g, '-')}`} defaultChecked={item === "Exam reminders"} />
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <button className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
                Save Preferences
              </button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="billing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Subscription</CardTitle>
              <CardDescription>
                Manage your subscription plan
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-primary/5 p-4 border border-primary/10">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-medium">Premium Family Plan</h3>
                    <p className="text-sm text-muted-foreground">Up to 5 students • All features included</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">$19.99/month</p>
                    <p className="text-sm text-muted-foreground">Renews on June 15, 2023</p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end gap-4">
                <button className="text-sm px-4 py-2 border rounded-md">
                  Cancel Subscription
                </button>
                <button className="text-sm px-4 py-2 bg-primary text-primary-foreground rounded-md">
                  Upgrade Plan
                </button>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
              <CardDescription>
                Update your payment information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border p-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-6 bg-blue-600 rounded"></div>
                    <div>
                      <p className="font-medium">Visa ending in 4242</p>
                      <p className="text-sm text-muted-foreground">Expires 09/2025</p>
                    </div>
                  </div>
                  <button className="text-sm text-primary hover:underline">
                    Edit
                  </button>
                </div>
              </div>
              
              <button className="w-full text-sm px-4 py-2 border border-dashed rounded-md text-muted-foreground hover:text-foreground">
                + Add new payment method
              </button>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Billing History</CardTitle>
              <CardDescription>
                View your recent invoices
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="px-4 py-3 text-left text-sm font-medium">Date</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Amount</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                      <th className="px-4 py-3 text-right text-sm font-medium">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {[
                      { date: "May 15, 2023", amount: "$19.99", status: "Paid" },
                      { date: "Apr 15, 2023", amount: "$19.99", status: "Paid" },
                      { date: "Mar 15, 2023", amount: "$19.99", status: "Paid" },
                    ].map((invoice, i) => (
                      <tr key={i} className="hover:bg-muted/30">
                        <td className="px-4 py-3 text-sm">{invoice.date}</td>
                        <td className="px-4 py-3 text-sm">{invoice.amount}</td>
                        <td className="px-4 py-3 text-sm">
                          <span className="inline-block px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs">
                            {invoice.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-right">
                          <button className="text-primary hover:underline">
                            Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="privacy" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Privacy Settings</CardTitle>
              <CardDescription>
                Manage your privacy preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Data Sharing</h3>
                    <p className="text-sm text-muted-foreground">
                      Allow sharing anonymized usage data to improve our services
                    </p>
                  </div>
                  <Switch id="data-sharing" defaultChecked={true} />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Marketing Communications</h3>
                    <p className="text-sm text-muted-foreground">
                      Receive updates about new features and promotional offers
                    </p>
                  </div>
                  <Switch id="marketing" defaultChecked={false} />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Third-Party Integrations</h3>
                    <p className="text-sm text-muted-foreground">
                      Allow third-party services to access your account data
                    </p>
                  </div>
                  <Switch id="third-party" defaultChecked={false} />
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h3 className="font-medium">Export Your Data</h3>
                <p className="text-sm text-muted-foreground">
                  Download a copy of your personal data
                </p>
                <button className="text-sm px-4 py-2 border rounded-md">
                  Request Data Export
                </button>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h3 className="font-medium text-destructive">Delete Account</h3>
                <p className="text-sm text-muted-foreground">
                  Permanently delete your account and all associated data
                </p>
                <button className="text-sm px-4 py-2 bg-destructive/10 text-destructive rounded-md hover:bg-destructive/20">
                  Delete Account
                </button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
