# 🔥 Firebase 연동 및 설정 가이드

## ✅ 현재 상태

`firebase-config.js`에 Firebase 설정이 이미 입력되어 있습니다:
- **프로젝트 ID**: `hp01-bfe12`
- **Auth Domain**: `hp01-bfe12.firebaseapp.com`

---

## 🛠️ Firebase 콘솔에서 해야 할 설정

### 1. 이메일/비밀번호 인증 활성화 (필수)

1. [Firebase 콘솔](https://console.firebase.google.com/) 접속
2. **hp01-bfe12** 프로젝트 선택
3. 왼쪽 메뉴 → **Build** → **Authentication**
4. **Sign-in method** 탭 클릭
5. **이메일/비밀번호** 클릭 → **사용 설정** 토글 ON → **저장**

> ⚠️ 이 설정이 없으면 "auth/configuration-not-found" 오류가 발생합니다.

---

### 2. Firestore 데이터베이스 생성 (필수)

1. 왼쪽 메뉴 → **Build** → **Firestore Database**
2. **데이터베이스 만들기** 클릭
3. **테스트 모드에서 시작** 선택 (개발 중에만)
4. 위치 선택 (asia-northeast3 = 서울 권장)
5. **만들기** 클릭

---

### 3. Storage 설정 (이미지 업로드용)

1. 왼쪽 메뉴 → **Build** → **Storage**
2. **시작하기** 클릭
3. **테스트 모드에서 시작** 선택
4. **다음** → 위치 확인 → **완료**

---

### 4. 댓글 기능을 위한 Firestore 복합 색인 생성

댓글 조회 시 `postId`와 `createdAt`으로 정렬하려면 색인이 필요합니다.

1. Firestore 콘솔 → **색인** 탭
2. **색인 만들기** 클릭
3. 다음과 같이 설정:
   - **컬렉션 ID**: `comments`
   - **필드**:
     - `postId` → Ascending
     - `createdAt` → Ascending
4. **만들기** 클릭

> 💡 또는 브라우저 콘솔에 표시되는 색인 생성 링크를 클릭하면 자동으로 설정됩니다.

---

## 📁 프로젝트 파일 구조

```
hp01/
├── index.html          # 메인 게시판 페이지
├── admin.html          # 관리자 페이지
├── style.css           # 스타일시트
├── app.js              # 메인 앱 로직
└── firebase-config.js  # Firebase 설정 (이미 완료)
```

---

## 🧪 테스트 방법

### 1. 웹사이트 열기
`index.html`을 브라우저에서 직접 열거나, 로컬 서버로 실행합니다.

```bash
# Python 3가 있다면:
python -m http.server 8000
# 그 후 http://localhost:8000 접속
```

> ⚠️ `file://` 프로토콜로 열면 일부 기능이 제한될 수 있습니다. 로컬 서버 사용 권장.

### 2. 회원가입 테스트
1. **회원가입** 버튼 클릭
2. 이메일/비밀번호/닉네임 입력
3. "회원가입 성공" 확인

### 3. 관리자 계정 생성
관리자 권한을 가진 이메일:
- `admin@test.com`
- `admin@example.com`

이 이메일로 회원가입하면 관리자 기능이 활성화됩니다.

---

## ⚠️ 보안 규칙 (배포 전 필수)

개발이 완료되면 Firestore/Storage 보안 규칙을 강화해야 합니다.

### Firestore 규칙 예시

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 사용자 컬렉션
    match /users/{userId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow delete: if request.auth.token.email == 'admin@test.com';
    }
    
    // 게시물 컬렉션
    match /posts/{postId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow delete: if request.auth != null;
    }
    
    // 댓글 컬렉션
    match /comments/{commentId} {
      allow read: if true;
      allow create: if request.auth != null;
    }
  }
}
```

---

## 🔍 문제 해결

| 문제 | 해결 방법 |
|------|----------|
| "auth/configuration-not-found" | Firebase 콘솔에서 이메일 인증 활성화 |
| 로그인해도 UI 안 바뀜 | 브라우저 새로고침 (F5) |
| 댓글 로딩 안 됨 | Firestore 복합 색인 생성 필요 |
| 이미지 업로드 실패 | Storage 설정 확인 및 CORS 설정 |

---

## ✨ 완료!

위 설정을 모두 완료하면 게시판이 정상 작동합니다:
- ✅ 회원가입/로그인
- ✅ 게시물 작성 (이미지 선택사항)
- ✅ 댓글 기능
- ✅ 관리자 페이지 (회원 관리)
