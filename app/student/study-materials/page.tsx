"use client"

import StudyMaterialsViewer from '@/components/common/study-materials-viewer'

export default function StudentStudyMaterialsPage() {
  return (
    <div className="container mx-auto p-6">
      <StudyMaterialsViewer apiPath={'/api/student/study-materials'} />
    </div>
  )
}
