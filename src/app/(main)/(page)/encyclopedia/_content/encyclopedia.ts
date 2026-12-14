interface EncyclopediaEntry {
  id: string
  chapter: string
  title: string
  description: string
  image: string
  caption: string
  sections: { title: string; body: string }[]
  note: string
}

// 페이지 시안용 예시 원고. 실제 백과사전 원고는 이 목록에서 교체한다.
export const ENCYCLOPEDIA_ENTRIES: readonly EncyclopediaEntry[] = [
  {
    id: 'beginning',
    chapter: '함께 살기 전에',
    title: '알아갈수록,\n더 가까워지는 우리.',
    description:
      '작은 습관부터 서로의 하루까지. 새로운 가족을 알아가는 이야기를 한 장씩 펼쳐보세요.',
    image: '/images/onboarding/animal-dog-v3.png',
    caption: '새로운 가족을 맞이하는 첫 장',
    sections: [
      {
        title: '우리의 하루를 먼저 살펴봐요',
        body: '집을 비우는 시간, 함께할 수 있는 시간, 생활 공간을 차근차근 떠올려보세요. 어떤 아이와 어떤 일상을 나누고 싶은지 적어보는 것부터 시작해요.',
      },
      {
        title: '한 아이의 이야기를 들어봐요',
        body: '품종의 이름만으로 한 아이를 모두 알 수는 없어요. 좋아하는 놀이와 익숙한 환경, 지금까지 지내온 이야기를 함께 알아가요.',
      },
    ],
    note: '가족과 함께, 앞으로 나눌 하루에 대해 이야기해보세요.',
  },
  {
    id: 'dog',
    chapter: '강아지 알아보기',
    title: '너의 세상이\n조금 더 궁금해.',
    description:
      '무엇을 좋아하고, 언제 편안해하는지. 함께 보내는 시간 속에서 우리 강아지만의 모습을 찾아요.',
    image: '/images/onboarding/animal-dog-v3.png',
    caption: '강아지의 일상을 알아가는 장',
    sections: [
      {
        title: '좋아하는 순간을 찾아요',
        body: '어떤 장난감에 관심을 보이는지, 어떤 장소에서 편안하게 쉬는지 관찰해보세요. 같은 놀이도 아이마다 즐기는 방식이 달라요.',
      },
      {
        title: '함께할 시간을 그려봐요',
        body: '산책과 놀이, 쉬는 시간을 가족의 일상과 함께 생각해보세요. 처음 만나는 아이에 대해서는 돌보던 사람에게 익숙한 하루를 물어보면 좋아요.',
      },
    ],
    note: '오늘 가장 즐거워 보였던 순간을 한 줄로 남겨보세요.',
  },
  {
    id: 'cat',
    chapter: '고양이 알아보기',
    title: '너의 속도로,\n우리의 사이로.',
    description:
      '살며시 다가오는 순간도, 혼자 보내는 시간도. 우리 고양이의 취향을 천천히 알아가요.',
    image: '/images/onboarding/animal-cat-v3.png',
    caption: '고양이의 일상을 알아가는 장',
    sections: [
      {
        title: '편안한 자리를 알아봐요',
        body: '어디에서 쉬고 어떤 곳을 둘러보는지 지켜보세요. 아이가 스스로 고르는 자리는 그 아이를 이해하는 작은 단서가 돼요.',
      },
      {
        title: '다가오는 순간을 기다려요',
        body: '새로운 가족과 공간에 익숙해지는 모습은 저마다 달라요. 먼저 다가오는 순간과 좋아하는 놀이를 기록하며 서로를 알아가요.',
      },
    ],
    note: '우리 고양이가 좋아하는 장소는 어디인가요?',
  },
  {
    id: 'journal',
    chapter: '우리 아이 기록하기',
    title: '평범한 하루가\n우리만의 보감으로.',
    description:
      '자주 찾는 장난감, 처음 가본 곳, 오래 기억하고 싶은 표정. 작은 기록을 모아 우리 아이의 이야기를 만들어요.',
    image: '/images/onboarding/animal-cat-v3.png',
    caption: '함께 쌓아가는 일상의 장',
    sections: [
      {
        title: '관찰한 모습을 그대로 적어요',
        body: '날짜와 장소, 함께한 일, 아이가 보인 모습을 짧게 남겨보세요. 사진 한 장과 한 문장이면 충분해요.',
      },
      {
        title: '다시 펼쳐보며 알아가요',
        body: '예전 기록과 오늘을 나란히 보면 미처 몰랐던 취향을 발견할 수도 있어요. 가족이 각자 발견한 모습을 함께 나누어보세요.',
      },
    ],
    note: '오늘의 한 문장: 우리 아이는 오늘 무엇을 좋아했나요?',
  },
]
