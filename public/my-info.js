const userName = document.getElementById('user-name');
const userNameDetail = document.getElementById('user-name-detail');
const userEmail = document.getElementById('user-email');
const userProvider = document.getElementById('user-provider');
const userLoginMethod = document.getElementById('user-login-method');
const message = document.getElementById('my-info-message');

async function loadMyInfo() {
    try {
        const response = await fetch('/auth/me');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || '내 정보를 불러오지 못했습니다.');
        }

        const user = data.user;

        const name = user.name || user.displayName || '이름 정보 없음';
        const email = user.email || '이메일 정보 없음';

        let loginMethod = '일반 로그인';

        if (user.provider === 'google') {
            loginMethod = 'Google';
        } else if (user.provider === 'kakao') {
            loginMethod = 'Kakao';
        }

        userName.textContent = name;
        userNameDetail.textContent = name;
        userEmail.textContent = email;
        userProvider.textContent = `${loginMethod} 계정`;
        userLoginMethod.textContent = loginMethod;

        message.textContent = '현재 로그인한 계정의 정보입니다.';

    } catch (error) {
        console.error('내 정보 조회 오류:', error);

        userName.textContent = '정보를 불러오지 못했습니다.';
        message.textContent = '로그인 상태를 확인한 뒤 다시 접속해 주세요.';
    }
}

loadMyInfo();