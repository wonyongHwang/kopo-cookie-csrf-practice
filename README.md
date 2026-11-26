# Cookie / HttpOnly / CSRF 기초 실습

Node.js 18+ (권장 22+), Chrome 계열 브라우저. 외부 npm 패키지 불필요.

```sh
node server.js
```

- 가상 서비스: http://127.0.0.1:3000 (주소 그대로 사용)
- 외부 실습 페이지: http://localhost:4000 (주소 그대로 사용)
- 서로 다른 호스트 이름을 사용하여 cross-site 요청을 재현한다. 포트만 다른 경우는 cross-origin이지만 same-site일 수 있다.
- 실습용 계정은 별도 비밀번호 없이 무작위 세션 ID를 발급한다. JWT를 사용해도 Cookie 자동 전송 및 CSRF 원리는 같다.
- 쿠키는 10분 후 만료된다. 다시 로그인하면 카운터 0인 새 세션을 생성한다. 서버를 끄면 세션은 사라진다.

## 순서
1. 가상 서비스에서 HttpOnly 체크를 해제, Lax 선택 후 로그인. `document.cookie 확인` → sid 표시. 다시 HttpOnly 체크 후 로그인 → sid가 보이지 않음. 카운터 조회 → 200, count=0. 정상 POST → 200, count=1.
2. Lax + HttpOnly로 로그인하여 0으로 초기화. 외부 사이트 열기 → 실험 A 링크 클릭. GET 응답 Count = 1. 원래 탭에서 조회하여 count=1 확인. 외부 탭에서 뒤로 가기.
3. 외부 사이트에서 실험 B POST 버튼 → 401 예상 (Lax 때문에 쿠키 미첨부). 원래 탭에서 count=1 확인.
4. 가상 서비스에서 Strict 선택 후 다시 로그인. 외부 사이트 실험 A → 401 예상. 원래 탭에서 count=0 확인.
5. Strict 상태에서 정상 POST로 +1 → 200. Origin 검사도 통과한다.
6. DevTools Network에서 Cookie, Origin, Set-Cookie 헤더 확인. Application/Storage > Cookies에서 HttpOnly, SameSite 확인. 개발자 도구에서는 HttpOnly 쿠키도 확인 가능하다.

## 선택 실험: Origin 검증 단독 확인
curl은 브라우저의 SameSite 정책을 구현하지 않으므로 아래는 서버 검증 분리 테스트이다. 로컬에서만 실행.
```sh
curl -i -c demo.jar -X POST -H 'Origin: http://127.0.0.1:3000' 'http://127.0.0.1:3000/login?site=Lax'
curl -i -b demo.jar -X POST -H 'Origin: http://localhost:4000' http://127.0.0.1:3000/api/add
curl -i -b demo.jar -X POST -H 'Origin: http://127.0.0.1:3000' http://127.0.0.1:3000/api/add
rm demo.jar
```
예상: 200 / 403 / 200.

## 주의
- 학습 전용: `/legacy/add`는 의도적으로 GET에서 상태를 변경하는 취약한 예제다. 실제 서비스에서는 삭제하고 상태 변경은 POST 등으로 구현한다.
- HTTP 로컬 실습이므로 Secure 속성을 생략했다. 운영에서는 HTTPS + Secure, HttpOnly, 적절한 SameSite, CSRF 토큰/Origin 검사, 인증과 인가, 세션 만료 및 폐기 정책을 적용한다.
- 외부 사이트는 localhost, 서비스는 127.0.0.1을 그대로 사용한다. 브라우저 정책에 따라 예상 결과와 다를 경우 Network에서 Cookie 첨부 여부를 확인한다. localhost 접속 실패 시 시스템의 localhost IPv4 해석을 확인한다.
