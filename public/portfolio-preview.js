
const escapeHTML = (value) => {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
};

// 날짜 표시
function formatDate(date) {
    if (!date) return '';

    return String(date).slice(0, 10);
}

// 공통 카드 생성
function createCard(title, details = []) {
    const validDetails = details.filter(Boolean);

    return `
        <article class="preview-item">
            <h3>${escapeHTML(title || '이름 없음')}</h3>
            ${validDetails.map(detail =>
                `<p>${escapeHTML(detail)}</p>`
            ).join('')}
        </article>
    `;
}

// 데이터가 없을 때 표시할 문구
function showEmpty(elementId, message) {
    document.getElementById(elementId).innerHTML =
        `<p class="empty-message">${escapeHTML(message)}</p>`;
}

// 자기소개 불러오기
async function loadPreviewProfile() {
    try {
        const response = await fetch('/api/portfolio/profile');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('자기소개를 불러오지 못했습니다.');
        }

        const introduction = data.profile?.introduction;

        document.getElementById('preview-introduction').textContent =
            introduction || '자기소개가 아직 작성되지 않았습니다.';
    } catch (error) {
        console.error('자기소개 불러오기 실패:', error);
    }
}


 // 로그인 사용자 이름 불러오기
async function loadPreviewUser() {
    try {
        const response = await fetch('/auth/me');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('로그인 사용자 정보를 불러오지 못했습니다.');
        }

        const userName = data.user?.name;

        document.getElementById('preview-name').textContent =
            userName || '나의 포트폴리오';
    } catch (error) {
        console.error('사용자 이름 불러오기 실패:', error);
    }
}

// 학력 불러오기
async function loadPreviewEducations() {
    try {
        const response = await fetch('/api/portfolio/educations');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('학력 정보를 불러오지 못했습니다.');
        }

        const educations = data.educations || [];
        const container = document.getElementById('preview-educations');
        
if (educations.length === 0) {
    const section = container.closest('.portfolio-section');

    if (section) {
        section.style.display = 'none';
    }

    return;
}

const section = container.closest('.portfolio-section');

if (section) {
    section.style.display = '';
}

        container.innerHTML = educations.map(item => {
            const period = [
                formatDate(item.start_date),
                formatDate(item.end_date)
            ].filter(Boolean).join(' ~ ');

            return createCard(item.school_name, [
                item.major,
                item.degree,
                period,
                item.description
            ]);
        }).join('');
    } catch (error) {
        console.error('학력 불러오기 실패:', error);
    }
}

// 자격증 불러오기
async function loadPreviewCertificates() {
    try {
        const response = await fetch('/api/portfolio/certificates');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('자격증 정보를 불러오지 못했습니다.');
        }

        const certificates = data.certificates || [];
        const container = document.getElementById('preview-certificates');

if (certificates.length === 0) {
    const section = container.closest('.portfolio-section');

    if (section) {
        section.style.display = 'none';
    }
    return;
}

const section = container.closest('.portfolio-section');
if (section) {
    section.style.display = '';
}

        container.innerHTML = certificates.map(item => {
            return createCard(item.certificate_name, [
                item.issuing_organization,
                item.acquired_date
                    ? `취득일: ${formatDate(item.acquired_date)}`
                    : '',
                item.description
            ]);
        }).join('');
    } catch (error) {
        console.error('자격증 불러오기 실패:', error);
    }
}

// 기술 불러오기
async function loadPreviewSkills() {
    try {
        const response = await fetch('/api/portfolio/skills');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('기술 정보를 불러오지 못했습니다.');
        }

        const skills = data.skills || [];
        const container = document.getElementById('preview-skills');

if (skills.length === 0) {
    const section = container.closest('.portfolio-section');

    if (section) {
        section.style.display = 'none';
    }
    return;
}

const section = container.closest('.portfolio-section');
if (section) {
    section.style.display = '';
}

        container.innerHTML = skills.map(item => {
            return createCard(item.skill_name, [
                item.proficiency,
                item.description
            ]);
        }).join('');
    } catch (error) {
        console.error('기술 불러오기 실패:', error);
    }
}

// 활동 및 경험 불러오기
async function loadPreviewActivities() {
    try {
        const response = await fetch('/api/portfolio/activities');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('활동 정보를 불러오지 못했습니다.');
        }

        const activities = data.activities || [];
        const container = document.getElementById('preview-activities');
        
if (activities.length === 0) {
    const section = container.closest('.portfolio-section');

    if (section) {
        section.style.display = 'none';
    }

    return;
}

const section = container.closest('.portfolio-section');

if (section) {
    section.style.display = '';
}

        container.innerHTML = activities.map(item => {
            const period = [
                formatDate(item.start_date),
                formatDate(item.end_date)
            ].filter(Boolean).join(' ~ ');

            return createCard(item.activity_name, [
                item.activity_type,
                item.organization,
                period,
                item.description
            ]);
        }).join('');
    } catch (error) {
        console.error('활동 불러오기 실패:', error);
    }
}

