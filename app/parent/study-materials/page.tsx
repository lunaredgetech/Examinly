"use client"

import StudyMaterialsViewer from '@/components/common/study-materials-viewer'

export default function ParentStudyMaterialsPage() {
  // Parent API that respects parent's children/class/grade
  return (
    <div className="container mx-auto p-6">
      <StudyMaterialsViewer apiPath={'/api/parent/study-materials'} />
    </div>
  )
}
