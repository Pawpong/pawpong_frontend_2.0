'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { adopterQueries } from '@/entities/adopter'
import { breederQueries } from '@/entities/breeder'
import { useDistrictOptions } from '@/entities/district'
import { profileQueries } from '@/entities/profile'
import { useUpdateAdopterProfile } from '@/features/adopter'
import { useUpdateBreederProfile } from '@/features/breeder'
import { useUpdateMyProfile } from '@/features/profile'
import { useUploadSingleFile } from '@/features/upload'
import { normalizeApiError, uploadSingleFile } from '@/shared/api'
import { TEXT, PAGE_TITLE } from '@/shared/config'
import type { ProfileUpdateRequestDto } from '@/shared/types'
import { useToast } from '@/shared/lib/useToast'
import { useExitGuard } from '@/shared/lib/useExitGuard'
import { useAuthReadSession } from '@/shared/lib/useAuthReadSession'
import type { AuthReadSession } from '@/shared/api'
import {
  AlertMessage,
  AsyncState,
  Button,
  CtaModal,
  Dropdown,
  ExitConfirmModal,
  Input,
  InputField,
  KeywordTextField,
  NavigationBar,
  Switch,
  TextareaField,
} from '@/shared/ui'
import { AlertCircleIcon, CheckIcon } from '@/shared/assets'

import { resolveRepresentativePhotos, type PhotoSlot } from '../_lib/representativePhotos'
import {
  AUTH_PROVIDER_LABEL,
  BIO_MAX_LENGTH,
  BREEDS_MAX_COUNT,
  LONG_DESCRIPTION_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PET_TYPE_LABEL,
} from '../_lib/profileEditOptions'
import { ProfilePhotoPicker } from './ProfilePhotoPicker'
import { ProfileSection } from './ProfileSection'
import { RepresentativePhotosField } from './RepresentativePhotosField'

const EMPTY: string[] = []

/** 읽기 전용 값 — 입력칸 테두리 없이 값 텍스트만 (분양 상세의 라벨·값 표시와 같은 토큰) */
const READONLY_VALUE = `${TEXT.body} break-all pt-1`

/** 순서 무관 배열 비교 — 칩·키워드 선택 변경 감지용 */
const sameItems = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')

const ToggleRow = ({
  title,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  title: string
  description: string
  checked: boolean
  disabled?: boolean
  onCheckedChange: (checked: boolean) => void
}) => (
  <label className="flex cursor-pointer items-start justify-between gap-4">
    <span className="flex flex-col gap-0.5">
      <span className={TEXT.body}>{title}</span>
      <span className={TEXT.meta}>{description}</span>
    </span>
    <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
  </label>
)

/**
 * 프로필 편집 — 입양자·브리더 공용. GNB는 MainLayout 제공.
 * 다른 탭에서 계정이 바뀌면 처음부터 다시 띄운다 — 폼은 처음 한 번 채운 뒤 잠기므로,
 * 그대로 두면 앞 계정 값이 남은 채 새 계정 프로필로 저장된다(입양 신청서와 같은 방식).
 */
const ProfileEditContent = () => {
  const session = useAuthReadSession()
  return <ProfileEditForm key={session?.scope ?? 'guest'} session={session} />
}

