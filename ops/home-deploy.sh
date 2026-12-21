#!/usr/bin/env bash
# 집 서버(192.168.0.30) 배포. .github/workflows/deploy-home.yml 이 runner 에서 레포 루트를 작업 폴더로 실행한다.
#   prod: 예비 컨테이너(127.0.0.1:3110)에 E2E → 통과해야 운영 컨테이너(127.0.0.1:3100, pawpong.kr)를 바꾼다
#   dev:  예비 컨테이너(127.0.0.1:3111)가 뜨면 컨테이너(127.0.0.1:3101, dev.pawpong.kr)를 바꾸고 E2E 결과만 남긴다 (실패하면 종료 코드 3)
#   교체하는 1~2초 동안은 서버 nginx 가 예비 컨테이너로 넘긴다 (upstream 에 예비 포트를 backup 으로 둠, 레포 밖 설정)
# 사용: bash ops/home-deploy.sh prod|dev <커밋 sha>
set -euo pipefail

target=$1
sha=$2
case "$target" in
  prod) port=3100 spare=3110 ;;
  dev) port=3101 spare=3111 ;;
  *) echo "대상은 prod 또는 dev" >&2; exit 2 ;;
esac
name=pawpong-web-$target
image=$name:$sha
candidate=$name-next
playwright=mcr.microsoft.com/playwright:v1.65.1-noble

wait_ok() {
  for _ in $(seq 60); do
    curl -fsS -o /dev/null "$1" && return 0
    sleep 2
  done
  return 1
}

# 대상 컨테이너의 네트워크에 붙어 http://localhost:3000 으로 연다 — 운영·dev API 의 CORS 가 허용하는 출처다
e2e() {
  mkdir -p "$HOME/.cache/pawpong-pnpm-store"
  docker run --rm --network "container:$1" --user "$(id -u):$(id -g)" \
    -v "$PWD:/work" -w /work -v "$HOME/.cache/pawpong-pnpm-store:/pnpm-store" \
    -e HOME=/tmp -e CI=1 -e HUSKY=0 -e E2E_BASE_URL=http://localhost:3000 \
    -e E2E_REVIEW_EMAIL -e E2E_REVIEW_PASSWORD \
    "$playwright" \
    sh -c 'npx --yes pnpm@10.34.9 install --frozen-lockfile --store-dir /pnpm-store && npx --yes pnpm@10.34.9 test:e2e'
}

cp "$HOME/pawpong/env/web.$target.env" .env.production
docker build --pull -t "$image" .

# 예비 컨테이너는 스크립트가 끝날 때까지 살려 둔다: 아래 교체 중 nginx 가 이리로 넘긴다
docker rm -f "$candidate" >/dev/null 2>&1 || true
trap 'docker rm -f "$candidate" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$candidate" -p "127.0.0.1:$spare:3000" "$image" >/dev/null
wait_ok "http://127.0.0.1:$spare/"
if [ "$target" = prod ]; then
  e2e "$candidate"
fi

previous=$(docker inspect -f '{{.Config.Image}}' "$name" 2>/dev/null || true)
docker rm -f "$name" >/dev/null 2>&1 || true
docker run -d --name "$name" --restart unless-stopped -p "127.0.0.1:$port:3000" "$image" >/dev/null
if ! wait_ok "http://127.0.0.1:$port/"; then
  echo "새 컨테이너가 응답하지 않아 이전 이미지($previous)로 되돌립니다" >&2
  docker rm -f "$name" >/dev/null 2>&1 || true
  [ -n "$previous" ] && docker run -d --name "$name" --restart unless-stopped -p "127.0.0.1:$port:3000" "$previous" >/dev/null
  exit 1
fi

# 지금 이미지와 방금까지 돌던 이미지(되돌리기용)만 남기고 이 환경의 옛 이미지를 지운다. 다른 서비스(푸푸) 이미지는 건드리지 않는다
docker images "$name" --format '{{.Repository}}:{{.Tag}}' | grep -vxF -e "$image" -e "$previous" | xargs -r docker rmi >/dev/null || true
docker image prune -f >/dev/null
docker builder prune -f --filter until=168h >/dev/null

if [ "$target" = dev ]; then
  e2e "$name" || exit 3
fi
