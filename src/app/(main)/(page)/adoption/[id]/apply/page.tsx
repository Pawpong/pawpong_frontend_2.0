'use client'

import { useParams } from 'next/navigation'
import { ApplyGate } from './_ui/ApplyGate'

const AdoptionApplyPage = () => {
  const params = useParams<{ id: string }>()
  return <ApplyGate petId={params.id} />
}

export default AdoptionApplyPage
