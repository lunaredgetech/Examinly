"use client"

import { CreateStudyMaterialForm } from '@/components/admin/create-study-material-form'

export default function CreateStudyMaterialPage() {
  return (
    <div className="space-y-6">
      {/* Render the form in full-page mode so it replaces page content (not an overlay) */}
      <CreateStudyMaterialForm onSuccess={() => { /* TODO: navigate back or refresh list */ }} fullPage />
    </div>
  )
}
