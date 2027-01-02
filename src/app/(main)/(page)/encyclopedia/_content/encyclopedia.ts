export interface EncyclopediaEntry {
  id: string
  name: string
  englishName: string
  species: 'dog' | 'cat'
  introduction?: string
  sections?: { title: string; body: string }[]
}

// 탐색 시안용 목차. 검수한 품종별 원고는 introduction과 sections에 추가한다.
export const ENCYCLOPEDIA_ENTRIES: readonly EncyclopediaEntry[] = [
  {
    id: 'golden-retriever',
    name: '골든 리트리버',
    englishName: 'Golden Retriever',
    species: 'dog',
  },
  { id: 'dachshund', name: '닥스훈트', englishName: 'Dachshund', species: 'dog' },
  { id: 'maltese', name: '말티즈', englishName: 'Maltese', species: 'dog' },
  { id: 'bichon-frise', name: '비숑 프리제', englishName: 'Bichon Frise', species: 'dog' },
  { id: 'samoyed', name: '사모예드', englishName: 'Samoyed', species: 'dog' },
  { id: 'shiba-inu', name: '시바 이누', englishName: 'Shiba Inu', species: 'dog' },
  { id: 'shih-tzu', name: '시추', englishName: 'Shih Tzu', species: 'dog' },
  { id: 'welsh-corgi', name: '웰시 코기', englishName: 'Welsh Corgi', species: 'dog' },
  { id: 'chihuahua', name: '치와와', englishName: 'Chihuahua', species: 'dog' },
  { id: 'pomeranian', name: '포메라니안', englishName: 'Pomeranian', species: 'dog' },
  { id: 'poodle', name: '푸들', englishName: 'Poodle', species: 'dog' },
  { id: 'french-bulldog', name: '프렌치 불도그', englishName: 'French Bulldog', species: 'dog' },
  {
    id: 'norwegian-forest',
    name: '노르웨이 숲',
    englishName: 'Norwegian Forest Cat',
    species: 'cat',
  },
  { id: 'ragdoll', name: '랙돌', englishName: 'Ragdoll', species: 'cat' },
  { id: 'russian-blue', name: '러시안 블루', englishName: 'Russian Blue', species: 'cat' },
  { id: 'maine-coon', name: '메인쿤', englishName: 'Maine Coon', species: 'cat' },
  { id: 'bengal', name: '벵갈', englishName: 'Bengal', species: 'cat' },
  {
    id: 'british-shorthair',
    name: '브리티시 쇼트헤어',
    englishName: 'British Shorthair',
    species: 'cat',
  },
  { id: 'siamese', name: '샴', englishName: 'Siamese', species: 'cat' },
  { id: 'scottish-fold', name: '스코티시 폴드', englishName: 'Scottish Fold', species: 'cat' },
  { id: 'sphynx', name: '스핑크스', englishName: 'Sphynx', species: 'cat' },
  { id: 'abyssinian', name: '아비시니안', englishName: 'Abyssinian', species: 'cat' },
  {
    id: 'american-shorthair',
    name: '아메리칸 쇼트헤어',
    englishName: 'American Shorthair',
    species: 'cat',
  },
  { id: 'persian', name: '페르시안', englishName: 'Persian', species: 'cat' },
]

export const normalizeBreedSearch = (value: string) =>
  value.normalize('NFKC').replace(/\s+/g, '').toLocaleLowerCase()
