import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { checkSubscriptionAccess } from '@/lib/subscription-access'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Lock, CreditCard, AlertTriangle } from "lucide-react"

// Cache for 5 minutes, then revalidate in background
export const revalidate = 300

// Minimal server-side sanitizer to remove obviously dangerous content.
function sanitizeHtml(input: string) {
  if (!input) return ''
  let out = input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
  out = out.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
  out = out.replace(/\son[a-zA-Z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  out = out.replace(/href\s*=\s*("|')\s*javascript:[^"']*("|')/gi, 'href="#"')
  out = out.replace(/style\s*=\s*("|')([^"']*position\s*:\s*(?:fixed|absolute)[^"']*)("|')/gi, '')
  out = out.replace(/style\s*=\s*("|')([^"']*z-index\s*:\s*\d+[^"']*)("|')/gi, '')
  return out
}

export default async function StudentStudyMaterialPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  const id = params.id

  // Only authenticated users can view
  if (!session?.user) {
    return (
      <div className="container mx-auto p-6">
        <h1 className="text-2xl font-bold">Unauthorized</h1>
        <p>Please sign in to view this study material.</p>
      </div>
    )
  }

  // Check subscription access for students
  let parentId = session.user.id
  if (session.user.role === 'STUDENT') {
    const student = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { parentId: true }
    })
    
    if (!student?.parentId) {
      return (
        <div className="container mx-auto p-6">
          <Card className="max-w-md mx-auto">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 p-3 bg-orange-100 rounded-full w-fit">
                <Lock className="h-8 w-8 text-orange-600" />
              </div>
              <CardTitle className="text-xl">Access Restricted</CardTitle>
            </CardHeader>
            <CardContent>
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  No parent account associated. Please contact your parent to set up your account.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>
      )
    }
    
    parentId = student.parentId
  }

  // Check subscription access
  const accessResult = await checkSubscriptionAccess(parentId, 'study_material')
  
  if (!accessResult.hasAccess) {
    return (
      <div className="container mx-auto p-6">
        <Card className="max-w-md mx-auto">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 bg-orange-100 rounded-full w-fit">
              <Lock className="h-8 w-8 text-orange-600" />
            </div>
            <CardTitle className="text-xl">Subscription Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {accessResult.reason || "You need a valid subscription to access study materials"}
              </AlertDescription>
            </Alert>

            <div className="text-center space-y-3">
              <p className="text-sm text-gray-600">
                {session.user.role === 'STUDENT' 
                  ? "Please ask your parent to upgrade your family subscription"
                  : "Upgrade your subscription to unlock this feature"
                }
              </p>
              
              {session.user.role === 'PARENT' && (
                <div className="space-y-2">
                  <Button asChild className="w-full">
                    <Link href="/parent/billing">
                      <CreditCard className="h-4 w-4 mr-2" />
                      Upgrade Subscription
                    </Link>
                  </Button>
                  <Button variant="outline" asChild className="w-full">
                    <Link href="/parent/dashboard">
                      Return to Dashboard
                    </Link>
                  </Button>
                </div>
              )}

              {session.user.role === 'STUDENT' && (
                <Button variant="outline" asChild className="w-full">
                  <Link href="/student/dashboard">
                    Return to Dashboard
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Fetch item and include relations
  const item = await prisma.studyMaterial.findUnique({ where: { id }, include: { creator: true, grade: true, course: true, class: true } })
  if (!item) return (<div className="container mx-auto p-6"><h1 className="text-2xl font-bold">Not found</h1></div>)

  // If the user is a student, enforce visibility: item must be public or match student's grade/class
  if (session.user.role === 'STUDENT') {
    const student = await prisma.user.findUnique({ where: { id: session.user.id }, select: { class: { select: { id: true, gradeId: true } } } })
    const studentClassId = student?.class?.id ?? null
    const studentGradeId = student?.class?.gradeId ?? null

    const isVisibleToStudent = Boolean(item.isPublic || item.gradeId === studentGradeId || item.classId === studentClassId)
    if (!isVisibleToStudent) {
      // hide existence to unauthorized students
      return (<div className="container mx-auto p-6"><h1 className="text-2xl font-bold">Not found</h1></div>)
    }
  }

  const fileUrl = item.fileUrl ?? null
  const isPdf = fileUrl && fileUrl.toLowerCase().endsWith('.pdf')
  const isImage = fileUrl && (fileUrl.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i))
  const contentHtml = item.content ? sanitizeHtml(item.content) : ''

  return (
    <div className="container mx-auto px-4 py-8">
      <article className="mx-auto max-w-3xl">
        <header className="mb-6">
          <h1 className="text-3xl font-bold leading-tight">{item.title}</h1>
          <div className="mt-2 text-sm text-muted-foreground">
            By {item.creator?.name || item.creator?.email} — {new Date(item.createdAt).toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            {item.course?.name ? `${item.course.name} • ` : ''}{item.grade?.name ? `Grade: ${item.grade.name}` : ''}{item.class?.name ? ` • Class: ${item.class.name}` : ''}
          </div>
        </header>

        <style>{`
          .study-material-article *[style*="position"]{ position: static !important }
          .study-material-article *[style*="z-index"]{ z-index: auto !important }
          .study-material-article iframe, .study-material-article object, .study-material-article embed { max-width: 100%; }
          .study-material-article img { max-width: 100%; height: auto; }
        `}</style>

        <div className="prose prose-lg study-material-article" style={{ maxWidth: 'none' }}>
          {contentHtml ? (
            <div dangerouslySetInnerHTML={{ __html: contentHtml }} />
          ) : fileUrl ? (
            <div>
              <p>This material has an attached file.</p>
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl} alt={item.title || 'Study material image'} />
              ) : isPdf ? (
                <div className="mt-4 border rounded">
                  <object data={fileUrl} type="application/pdf" width="100%" height={600} aria-label="PDF preview">
                    <p>PDF preview is not available in your browser. <a href={fileUrl} target="_blank" rel="noreferrer">Open file</a></p>
                  </object>
                </div>
              ) : (
                <p className="mt-2"><a href={fileUrl} target="_blank" rel="noreferrer" className="underline">Open attached file</a></p>
              )}
            </div>
          ) : (
            <div>
              <p>{item.description}</p>
            </div>
          )}
        </div>

        <footer className="mt-8">
          <Link href="/student/study-materials" className="text-sm underline">Back</Link>
        </footer>
      </article>
    </div>
  )
}