// 프로젝트 불러오기
async function loadPreviewProjects() {
    try {
        const response = await fetch('/api/portfolio/projects');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('프로젝트 정보를 불러오지 못했습니다.');
        }

        const projects = data.projects || [];
        const container = document.getElementById('preview-projects');

if (projects.length === 0) {
    const section = container.closest('.portfolio-section');

    if (section) {
        section.style.display = 'none';
    }

    return;
}

const section = container.closest('.portfolio-section');

if (section) {
    section.style.display = '';
}

        container.innerHTML = projects.map(item => {
            const period = [
                formatDate(item.start_date),
                formatDate(item.end_date)
            ].filter(Boolean).join(' ~ ');

            const link = item.external_url
                ? `<p><a href="${escapeHTML(item.external_url)}"
                    target="_blank" rel="noopener noreferrer">
                    프로젝트 링크 열기</a></p>`
                : '';

            return `
                <article class="preview-item">
                    <h3>${escapeHTML(item.project_name || '이름 없음')}</h3>
                    <p>${escapeHTML(item.project_type || '')}</p>
                    <p>${escapeHTML(period)}</p>
                    <p>${escapeHTML(item.participation_role || '')}</p>
                    <p>${escapeHTML(item.description || '')}</p>
                    <p>${escapeHTML(item.achievements || '')}</p>
                    ${link}
                </article>
            `;
        }).join('');
    } catch (error) {
        console.error('프로젝트 불러오기 실패:', error);
    }
}

// 페이지가 열리면 모든 데이터 불러오기
loadPreviewProfile();
loadPreviewEducations();
loadPreviewCertificates();
loadPreviewSkills();
loadPreviewActivities();
loadPreviewProjects();
loadPreviewUser();

async function loadCompletionStatus() {
    const sections = [
        {
            name: '자기소개',
            url: '/api/portfolio/profile',
            check: data => Boolean(data.profile?.introduction?.trim())
        },
        {
            name: '학력',
            url: '/api/portfolio/educations',
            check: data => (data.educations || []).length > 0
        },
        {
            name: '자격증',
            url: '/api/portfolio/certificates',
            check: data => (data.certificates || []).length > 0
        },
        {
            name: '보유 기술',
            url: '/api/portfolio/skills',
            check: data => (data.skills || []).length > 0
        },
        {
            name: '활동 및 경험',
            url: '/api/portfolio/activities',
            check: data => (data.activities || []).length > 0
        },
        {
            name: '프로젝트',
            url: '/api/portfolio/projects',
            check: data => (data.projects || []).length > 0
        }
    ];

    const percentElement = document.getElementById('completion-percent');
    const barElement = document.getElementById('completion-bar');
    const countElement = document.getElementById('completion-count');
    const listElement = document.getElementById('completion-missing-list');
    const guideTitle = document.getElementById('completion-guide-title');
    const progressElement = document.getElementById('completion-progress');

    try {
        const results = await Promise.all(
            sections.map(async section => {
                const response = await fetch(section.url);
                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(`${section.name} 정보를 확인하지 못했습니다.`);
                }

                return {
                    name: section.name,
                    completed: section.check(data)
                };
            })
        );

        const completedCount = results.filter(
            item => item.completed
        ).length;

        const totalCount = results.length;
        const percent = Math.round(
            (completedCount / totalCount) * 100
        );

        percentElement.textContent = `${percent}%`;
        barElement.style.width = `${percent}%`;

        progressElement.setAttribute(
            'aria-valuenow',
            String(percent)
        );

        countElement.textContent =
            `${completedCount}개 항목 작성 완료 / 전체 ${totalCount}개`;

        const missingItems = results.filter(
            item => !item.completed
        );

        if (missingItems.length === 0) {
            guideTitle.textContent = '모든 항목을 작성했어요!';
            listElement.innerHTML =
                '<li class="completed">작성 완료 🎉</li>';
        } else {
            guideTitle.textContent = '아직 작성하지 않은 항목';

            listElement.innerHTML = missingItems.map(item =>
                `<li>${escapeHTML(item.name)}</li>`
            ).join('');
        }

    } catch (error) {
        console.error('완성도 확인 실패:', error);

        percentElement.textContent = '-';
        countElement.textContent =
            '완성도를 계산하지 못했습니다. 잠시 후 다시 확인해 주세요.';

        guideTitle.textContent = '항목을 확인할 수 없습니다.';
        listElement.innerHTML = '';
    }
}

loadCompletionStatus();
