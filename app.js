// Main Application Logic
const authActions = document.getElementById('auth-actions');
const boardContainer = document.getElementById('board-container');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const createPostForm = document.getElementById('create-post-form');

let currentUser = null;

// Expose initApp globally so that module script can call it
window.initApp = function () {
    // Prevent double init
    if (window._appInitialized) return;
    window._appInitialized = true;

    console.log("Firebase loaded. Initializing app...");
    const { onAuthStateChanged } = window.firebaseFuncs;
    const { auth } = window;

    // 1. Auth State Listener - THIS IS THE KEY
    onAuthStateChanged(auth, (user) => {
        console.log("Auth state changed:", user ? user.email : "logged out");
        currentUser = user;
        renderAuthUI(user);
    });

    // 2. Load Posts
    loadPosts();

    // Test Account Hint
    console.log("%c[TEST] 관리자 계정: admin@test.com / 123456", "color:red; font-size:14px;");
};

// Fallback: if firebaseReady is already true (race condition), call initApp
if (window.firebaseReady && !window._appInitialized) {
    window.initApp();
}

function renderAuthUI(user) {
    authActions.innerHTML = '';
    if (user) {
        // Logged In
        const createBtn = document.createElement('button');
        createBtn.className = 'btn btn-secondary';
        createBtn.textContent = '만들기';
        createBtn.onclick = () => window.showCreatePostModal();

        // 닉네임 표시 (없으면 이메일 앞부분)
        const displayName = user.displayName || user.email.split('@')[0];
        const profileBtn = document.createElement('div'); // Button -> Div text
        profileBtn.style.fontWeight = 'bold';
        profileBtn.style.display = 'flex';
        profileBtn.style.alignItems = 'center';
        profileBtn.style.padding = '0 10px';
        profileBtn.textContent = `${displayName}님`;

        const logoutBtn = document.createElement('button');
        logoutBtn.className = 'btn btn-primary';
        logoutBtn.textContent = '로그아웃';
        logoutBtn.onclick = handleLogout;

        // Admin Button - 별도 페이지로 이동
        if (checkIsAdmin(user)) {
            const adminBtn = document.createElement('button');
            adminBtn.className = 'btn';
            adminBtn.style.backgroundColor = '#333';
            adminBtn.style.color = 'white';
            adminBtn.textContent = '관리자';
            adminBtn.onclick = () => window.location.href = 'admin.html';
            authActions.append(adminBtn);
        }

        authActions.append(createBtn, profileBtn, logoutBtn);
    } else {
        // Logged Out
        authActions.innerHTML = `
            <button class="btn btn-primary" onclick="showLoginModal()">로그인</button>
            <button class="btn btn-secondary" onclick="showSignupModal()">회원가입</button>
        `;
    }
}

// --- Auth Actions ---
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        await window.firebaseFuncs.signInWithEmailAndPassword(window.auth, email, password);
        alert("로그인 성공!");
        closeModals();
        // UI will update automatically via onAuthStateChanged
    } catch (error) {
        console.error("Login Error:", error);
        if (error.code === 'auth/configuration-not-found' || error.message.includes('configuration-not-found')) {
            alert("⚠️ 설정 오류: Firebase 콘솔에서 '이메일/비밀번호' 로그인을 켜주세요.");
        } else {
            alert("로그인 실패: " + error.message);
        }
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const nickname = document.getElementById('signup-name').value;

    try {
        const userCred = await window.firebaseFuncs.createUserWithEmailAndPassword(window.auth, email, password);
        const user = userCred.user;

        // Update Auth Profile (DisplayName)
        const { updateProfile } = window.firebaseFuncs;
        await updateProfile(user, { displayName: nickname });

        // Save to Firestore
        const { addDoc, collection } = window.firebaseFuncs;
        await addDoc(collection(window.db, "users"), {
            uid: user.uid,
            email: email,
            nickname: nickname, // DB field
            createdAt: new Date()
        });

        alert("회원가입 성공! (자동 로그인)");
        closeModals();
        // UI will update automatically via onAuthStateChanged
    } catch (error) {
        console.error("Signup Error:", error);
        if (error.code === 'auth/configuration-not-found' || error.message.includes('configuration-not-found')) {
            alert("⚠️ 설정 오류: Firebase 콘솔에서 '이메일/비밀번호' 로그인을 켜주세요.");
        } else {
            alert("회원가입 실패: " + error.message);
        }
    }
}

async function handleLogout() {
    try {
        await window.firebaseFuncs.signOut(window.auth);
        alert("로그아웃 되었습니다.");
        // UI update auto via listener
    } catch (error) {
        console.error(error);
    }
}

function checkIsAdmin(user) {
    return ['admin@test.com', 'admin@example.com'].includes(user.email);
}

// --- Admin ---
window.showAdminUserModal = function () {
    document.getElementById('admin-user-modal').classList.add('open');
    loadAllUsers();
}

