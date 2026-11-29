import type { AdopterPublicProfile, BreederPublicProfile } from '@/shared/types'

/** 홈 공유 내용 — 내 홈 공유(프로필 카드·앱 헤더)와 남의 홈 공유가 같이 쓴다. 브리더 홈 주소는 breederId */
export const homeShareProps = (profile: AdopterPublicProfile | BreederPublicProfile) => ({
  url: `/home/${'businessLocation' in profile ? profile.breederId : profile.userId}`,
  title: `${profile.nickname}님의 홈`,
  description: profile.bio,
  imageUrl: profile.profileImageUrl,
})
