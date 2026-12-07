'use client'

import { useMutation } from '@tanstack/react-query'
import {
  deleteFile,
  uploadAvailablePetPhoto,
  uploadMultipleFiles,
  uploadParentPetPhoto,
  uploadRepresentativePhotos,
  uploadSingleFile,
  type AuthReadSession,
} from '@/shared/api'

export const useUploadRepresentativePhotos = () =>
  useMutation({ mutationFn: (files: File[]) => uploadRepresentativePhotos(files) })

export const useUploadParentPetPhoto = () =>
  useMutation({
    mutationFn: ({
      petId,
      file,
      existingPhotos,
    }: {
      petId: string
      file: File
      existingPhotos?: string[]
    }) => uploadParentPetPhoto(petId, file, existingPhotos),
  })

export const useUploadAvailablePetPhoto = () =>
  useMutation({
    mutationFn: ({
      petId,
      file,
      existingPhotos,
    }: {
      petId: string
      file: File
      existingPhotos?: string[]
    }) => uploadAvailablePetPhoto(petId, file, existingPhotos),
  })

/** session 을 넘기면 그 계정 그대로일 때만 올린다(프로필 편집 화면) */
export const useUploadSingleFile = (session?: AuthReadSession | null) =>
  useMutation({
    mutationFn: ({ file, folder }: { file: File; folder?: string }) =>
      uploadSingleFile(file, folder, session),
  })

export const useUploadMultipleFiles = () =>
  useMutation({
    mutationFn: ({ files, folder }: { files: File[]; folder?: string }) =>
      uploadMultipleFiles(files, folder),
  })

export const useDeleteFile = () =>
  useMutation({ mutationFn: (fileName: string) => deleteFile(fileName) })
