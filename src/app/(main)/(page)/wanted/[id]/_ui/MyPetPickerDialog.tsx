'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useInfiniteQuery } from '@tanstack/react-query'
import { petPostingQueries } from '@/entities/pet-posting'
import { formatAdoptionPrice } from '@/shared/lib/formatAdoptionPrice'
import { flattenPages } from '@/shared/lib/infiniteList'
import {
  Button,
  buttonVariants,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  ListState,
} from '@/shared/ui'
import { RadioCardGroup } from '@/shared/ui/RadioCardGroup'

interface MyPetPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (petId: string) => void
}

/** 분양 중인 내 글에서 채팅방에 붙일 아이 하나를 고른다 */
export const MyPetPickerDialog = ({ open, onOpenChange, onPick }: MyPetPickerDialogProps) => {
  const [petId, setPetId] = useState('')
  const pets = useInfiniteQuery({
    ...petPostingQueries.myList('available'),
    enabled: open,
    throwOnError: false,
  })
  const items = flattenPages(pets.data)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>어떤 아이를 보낼까요?</DialogTitle>
        <DialogDescription>고른 아이의 카드가 채팅방 위에 붙어요.</DialogDescription>

        <div className="max-h-[50dvh] overflow-y-auto">
          <ListState
            isPending={pets.isPending}
            isError={pets.isError}
            isEmpty={items.length === 0}
            loadingText="분양글을 불러오는 중이에요."
            errorText="분양글을 불러오지 못했어요."
            onRetry={() => void pets.refetch()}
            isRetrying={pets.isFetching}
            emptyText="분양 중인 글이 없어요."
            emptyAction={
              <Link href="/adoption/create" className={buttonVariants({ size: 'md' })}>
                분양글 작성하기
              </Link>
            }
          >
            <div className="flex flex-col gap-3">
              <RadioCardGroup
                name="wanted-pet"
                label="분양 중인 아이"
                required={false}
                value={petId}
                onChange={setPetId}
                options={items.map((pet) => ({
                  value: pet.petId,
                  label: pet.name,
                  description: [pet.breed, formatAdoptionPrice(pet.price)]
                    .filter(Boolean)
                    .join(' · '),
                }))}
              />
              {pets.hasNextPage && (
                <Button
                  intent="secondary"
                  size="md"
                  onClick={() => void pets.fetchNextPage()}
                  disabled={pets.isFetchingNextPage}
                >
                  더 보기
                </Button>
              )}
            </div>
          </ListState>
        </div>

        <Button width="full" disabled={!petId} onClick={() => onPick(petId)}>
          이 아이 보내기
        </Button>
      </DialogContent>
    </Dialog>
  )
}