async function loadAllUsers() {
    const container = document.getElementById('user-list-container');
    container.innerHTML = '로딩 중...';
    try {
        const { collection, getDocs } = window.firebaseFuncs;
        const snapshot = await getDocs(collection(window.db, "users"));
        container.innerHTML = '';
        if (snapshot.empty) {
            container.innerHTML = '회원이 없습니다.';
            return;
        }
        snapshot.forEach(doc => {
            const u = doc.data();
            const el = document.createElement('div');
            el.style.padding = '10px';
            el.style.borderBottom = '1px solid #eee';
            el.style.display = 'flex';
            el.style.justifyContent = 'space-between';
            el.style.alignItems = 'center';

            el.innerHTML = `<div><strong>${u.nickname || 'Unknown'}</strong> (${u.email})</div>`;

            const btn = document.createElement('button');
            btn.className = 'btn';
            btn.style.backgroundColor = '#e60023';
            btn.style.color = 'white';
            btn.style.fontSize = '12px';
            btn.style.padding = '4px 8px';
            btn.textContent = '추방';
            btn.onclick = () => handleDeleteUser(doc.id, u.email);

            el.appendChild(btn);
            container.appendChild(el);
        });
    } catch (e) {
        container.innerHTML = '권한이 없거나 오류 발생: ' + e.message;
    }
}

async function handleDeleteUser(docId, email) {
    if (!confirm(`${email} 회원을 추방하시겠습니까?`)) return;
    try {
        const { deleteDoc, doc } = window.firebaseFuncs;
        await deleteDoc(doc(window.db, "users", docId));
        alert("삭제되었습니다.");
        loadAllUsers();
    } catch (e) {
        alert("삭제 실패: " + e.message);
    }
}

// --- Board & Post ---
window.showCreatePostModal = function () {
    if (!currentUser) {
        if (confirm("로그인이 필요합니다. 로그인 하시겠습니까?")) showLoginModal();
        return;
    }
    // 작성자 정보 자동 채우기
    const displayName = currentUser.displayName || currentUser.email.split('@')[0];
    document.getElementById('post-author-name').textContent = displayName + '님';
    document.getElementById('post-date').textContent = new Date().toLocaleString('ko-KR');

    document.getElementById('create-post-modal').classList.add('open');
}

async function loadPosts() {
    const { collection, query, orderBy, onSnapshot } = window.firebaseFuncs;
    const q = query(collection(window.db, "posts"), orderBy("createdAt", "desc"));
    onSnapshot(q, (snapshot) => {
        boardContainer.innerHTML = '';
        snapshot.forEach((doc) => {
            boardContainer.appendChild(createPostElement(doc.id, doc.data()));
        });
    });
}

function createPostElement(id, post) {
    const div = document.createElement('div');
    div.className = 'card';
    div.onclick = () => showPostDetail(id, post);

    // 랜덤 파스텔 배경색
    const colors = [
        '#a8e6cf', // 민트
        '#ffd3b6', // 피치
        '#ffaaa5', // 핑크
        '#dcedc1', // 연두
        '#b5ead7', // 청록
        '#c7ceea', // 라벤더
        '#ffeaa7', // 노랑
        '#dfe6e9', // 회색
        '#fab1a0', // 살몬
        '#74b9ff', // 하늘
    ];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    div.style.background = `linear-gradient(180deg, ${randomColor} 0%, ${randomColor}99 100%)`;

    // 날짜 포맷
    const dateStr = post.createdAt ? new Date(post.createdAt).toLocaleString('ko-KR', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
    }) : '';

    const contentPreview = post.content || '';

    div.innerHTML = `
        <div class="card-header">
            <div class="card-author">${post.authorName}</div>
            <div class="card-date">(${dateStr})</div>
        </div>
        <div class="card-body">
            <div class="card-title">${post.title}</div>
            <div class="card-content">${contentPreview}</div>
            <div class="card-footer">
                <span class="stat-item">💬 <span class="comment-count" data-post-id="${id}">0</span></span>
            </div>
        </div>
    `;

    // 댓글 수 비동기 로드
    loadCommentCount(id);

    return div;
}

// 댓글 수 로드 함수
async function loadCommentCount(postId) {
    try {
        const { collection, getDocs } = window.firebaseFuncs;
        const snapshot = await getDocs(collection(window.db, "comments"));
        let count = 0;
        snapshot.forEach(d => {
            if (d.data().postId === postId) count++;
        });
        const el = document.querySelector(`.comment-count[data-post-id="${postId}"]`);
        if (el) el.textContent = count;
    } catch (e) {
        console.error(e);
    }
}

// File name display (optional)
const fileInput = document.getElementById('post-file');
if (fileInput) {
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        const nameEl = document.getElementById('file-name');
        if (nameEl && file) {
            nameEl.textContent = file.name;
        }
    });
}

