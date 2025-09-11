import { prisma } from '@/lib/prisma'
import EditStudyMaterialForm from '../../../../../components/admin/edit-study-material-form'

export default async function EditPage({ params }: { params: { id: string } }) {
  const id = params.id
  const item = await prisma.studyMaterial.findUnique({ where: { id }, include: { grade: true, course: true } })
  if (!item) return (<div className="container mx-auto p-6"><h1 className="text-2xl font-bold">Not found</h1></div>)

  // Pass minimal initial data to the client component
  const initialData: any = {
    id: item.id,
    title: item.title,
    description: item.description,
    isPublic: item.isPublic,
    gradeId: item.gradeId ?? '',
    courseId: item.courseId ?? '',
    // Prisma client/types may not have the 'content' property in this build; read safely
    content: (item as any).content ?? '',
    fileUrl: item.fileUrl ?? '',
  filename: item.filename ?? '',
  mimeType: item.mimeType ?? '',
  size: item.size ?? 0,
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">Edit Study Material</h1>
      <EditStudyMaterialForm initialData={initialData} />
    </div>
  )
}
