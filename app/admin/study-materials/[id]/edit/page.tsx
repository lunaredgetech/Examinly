import { prisma } from '@/lib/prisma'
import EditStudyMaterialFormSimple from '../../../../../components/admin/edit-study-material-form-simple'

// Force dynamic rendering to always fetch fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function EditPage({ params }: { params: { id: string } }) {
  const id = params.id
  const item = await prisma.studyMaterial.findUnique({ where: { id }, include: { grade: true, course: true, class: true, creator: true } })
  if (!item) return (<div className="container mx-auto p-6"><h1 className="text-2xl font-bold">Not found</h1></div>)

  // DEV DEBUG: server-only log to trace rendering and initialData composition
  // This log appears in the server terminal (next.js/node) only.
  try {
    // include raw fileUrl/filename (truncated) for debugging
    const fileUrlPreview = item.fileUrl ? (String(item.fileUrl).slice(0, 200)) : null
    // include a short content preview to disambiguate "no file" vs "has content"
    const contentPreview = (item as any).content ? String((item as any).content).slice(0, 200) : null
    console.log('[server][edit-page] rendering edit page for study-material', { id, hasContent: Boolean((item as any).content), contentPreview, hasFile: Boolean(item.fileUrl), fileUrlPreview, filename: item.filename ?? null, gradeId: item.gradeId, courseId: item.courseId, creatorId: item.creator?.id ?? null })
  } catch (e) { /* ignore logging errors */ }

  // Pass minimal initial data to the client component
  const initialData: any = {
    id: item.id,
    title: item.title,
    description: item.description,
    isPublic: item.isPublic,
    type: (item as any).type ?? 'NOTES',
    gradeId: item.gradeId ?? '',
    courseId: item.courseId ?? '',
    classId: item.classId ?? '',
    // Prisma client/types may not have the 'content' property in this build; read safely
    content: (item as any).content ?? '',
    fileUrl: item.fileUrl ?? '',
  filename: item.filename ?? '',
  mimeType: item.mimeType ?? '',
  size: item.size ?? 0,
  creatorName: item.creator?.name ?? item.creator?.email ?? null,
  }

  // Ensure we pass a plain JSON-serializable object to the client component.
  // This removes undefined/Date values that can cause the client to treat the prop as unusable
  // and trigger the fallback fetch in `EditStudyMaterialForm`.
  const safeInitialData = JSON.parse(JSON.stringify(initialData))

  // Debug: Log what we're passing to client component
  console.log('[server][edit-page] passing safeInitialData to client', { 
    id: safeInitialData.id, 
    hasTitle: !!safeInitialData.title,
    hasContent: !!safeInitialData.content,
    hasFileUrl: !!safeInitialData.fileUrl,
    gradeId: safeInitialData.gradeId,
    courseId: safeInitialData.courseId
  })

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">Edit Study Material</h1>
      <EditStudyMaterialFormSimple initialData={safeInitialData} />
    </div>
  )
}
