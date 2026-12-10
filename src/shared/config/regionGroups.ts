// 지역은 시·도 묶음으로 고른다 — 탐색 API 가 시·도 여러 개(province 배열)를 한 번에 받는다.
// 이름은 지역 API(/districts)의 시·도 정식 이름 — '부산'·'전북특별자치도' 처럼 줄이거나 바뀐 이름으로
// 저장된 브리더는 백엔드가 앞부분으로 맞춰 걸러 준다 (pawpong_backend#332).
// 분양 희망 글의 지역(regionGroup)도 이 value 를 저장한다.
export const REGION_GROUPS = [
  { value: 'capital', label: '서울·경기·인천', provinces: ['서울특별시', '경기도', '인천광역시'] },
  {
    value: 'central',
    label: '충청·강원',
    provinces: ['대전광역시', '세종특별자치시', '충청북도', '충청남도', '강원도'],
  },
  {
    value: 'south',
    label: '영남·호남·제주',
    provinces: [
      '부산광역시',
      '대구광역시',
      '울산광역시',
      '경상북도',
      '경상남도',
      '광주광역시',
      '전라북도',
      '전라남도',
      '제주특별자치도',
    ],
  },
] as const
