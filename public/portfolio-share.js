
const statusText = document.getElementById('share-status');
const shareLinkArea = document.getElementById('share-link-area');
const shareUrlInput = document.getElementById('share-url');

const createButton = document.getElementById('create-button');
const revokeButton = document.getElementById('revoke-button');
const copyButton = document.getElementById('copy-button');

const message = document.getElementById('message');

// 공유 상태 확인
async function loadShareStatus() {
    try {
        const response = await fetch('/api/portfolio/share/status');
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || '공유 상태 확인 실패');
        }

        if (data.shared) {
            showShared(data.shareUrl);
        } else {
            showNotShared();
        }

    } catch (error) {
        console.error('공유 상태 확인 오류:', error);
        statusText.textContent = '공유 상태를 불러오지 못했습니다.';
        message.textContent = error.message;
    }
}

// 공유 중인 상태
function showShared(url) {
    statusText.textContent = '현재 포트폴리오가 공유 중입니다.';
    shareLinkArea.hidden = false;
    shareUrlInput.value = url;

    createButton.hidden = true;
    revokeButton.hidden = false;
}

// 공유하지 않는 상태
function showNotShared() {
    statusText.textContent = '현재 공유 중인 포트폴리오가 없습니다.';
    shareLinkArea.hidden = true;

    createButton.hidden = false;
    revokeButton.hidden = true;
    shareUrlInput.value = '';
}

// 공유 링크 생성
createButton.addEventListener('click', async () => {
    if (!confirm('포트폴리오 공유 링크를 생성할까요?')) {
        return;
    }

    createButton.disabled = true;
    message.textContent = '공유 링크를 생성하고 있습니다.';

    try {
        const response = await fetch('/api/portfolio/share', {
            method: 'POST'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || '링크 생성 실패');
        }

        showShared(data.shareUrl);
        message.textContent = '공유 링크가 생성되었습니다!';

        if (typeof window.trackEvent === 'function') {
            window.trackEvent('portfolio_share_created');
        }

    } catch (error) {
        console.error('공유 링크 생성 오류:', error);
        message.textContent = error.message;
    } finally {
        createButton.disabled = false;
    }
});

// 공유 링크 복사
copyButton.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(shareUrlInput.value);
        message.textContent = '공유 링크가 복사되었습니다!';
    } catch (error) {
        console.error('링크 복사 오류:', error);
        message.textContent = '링크 복사에 실패했습니다. 주소를 직접 복사해 주세요.';
    }
});

// 공유 해제
revokeButton.addEventListener('click', async () => {
    if (!confirm('정말 포트폴리오 공유를 해제할까요?')) {
        return;
    }

    revokeButton.disabled = true;

    try {
        const response = await fetch('/api/portfolio/share', {
            method: 'DELETE'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || '공유 해제 실패');
        }

        showNotShared();
        message.textContent = '포트폴리오 공유가 해제되었습니다.';

    } catch (error) {
        console.error('공유 해제 오류:', error);
        message.textContent = error.message;
    } finally {
        revokeButton.disabled = false;
    }
});

// 페이지 접속 시 기존 공유 상태 확인
loadShareStatus();
