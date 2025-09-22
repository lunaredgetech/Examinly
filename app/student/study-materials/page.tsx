"use client"

import StudyMaterialsViewer from '@/components/common/study-materials-viewer'
import { SubscriptionGuard } from "@/components/subscription-guard"

export default function StudentStudyMaterialsPage() {
  return (
    <SubscriptionGuard resourceType="study_material">
      <div className="container mx-auto p-6">
        <StudyMaterialsViewer apiPath={'/api/student/study-materials'} />
      </div>
    </SubscriptionGuard>
  )
}
