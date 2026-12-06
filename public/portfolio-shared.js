
// 공유 링크의 토큰 가져오기
const token = window.location.pathname.split('/').pop();

// HTML 요소에 안전하게 텍스트 표시
function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value || '';
    }
}

// 날짜 표시
function formatDate(date) {
    if (!date) return '';

    return String(date).slice(0, 10);
}

// 목록 표시
function renderList(elementId, items, fields) {
    const container = document.getElementById(elementId);

    container.replaceChildren();

    if (!items || items.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'empty-message';
        empty.textContent = '등록된 정보가 없습니다.';
        container.appendChild(empty);
        return;
    }

    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'preview-item';

        const title = document.createElement('h3');
        title.textContent = item[fields.title] || '제목 없음';
        card.appendChild(title);

        fields.details.forEach(field => {
            const value = item[field.key];

            if (value === null || value === undefined || value === '') {
                return;
            }

            const p = document.createElement('p');
            p.textContent = `${field.label}: ${
                field.date ? formatDate(value) : value
            }`;

            card.appendChild(p);
        });

        if (fields.link && item[fields.link]) {
            try {
                const url = new URL(item[fields.link]);

                if (url.protocol === 'http:' ||
                    url.protocol === 'https:') {
                    const link = document.createElement('a');
                    link.href = url.href;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = '프로젝트 바로가기';
                    card.appendChild(link);
                }
            } catch (error) {
                console.warn('잘못된 프로젝트 URL:', error);
            }
        }

        container.appendChild(card);
    });
}

// 공개 포트폴리오 불러오기
async function loadSharedPortfolio() {
    try {
        if (!token) {
            throw new Error('공유 링크가 올바르지 않습니다.');
        }

        const response = await fetch(
            `/api/portfolio/share/${encodeURIComponent(token)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || '포트폴리오를 불러오지 못했습니다.'
            );
        }

        const portfolio = data.portfolio;

        // 자기소개
        setText(
            'preview-introduction',
            portfolio.profile.introduction || '작성된 자기소개가 없습니다.'
        );

        // 학력
        renderList('preview-educations', portfolio.educations, {
            title: 'school_name',
            details: [
                { key: 'major', label: '전공' },
                { key: 'degree', label: '학위' },
                { key: 'start_date', label: '시작일', date: true },
                { key: 'end_date', label: '종료일', date: true },
                { key: 'description', label: '설명' }
            ]
        });

        // 자격증
        renderList('preview-certificates', portfolio.certificates, {
            title: 'certificate_name',
            details: [
                { key: 'issuing_organization', label: '발급기관' },
                { key: 'acquired_date', label: '취득일', date: true },
                { key: 'description', label: '설명' }
            ]
        });

        // 기술
        renderList('preview-skills', portfolio.skills, {
            title: 'skill_name',
            details: [
                { key: 'proficiency', label: '숙련도' },
                { key: 'description', label: '설명' }
            ]
        });

        // 활동 및 경험
        renderList('preview-activities', portfolio.activities, {
            title: 'activity_name',
            details: [
                { key: 'activity_type', label: '활동 유형' },
                { key: 'organization', label: '기관' },
                { key: 'start_date', label: '시작일', date: true },
                { key: 'end_date', label: '종료일', date: true },
                { key: 'description', label: '설명' }
            ]
        });

        // 프로젝트
        renderList('preview-projects', portfolio.projects, {
            title: 'project_name',
            details: [
                { key: 'project_type', label: '프로젝트 유형' },
                { key: 'participation_role', label: '담당 역할' },
                { key: 'start_date', label: '시작일', date: true },
                { key: 'end_date', label: '종료일', date: true },
                { key: 'description', label: '프로젝트 설명' },
                { key: 'achievements', label: '성과' }
            ],
            link: 'external_url'
        });


    } catch (error) {
        console.error('공개 포트폴리오 조회 오류:', error);

        setText('preview-name', '포트폴리오를 표시할 수 없습니다.');
        setText('preview-introduction', error.message);

        // 공유 링크가 유효하지 않으면 포트폴리오 목록 숨기기
        const sections = document.querySelector('.portfolio-sections');

        if (sections) {
            sections.style.display = 'none';
        }
    }
}

// 실행
loadSharedPortfolio();