async function handleCreatePost(e) {
    e.preventDefault();
    if (!currentUser) return alert("로그인 필요");
    const title = document.getElementById('post-title').value;
    const desc = document.getElementById('post-desc').value;
    const fileInput = document.getElementById('post-file');
    const file = fileInput.files[0];

    // 제목은 필수
    if (!title.trim()) return alert("제목을 입력해주세요.");

    let imageUrl = null;

    // 파일이 있으면 업로드
    if (file) {
        const { ref, uploadBytes, getDownloadURL } = window.firebaseFuncs;
        const storageRef = ref(window.storage, 'posts/' + Date.now() + '_' + file.name);
        try {
            const snapshot = await uploadBytes(storageRef, file);
            imageUrl = await getDownloadURL(snapshot.ref);
        } catch (e) {
            alert("파일 업로드 실패: " + e.message);
            return;
        }
    }

    // Firestore에 저장
    const { collection, addDoc } = window.firebaseFuncs;
    try {
        const displayName = currentUser.displayName || currentUser.email.split('@')[0];
        await addDoc(collection(window.db, "posts"), {
            title: title,
            content: desc,
            imageUrl: imageUrl, // null if no image
            authorId: currentUser.uid,
            authorName: displayName,
            createdAt: new Date().toISOString(),
            likes: 0
        });
        closeModals();
        document.getElementById('create-post-form').reset();
        alert("게시물이 등록되었습니다!");
    } catch (e) {
        alert("등록 실패: " + e.message);
    }
}

// --- Detail ---
function showPostDetail(id, post) {
    // 작성자 및 날짜
    document.getElementById('detail-author').textContent = post.authorName;
    const dateStr = post.createdAt ? new Date(post.createdAt).toLocaleString('ko-KR', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
    }) : '';
    document.getElementById('detail-date').textContent = `(${dateStr})`;

    // 제목 및 본문
    document.getElementById('detail-title').textContent = post.title;
    document.getElementById('detail-desc').innerText = post.content || '';

    // Delete Button
    const deleteBtn = document.getElementById('delete-post-btn');
    if (currentUser && (currentUser.uid === post.authorId || checkIsAdmin(currentUser))) {
        deleteBtn.style.display = 'inline-block';
        deleteBtn.onclick = async () => {
            if (!confirm("삭제하시겠습니까?")) return;
            await window.firebaseFuncs.deleteDoc(window.firebaseFuncs.doc(window.db, "posts", id));
            alert("삭제됨");
            closeModals();
        };
    } else {
        deleteBtn.style.display = 'none';
    }

    // 댓글 로드 및 댓글 수 표시
    loadComments(id).then(count => {
        document.getElementById('detail-comment-count').textContent = count || 0;
    });

    document.getElementById('post-detail-modal').classList.add('open');

    // Comment Form
    const cForm = document.getElementById('comment-form');
    cForm.onsubmit = async (e) => {
        e.preventDefault();
        if (!currentUser) return alert("로그인이 필요합니다.");
        const val = document.getElementById('comment-input').value;
        if (!val.trim()) return;

        const displayName = currentUser.displayName || currentUser.email.split('@')[0];
        try {
            await window.firebaseFuncs.addDoc(window.firebaseFuncs.collection(window.db, "comments"), {
                postId: id,
                content: val,
                authorId: currentUser.uid,
                authorName: displayName,
                createdAt: new Date().toISOString()
            });
            document.getElementById('comment-input').value = '';
            loadComments(id);
        } catch (e) {
            console.error(e);
            alert("댓글 작성 실패: " + e.message);
        }
    };
}

async function loadComments(postId) {
    const list = document.getElementById('comments-list');
    list.innerHTML = '<span style="color:#888;">로딩 중...</span>';
    const { collection, getDocs } = window.firebaseFuncs;

    try {
        // 전체 댓글 가져온 후 클라이언트에서 필터링 (색인 불필요)
        const snapshot = await getDocs(collection(window.db, "comments"));
        const comments = [];

        snapshot.forEach(d => {
            const c = d.data();
            if (c.postId === postId) {
                comments.push(c);
            }
        });

        // 시간순 정렬
        comments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

        list.innerHTML = '';

        if (comments.length === 0) {
            list.innerHTML = '<span style="color:#888;">아직 댓글이 없습니다.</span>';
            return 0;
        }

        comments.forEach(c => {
            const div = document.createElement('div');
            div.style.padding = '8px 0';
            div.style.borderBottom = '1px solid #f0f0f0';
            div.innerHTML = `<strong>${c.authorName}</strong>: ${c.content}`;
            list.appendChild(div);
        });

        return comments.length;
    } catch (e) {
        console.error("Comment load error:", e);
        list.innerHTML = '<span style="color:#e60023;">댓글 로딩 실패</span>';
        return 0;
    }
}

if (loginForm) loginForm.addEventListener('submit', handleLogin);
if (signupForm) signupForm.addEventListener('submit', handleSignup);
if (createPostForm) createPostForm.addEventListener('submit', handleCreatePost);
