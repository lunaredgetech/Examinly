'use client'

import { ComprehensiveExamBuilder } from '@/components/admin/comprehensive-exam-builder'
import { useRouter } from 'next/navigation'

export default function EditExamPage({ params }: { params: { id: string } }) {
  const router = useRouter()

  const handleSuccess = () => {
    // Navigate back to exams list after successful save
    router.push('/admin/exams')
  }

  return (
    <div className="min-h-screen bg-background">
      <ComprehensiveExamBuilder 
        examId={params.id} 
        onSuccess={handleSuccess}
      />
    </div>
  )
}
