'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { wantedPostQueries } from '@/entities/wanted-post'
import type { WantedPostRequest } from '@/shared/types'
import {
  completeWantedPost,
  createWantedPost,
  deleteWantedPost,
  updateWantedPost,
} from './wanted-post.api'

const useInvalidateWantedPosts = () => {
  const qc = useQueryClient()
  return () => void qc.invalidateQueries({ queryKey: wantedPostQueries.all() })
}

export const useCreateWantedPost = () => {
  const invalidate = useInvalidateWantedPosts()
  return useMutation({
    mutationFn: (data: WantedPostRequest) => createWantedPost(data),
    onSuccess: invalidate,
  })
}

export const useUpdateWantedPost = (id: string) => {
  const invalidate = useInvalidateWantedPosts()
  return useMutation({
    mutationFn: (data: WantedPostRequest) => updateWantedPost(id, data),
    onSuccess: invalidate,
  })
}

export const useCompleteWantedPost = (id: string) => {
  const invalidate = useInvalidateWantedPosts()
  return useMutation({ mutationFn: () => completeWantedPost(id), onSuccess: invalidate })
}

export const useDeleteWantedPost = (id: string) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => deleteWantedPost(id),
    // 아직 떠 있는 상세를 다시 받으면 404 가 나므로 낡았다고만 표시하고, 목록은 들어갈 때 새로 받는다
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: wantedPostQueries.all(), refetchType: 'none' }),
  })
}
