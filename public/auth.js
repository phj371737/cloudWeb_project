
/* 회원가입과 로그인 화면 전환 */
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const showSignupButton = document.getElementById('show-signup');
const showLoginButton = document.getElementById('show-login');
const signupLink = document.querySelector('.signup-link');

showSignupButton.addEventListener('click', () => {
    loginForm.hidden = true;
    signupLink.hidden = true;
    signupForm.hidden = false;
});

showLoginButton.addEventListener('click', () => {
    signupForm.hidden = true;
    loginForm.hidden = false;
    signupLink.hidden = false;
});


/* 회원가입 처리 */
signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const message = document.getElementById('signup-message');

    message.textContent = '회원가입 처리 중...';

    try {
        const response = await fetch('/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        const result = await response.json();

        message.textContent = result.message;

        if (response.ok) {
            signupForm.reset();

            document.getElementById('login-email').value = email;

            signupForm.hidden = true;
            loginForm.hidden = false;
            signupLink.hidden = false;
        }

    } catch (error) {
        console.error('회원가입 요청 오류:', error);
        message.textContent = '서버와 통신할 수 없습니다.';
    }
});


/* 로그인 처리 */
loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const message = document.getElementById('login-message');

    message.textContent = '로그인 처리 중...';

    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const result = await response.json();

        if (response.ok) {
            window.location.href = result.redirect;
        } else {
            message.textContent = result.message;
        }

    } catch (error) {
        console.error('로그인 요청 오류:', error);
        message.textContent = '서버와 통신할 수 없습니다.';
    }
});