const ProfileEditForm = ({ session }: { session: AuthReadSession | null }) => {
  const router = useRouter()
  const qc = useQueryClient()
  const toast = useToast()
  const showError = (error: unknown, fallback: string) =>
    toast.error(normalizeApiError(error, fallback).message)

  // ── 조회 ──
  // /profile/me: 역할·닉네임·소개·긴 소개·주소·대표사진 (입양자·브리더 공용)
  const myProfileQuery = useQuery({
    ...profileQueries.me(),
    refetchOnMount: 'always',
    throwOnError: false,
  })
  const myProfile = myProfileQuery.data
  const isBreeder = myProfile?.role === 'breeder'
  // 세 응답 모두 지금 로그인한 계정의 것만 쓴다 — 계정 변경 신호와 캐시 비우기의 순서에 기대지 않고
  // 앞 계정 캐시를 보이거나 폼에 채우지 않는다(토큰 identity 는 [역할, 사용자 ID])
  const isSessionProfile =
    !!session &&
    !!myProfile &&
    session.identity === JSON.stringify([myProfile.role, myProfile.userId])

  // 입양자 활동명·로그인 이메일
  // 역할을 안 뒤에야 켜지는 조회라 켜질 때 캐시가 신선하면 다시 받지 않는다 — 앞 계정 캐시가 남아 있으면
  // 지금 계정 것을 끝내 못 받으므로, 편집 화면은 켜질 때마다 새로 받는다(staleTime 0)
  const adopterProfileQuery = useQuery({
    ...adopterQueries.profile(),
    enabled: myProfile?.role === 'adopter',
    refetchOnMount: 'always',
    staleTime: 0,
    throwOnError: false,
  })
  const adopterProfile =
    isSessionProfile && adopterProfileQuery.data?.adopterId === myProfile.userId
      ? adopterProfileQuery.data
      : undefined

  // 브리더 관리 프로필: 분양 동물·품종·마케팅 동의·로그인 정보
  // (대표사진은 여기서 60분 서명 URL로 와 저장값으로 쓰면 안 되므로 /profile/me 의 공개 URL을 쓴다)
  const breederProfileQuery = useQuery({
    ...breederQueries.myProfile(),
    enabled: isBreeder,
    refetchOnMount: 'always',
    staleTime: 0,
    throwOnError: false,
  })
  const breederProfile =
    isSessionProfile && breederProfileQuery.data?.breederId === myProfile.userId
      ? breederProfileQuery.data
      : undefined

  // ── 서버 원본값 — 폼 시드와 변경 감지의 기준 ──
  const savedName = (isBreeder ? myProfile?.nickname : adopterProfile?.nickname) ?? ''
  const savedBio = myProfile?.bio ?? ''
  const savedLongDescription = myProfile?.longDescription ?? ''
  const savedCity = myProfile?.businessLocation?.city ?? ''
  const savedDistrict = myProfile?.businessLocation?.district ?? ''
  const savedDetailAddress = myProfile?.businessLocation?.address ?? ''
  const representativePhotos = myProfile?.representativePhotos ?? EMPTY
  const savedBreeds = breederProfile?.breeds ?? EMPTY
  const savedMarketingAgreed = breederProfile?.marketingAgreed ?? false

  // ── 폼 상태 ──
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [longDescription, setLongDescription] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  const [detailAddress, setDetailAddress] = useState('')
  const [pendingPhotos, setPendingPhotos] = useState<PhotoSlot[] | null>(null)
  const [breeds, setBreeds] = useState<string[]>([])
  const [marketingAgreed, setMarketingAgreed] = useState(false)
  const [showApply, setShowApply] = useState(false)
  const [isApplying, setIsApplying] = useState(false)

  // 조회값으로 폼 초기화 (최초 1회) — effect 대신 렌더 중 동기화(React 권장 패턴).
  // 지금 계정의 응답이 모였을 때만 채워, 앞 계정 캐시로 한 번 채워 잠기는 것을 막는다
  const [seeded, setSeeded] = useState(false)
  const seedReady = isSessionProfile && (isBreeder || !!adopterProfile)
  if (!seeded && seedReady) {
    setName(savedName)
    setBio(savedBio)
    setLongDescription(savedLongDescription)
    setCity(savedCity)
    setDistrict(savedDistrict)
    setDetailAddress(savedDetailAddress)
    setSeeded(true)
  }

  // 관리 프로필은 별도 요청이라 늦거나 실패할 수 있다 — 화면을 막지 않고 도착하면 따로 시드한다
  const [breederSeeded, setBreederSeeded] = useState(false)
  if (!breederSeeded && breederProfile) {
    setBreeds(savedBreeds)
    setMarketingAgreed(savedMarketingAgreed)
    setBreederSeeded(true)
  }

  const { cityOptions, districtOptions } = useDistrictOptions(city, isBreeder)
  // 시/도를 바꾸면 이전 시/군구는 그 시/도에 없는 값이라 비운다
  const handleCityChange = (next: string) => {
    setCity(next)
    setDistrict('')
  }

  // ── 프로필 사진 — 선택 즉시 업로드하고 적용 시 파일명만 저장한다 ──
  // 업로드·저장은 폼을 연 계정 그대로일 때만 보낸다 — 계정 변경을 알아채기 전이나 사진을 처리하는 사이
  // 쿠키가 바뀌어도 앞 계정의 수정이 새 계정으로 나가지 않는다(공통 클라이언트는 요청 시작 때의 쿠키로 판단)
  const uploadFile = useUploadSingleFile(session)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoFileName, setPhotoFileName] = useState<string | null>(null)
  // 삭제도 다른 항목처럼 적용을 눌러야 저장된다 — 그전까지는 미리보기만 기본 이미지로 바꾼다
  const [photoRemoved, setPhotoRemoved] = useState(false)
  // 파일 고르기(input)는 ProfilePhotoPicker 가 맡고, 여기서는 고른 파일을 올리기만 한다
  const handlePhotoPick = async (file: File) => {
    try {
      const res = await uploadFile.mutateAsync({ file, folder: 'profile' })
      setPhotoPreview(res.cdnUrl)
      setPhotoFileName(res.fileName)
      setPhotoRemoved(false)
    } catch (error) {
      showError(error, '사진을 올리지 못했어요.')
    }
  }
  const handlePhotoRemove = () => {
    setPhotoPreview(null)
    setPhotoFileName(null)
    setPhotoRemoved(true)
  }
  const displayedPhoto = photoPreview ?? (photoRemoved ? undefined : myProfile?.profileImageUrl)
  // 서버에 보낼 사진 변경 — 새 파일명, 삭제면 빈 문자열(서버가 사진 없음으로 저장), 그대로면 보내지 않음
  const profileImageChange = photoFileName ?? (photoRemoved ? '' : undefined)

  // ── 변경 감지 ──
  const isLocationDirty =
    city !== savedCity || district !== savedDistrict || detailAddress !== savedDetailAddress
  const isBreederDetailDirty =
    breederSeeded && (!sameItems(breeds, savedBreeds) || marketingAgreed !== savedMarketingAgreed)
  const isDirty =
    name !== savedName ||
    bio !== savedBio ||
    longDescription !== savedLongDescription ||
    isLocationDirty ||
    pendingPhotos !== null ||
    profileImageChange !== undefined ||
    isBreederDetailDirty

  // 활동명(입양자)만 필수. 브리더명은 이 화면에서 바꾸지 않는다.
  // 주소는 시/도·시/군구가 짝으로 있어야 서버가 받는다(LocationUpdateDto 필수 필드).
  const isFormValid =
    (isBreeder || name.trim().length > 0) && (!isLocationDirty || (!!city && !!district))
  const updateAdopterProfile = useUpdateAdopterProfile(session)
  const updateBreederProfile = useUpdateBreederProfile(session)
  const updateMyProfile = useUpdateMyProfile(session)
  const isSaving =
    updateAdopterProfile.isPending ||
    updateBreederProfile.isPending ||
    updateMyProfile.isPending ||
    isApplying ||
    uploadFile.isPending

  const { showGuard, requestExit, confirmExit, cancelExit } = useExitGuard({
    hasChanges: isDirty,
    enabled: seedReady,
  })
  const handleClose = () => {
    if (requestExit()) router.push('/home')
  }
  const handleExitConfirm = () => confirmExit(() => router.push('/home'))

  // ── 적용 ──
  //  - 공용: 소개(bio) → PATCH /profile/me
  //  - 입양자: 활동명·사진 → PATCH /adopter/profile
  //  - 브리더: 사진·긴 소개·주소·대표사진·품종·마케팅 동의 → PATCH /breeder-management/profile
  const buildBreederChanges = async (): Promise<ProfileUpdateRequestDto> => {
    const profilePhotos =
      pendingPhotos === null
        ? undefined
        : await resolveRepresentativePhotos(
            pendingPhotos,
            async (file) => (await uploadSingleFile(file, 'representative', session)).cdnUrl,
          )
    return {
      // 공개 조회는 representativePhotos, 수정 요청은 profilePhotos 를 사용한다
      ...(profilePhotos !== undefined && { profilePhotos }),
      ...(profileImageChange !== undefined && { profileImage: profileImageChange }),
      ...(longDescription !== savedLongDescription && { profileDescription: longDescription }),
      ...(isLocationDirty && {
        locationInfo: {
          cityName: city,
          districtName: district,
          detailAddress: detailAddress.trim() || undefined,
        },
      }),
      ...(breederSeeded && !sameItems(breeds, savedBreeds) && { breeds }),
      ...(breederSeeded && marketingAgreed !== savedMarketingAgreed && { marketingAgreed }),
    }
  }

  const handleApply = async () => {
    if (isApplying) return
    setIsApplying(true)
    setShowApply(false)
    try {
      const tasks: Promise<unknown>[] = []
      if (bio !== savedBio) tasks.push(updateMyProfile.mutateAsync({ bio }))
      if (isBreeder) {
        const changes = await buildBreederChanges()
        if (Object.keys(changes).length > 0) tasks.push(updateBreederProfile.mutateAsync(changes))
      } else if (name !== savedName || profileImageChange !== undefined) {
        tasks.push(
          updateAdopterProfile.mutateAsync({
            name,
            ...(profileImageChange !== undefined && { profileImage: profileImageChange }),
          }),
        )
      }
      await Promise.all(tasks)
      // 각 mutation 이 최신 프로필 refetch까지 기다리므로 서버 이미지로 안전하게 전환할 수 있다
      setPhotoFileName(null)
      setPhotoPreview(null)
      setPhotoRemoved(false)
      await qc.invalidateQueries({ queryKey: breederQueries.all() })
      setPendingPhotos(null)
      // 저장된 값을 새 기준으로 다시 시드한다
      setBreederSeeded(false)
      toast.success('프로필을 바꿨어요.')
    } catch (error) {
      showError(error, '프로필을 적용하지 못했어요.')
    } finally {
      setIsApplying(false)
    }
  }

  // ── 로딩·오류 ──
  const profilePending =
    myProfileQuery.isPending || (myProfile?.role === 'adopter' && adopterProfileQuery.isPending)
  const profileError =
    !profilePending &&
    (myProfileQuery.isError ||
      !myProfile ||
      (myProfile.role === 'adopter' && (adopterProfileQuery.isError || !adopterProfile)))

  if (!seedReady) {
    return (
      <div className="flex w-full flex-col">
        <NavigationBar title={PAGE_TITLE.profileEdit} backHref="/home" />
        <AsyncState
          status={profileError ? 'error' : profilePending ? 'loading' : 'empty'}
          message={
            profileError
              ? '프로필을 불러오지 못했어요.'
              : profilePending
                ? '프로필을 불러오는 중이에요.'
                : '프로필을 확인할 수 없어요.'
          }
          onRetry={
            profileError
              ? () => {
                  void myProfileQuery.refetch()
                  if (myProfile?.role === 'adopter') void adopterProfileQuery.refetch()
                }
              : undefined
          }
          isRetrying={myProfileQuery.isFetching || adopterProfileQuery.isFetching}
          className="min-h-[calc(100dvh-7rem)]"
        />
      </div>
    )
  }

  const loginProvider = isBreeder ? breederProfile?.authProvider : adopterProfile?.authProvider
  const loginEmail = isBreeder ? breederProfile?.breederEmail : adopterProfile?.emailAddress
  const breederFieldsDisabled = isSaving || !breederSeeded

  return (
    <div className="flex w-full flex-col">
      <NavigationBar title={PAGE_TITLE.profileEdit} onBack={handleClose} />

      {/* 페이지 틀의 아래 여백에 더해 하단 고정 바(약 80px)만큼 비켜 둔다 */}
      <div className="flex flex-col gap-10 pb-[calc(5rem+var(--safe-bottom))] tab:gap-12">
        {/* ── 프로필 헤더: 사진 · 이름 · 계정 ── */}
        <header className="flex items-center gap-4 tab:gap-6">
          <ProfilePhotoPicker
            src={displayedPhoto}
            isUploading={uploadFile.isPending}
            disabled={isSaving}
            onPick={handlePhotoPick}
            onRemove={handlePhotoRemove}
          />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <h2 className={`truncate ${TEXT.title}`}>{savedName || '활동명을 입력해주세요'}</h2>
            <p className={TEXT.meta}>
              {isBreeder ? '브리더' : '입양자'}
              {loginProvider && ` · ${AUTH_PROVIDER_LABEL[loginProvider]} 로그인`}
            </p>
          </div>
        </header>

        {/* ── 기본 정보 ── */}
        <ProfileSection title="기본 정보">
          {isBreeder ? (
            // 읽기 전용 값은 입력칸 대신 텍스트로 보여줘 수정할 수 있는 필드와 구분한다
            <InputField label="브리더명">
              <p className={READONLY_VALUE}>{name}</p>
            </InputField>
          ) : (
            <InputField label="포퐁 활동명" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={NAME_MAX_LENGTH}
                placeholder="활동명을 입력해주세요"
              />
              <p className={`${TEXT.meta} mt-1`}>
                {name.length}/{NAME_MAX_LENGTH}
              </p>
            </InputField>
          )}

          <TextareaField
            label="한 줄 소개"
            placeholder="나를 한 줄로 소개해주세요"
            maxLength={BIO_MAX_LENGTH}
            currentLength={bio.length}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="min-h-[6.5625rem]"
          />
        </ProfileSection>

        {isBreeder && (
          <>
            {/* ── 브리더 소개 ── */}
            <ProfileSection
              title="브리더 소개"
              description="브리더 홈에서 입양자가 가장 먼저 보는 정보예요."
            >
              <TextareaField
                label="소개글"
                placeholder="케어 환경과 분양 철학을 소개해주세요"
                maxLength={LONG_DESCRIPTION_MAX_LENGTH}
                currentLength={longDescription.length}
                value={longDescription}
                onChange={(e) => setLongDescription(e.target.value)}
                className="min-h-[10rem]"
              />
              <RepresentativePhotosField
                photos={pendingPhotos ?? representativePhotos}
                disabled={isSaving}
                onChange={setPendingPhotos}
                onError={(error) => showError(error, '사진을 선택하지 못했어요.')}
              />
            </ProfileSection>

            {/* ── 분양 정보 ── */}
            <ProfileSection title="분양 정보">
              {/* 가입 때 정한 값이라 수정 API가 없다 — 보여주기만 한다 */}
              <InputField label="분양 동물">
                <p className={READONLY_VALUE}>
                  {breederProfile?.petType ? PET_TYPE_LABEL[breederProfile.petType] : '—'}
                </p>
              </InputField>

              <InputField label={`케어하는 품종 (최대 ${BREEDS_MAX_COUNT}개)`}>
                {/* 칸은 마운트될 때의 값으로만 글자를 정한다 — 관리 프로필은 화면이 뜬 뒤 오므로 채우는 순간 새로 띄운다.
                    그대로 두면 빈 칸이 남고, 지나가며 포커스가 빠지는 순간 빈 글자로 품종을 덮어쓴다 */}
                <KeywordTextField
                  key={breederSeeded ? 'seeded' : 'waiting'}
                  value={breeds}
                  onChange={setBreeds}
                  maxSelected={BREEDS_MAX_COUNT}
                  placeholder="품종을 콤마(,)로 구분해 입력해주세요"
                />
              </InputField>
            </ProfileSection>

            {/* ── 활동 지역 ── */}
            <ProfileSection title="활동 지역">
              <div className="grid grid-cols-1 gap-2 tab:grid-cols-2">
                <Dropdown
                  value={city}
                  onValueChange={handleCityChange}
                  placeholder="시/도를 선택해주세요"
                  options={cityOptions}
                />
                <Dropdown
                  value={district}
                  onValueChange={setDistrict}
                  placeholder="시/군구를 선택해주세요"
                  options={districtOptions}
                  disabled={!city}
                />
              </div>
              <InputField label="상세 주소" requirement="선택">
                <Input
                  value={detailAddress}
                  onChange={(e) => setDetailAddress(e.target.value)}
                  placeholder="도로명 주소를 입력해주세요"
                />
              </InputField>
            </ProfileSection>

            {/* ── 알림 ── */}
            <ProfileSection title="알림">
              <ToggleRow
                title="마케팅 정보 수신"
                description="이벤트와 새로운 기능 소식을 받아요."
                checked={marketingAgreed}
                disabled={breederFieldsDisabled}
                onCheckedChange={setMarketingAgreed}
              />
            </ProfileSection>
          </>
        )}

        {/* ── 계정 ── */}
        <ProfileSection title="계정">
          <InputField label="로그인 이메일">
            <p className={READONLY_VALUE}>{loginEmail || '—'}</p>
          </InputField>
        </ProfileSection>
      </div>

      {/* ── 하단 고정 바 — 브리더 심사와 같은 구성 ── */}
      <div className="fixed inset-x-0 bottom-0 z-sticky border-t border-neutral-100 bg-white pb-(--safe-bottom)">
        {toast.current && (
          <div className="absolute inset-x-0 bottom-full page-shell pb-3">
            <AlertMessage
              status={toast.current.status}
              size="responsive"
              icon={toast.current.status === 'error' ? AlertCircleIcon : CheckIcon}
              message={toast.current.message}
              onClose={toast.hide}
            />
          </div>
        )}
        <div className="page-shell flex items-center justify-between gap-4 py-4">
          <p className="hidden text-body-md text-neutral-700 tab:block">
            {isSaving
              ? '프로필을 적용하고 있어요.'
              : isDirty
                ? '적용하지 않은 변경 사항이 있어요.'
                : '바뀐 내용이 없어요.'}
          </p>
          <div className="flex w-full gap-2 tab:w-auto">
            <Button intent="secondary" width="fill" onClick={handleClose}>
              그만두기
            </Button>
            <Button
              width="fill"
              onClick={() => setShowApply(true)}
              disabled={!isFormValid || !isDirty || isSaving}
            >
              {isSaving ? '적용 중…' : '프로필 적용'}
            </Button>
          </div>
        </div>
      </div>

      <CtaModal
        open={showApply}
        onOpenChange={setShowApply}
        icon={null}
        showClose={false}
        direction="responsive-reverse"
        title="프로필을 적용하시겠습니까?"
        actions={[
          { label: '취소', intent: 'secondary', onClick: () => setShowApply(false) },
          { label: '적용하기', intent: 'primary', onClick: handleApply },
        ]}
      />

      <ExitConfirmModal
        open={showGuard}
        onClose={cancelExit}
        onConfirm={handleExitConfirm}
        title="프로필 수정을 그만하시겠어요?"
      />
    </div>
  )
}

export { ProfileEditContent }
