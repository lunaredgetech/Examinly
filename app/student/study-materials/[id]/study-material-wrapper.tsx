"use client"

import { SubscriptionGuard } from "@/components/subscription-guard"
import StudyMaterialContent from './study-material-content'

interface StudyMaterialPageProps {
  params: { id: string }
}

export default function StudyMaterialPage({ params }: StudyMaterialPageProps) {
  return (
    <SubscriptionGuard resourceType="study_material">
      <StudyMaterialContent params={params} />
    </SubscriptionGuard>
  )
}