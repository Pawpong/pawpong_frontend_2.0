import { useState } from 'react'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { useImageUpload } from '@/shared/lib/useImageUpload'
import { ImageField } from '@/widgets/adoption-form'

// 분양글 사진 칸 — 칸은 고른 직후 input 을 비우고, 그러면 넘겨받은 FileList 도 비워진다.
// 상태 업데이트가 나중에 처리돼도 고른 사진이 들어가야 한다
// (#797 — 실제 작성 화면에서 업데이트가 늦게 돌아 사진이 0장 그대로였고 분양글을 등록할 수 없었다)

const PhotoField = () => {
  const photos = useImageUpload({ maxImages: 10 })
  const [, setPicks] = useState(0)
  return (
    <ImageField
      images={photos.images}
      // 같은 화면에 먼저 쌓인 업데이트가 있으면 React 는 사진 업데이트를 렌더 때 처리한다 — 실제 작성 화면과 같은 순서
      onAdd={(files) => {
        setPicks((count) => count + 1)
        photos.handleAddImages(files)
      }}
      onRemove={photos.handleRemoveImage}
      maxImages={10}
    />
  )
}

test('분양글 사진을 고르면 사진 칸에 들어간다', async () => {
  await render(<PhotoField />)
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')
  const png = (name: string) =>
    new File([new Uint8Array([137, 80, 78, 71])], name, { type: 'image/png' })
  await userEvent.upload(input!, [png('a.png'), png('b.png')])
  await expect.element(page.getByRole('button', { name: '사진 추가 (2/10)' })).toBeVisible()
})
