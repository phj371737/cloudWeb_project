
const introductionInput = document.getElementById('introduction');
const saveButton = document.getElementById('save-profile-btn');
const saveMessage = document.getElementById('save-message');
const introductionDraftKey = 'portfolio_introduction_draft';

// 자기소개 불러오기
async function loadProfile() {
    try {
        const response = await fetch('/api/portfolio/profile');
        const data = await response.json();

        if (!response.ok || !data.success) {
            saveMessage.textContent =
                data.message || '자기소개를 불러오지 못했습니다.';
            return;
        }
        
introductionInput.value = data.profile.introduction || '';

// 브라우저에 임시 저장된 내용이 있다면 복구
const draft = localStorage.getItem(introductionDraftKey);

if (draft !== null) {
    introductionInput.value = draft;
    saveMessage.textContent = '임시 저장된 자기소개를 불러왔습니다.';
}

    } catch (error) {
        console.error('자기소개 불러오기 오류:', error);
        saveMessage.textContent = '서버와 연결할 수 없습니다.';
    }
}

// 자기소개 저장하기
async function saveProfile() {
    const introduction = introductionInput.value;

    saveButton.disabled = true;
    saveMessage.textContent = '저장 중입니다...';

    try {
        const response = await fetch('/api/portfolio/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                introduction: introduction
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            saveMessage.textContent =
                data.message || '자기소개 저장에 실패했습니다.';
            return;
        }
        
 // 서버에서 저장된 내용으로 입력창 갱신
introductionInput.value = data.profile.introduction || '';

// 정식 저장에 성공했으므로 임시 내용 삭제
localStorage.removeItem(introductionDraftKey);

saveMessage.textContent = '자기소개가 저장되었습니다!';

    } catch (error) {
        console.error('자기소개 저장 오류:', error);
        saveMessage.textContent = '서버와 연결할 수 없습니다.';
    } finally {
        saveButton.disabled = false;
    }
}

// 저장 버튼 클릭 시 저장 실행
saveButton.addEventListener('click', saveProfile);


 // 자기소개 입력 시 자동 임시 저장
introductionInput.addEventListener('input', () => {
    try {
        localStorage.setItem(
            introductionDraftKey,
            introductionInput.value
        );

        saveMessage.textContent = '임시 저장되었습니다.';
    } catch (error) {
        console.error('자기소개 임시 저장 오류:', error);
        saveMessage.textContent = '임시 저장에 실패했습니다.';
    }
});

const educationForm = document.getElementById('education-form');
const educationList = document.getElementById('education-list');
const educationSubmitButton = document.getElementById('add-education-btn');

let editingEducationId = null;


const educationDraftKey = 'portfolio_education_draft';

// 학력 입력 내용을 임시 저장
function saveEducationDraft() {
    const draft = {
        schoolName: document.getElementById('school-name').value,
        major: document.getElementById('major').value,
        degree: document.getElementById('degree').value,
        startDate: document.getElementById('education-start').value,
        endDate: document.getElementById('education-end').value,
        description: document.getElementById('education-description').value
    };

    try {
        localStorage.setItem(
            educationDraftKey,
            JSON.stringify(draft)
        );
    } catch (error) {
        console.error('학력 임시 저장 오류:', error);
    }
}

// 임시 저장된 학력 내용 복구
function loadEducationDraft() {
    try {
        const savedDraft = localStorage.getItem(educationDraftKey);

        if (!savedDraft) return;

        const draft = JSON.parse(savedDraft);

        document.getElementById('school-name').value =
            draft.schoolName || '';

        document.getElementById('major').value =
            draft.major || '';

        document.getElementById('degree').value =
            draft.degree || '';

        document.getElementById('education-start').value =
            draft.startDate || '';

        document.getElementById('education-end').value =
            draft.endDate || '';

        document.getElementById('education-description').value =
            draft.description || '';

    } catch (error) {
        console.error('학력 임시 저장 내용 복구 오류:', error);
    }
}

const educationInputIds = [
    'school-name',
    'major',
    'degree',
    'education-start',
    'education-end',
    'education-description'
];

// 학력 입력란이 변경될 때마다 임시 저장
educationInputIds.forEach(id => {
    const input = document.getElementById(id);

    input.addEventListener('input', saveEducationDraft);
    input.addEventListener('change', saveEducationDraft);
});

// 학력 목록 불러오기
async function loadEducations() {
    try {
        const response = await fetch('/api/portfolio/educations');
        const data = await response.json();

        if (!response.ok || !data.success) {
            educationList.textContent =
                data.message || '학력 정보를 불러오지 못했습니다.';
            return;
        }

        educationList.replaceChildren();

        if (data.educations.length === 0) {
            educationList.textContent = '등록된 학력 정보가 없습니다.';
            return;
        }

        data.educations.forEach(education => {
            const card = document.createElement('div');
            card.className = 'education-card';

            const school = document.createElement('h3');
            school.textContent = education.school_name;

            const details = document.createElement('p');
            details.textContent =
                `${education.major || '전공 미입력'} · ${education.degree || '학위 미입력'}`;

            const period = document.createElement('p');

            const startDate = education.start_date
                ? String(education.start_date).slice(0, 10)
                : '';

            const endDate = education.end_date
                ? String(education.end_date).slice(0, 10)
                : '재학 중';

            period.textContent = startDate
                ? `${startDate} ~ ${endDate}`
                : endDate;

            card.appendChild(school);
            card.appendChild(details);
            card.appendChild(period);

            if (education.description) {
                const description = document.createElement('p');
                description.textContent = education.description;
                card.appendChild(description);
            }

            // 수정 버튼
            const editButton = document.createElement('button');
            editButton.type = 'button';
            editButton.textContent = '수정';

            editButton.addEventListener('click', () => {
                editingEducationId = education.id;

                document.getElementById('school-name').value =
                    education.school_name || '';

                document.getElementById('major').value =
                    education.major || '';

                document.getElementById('degree').value =
                    education.degree || '';

                document.getElementById('education-start').value =
                    education.start_date
                        ? String(education.start_date).slice(0, 10)
                        : '';

                document.getElementById('education-end').value =
                    education.end_date
                        ? String(education.end_date).slice(0, 10)
                        : '';

                document.getElementById('education-description').value =
                    education.description || '';

                educationSubmitButton.textContent = '수정 저장';

                // 수정 중인 항목을 쉽게 찾도록 폼으로 이동
                educationForm.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
            });

            // 삭제 버튼
            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.textContent = '삭제';

            deleteButton.addEventListener('click', async () => {
                const confirmed = confirm(
                    `"${education.school_name}" 학력 정보를 삭제할까요?`
                );

                if (!confirmed) return;

                try {
                    const response = await fetch(
                        `/api/portfolio/educations/${education.id}`,
                        {
                            method: 'DELETE'
                        }
                    );

                    const data = await response.json();

                    if (!response.ok || !data.success) {
                        alert(data.message || '학력 삭제에 실패했습니다.');
                        return;
                    }

                    // 삭제 후 목록 갱신
                    if (editingEducationId === education.id) {
                        resetEducationForm();
                    }

                    await loadEducations();
                    alert('학력 정보가 삭제되었습니다.');

                } catch (error) {
                    console.error('학력 삭제 오류:', error);
                    alert('서버와 연결할 수 없습니다.');
                }
            });

            card.appendChild(editButton);
            card.appendChild(deleteButton);

            educationList.appendChild(card);
        });

    } catch (error) {
        console.error('학력 목록 조회 오류:', error);
        educationList.textContent = '서버와 연결할 수 없습니다.';
    }
}


// 학력 입력 폼 초기화
function resetEducationForm() {
    educationForm.reset();
    editingEducationId = null;
    educationSubmitButton.textContent = '학력 등록';

    // 임시 저장 내용 삭제
    localStorage.removeItem(educationDraftKey);
}

// 학력 등록 또는 수정
educationForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const schoolName = document.getElementById('school-name').value;
    const major = document.getElementById('major').value;
    const degree = document.getElementById('degree').value;
    const startDate = document.getElementById('education-start').value;
    const endDate = document.getElementById('education-end').value;
    const description = document.getElementById('education-description').value;

    educationSubmitButton.disabled = true;
    educationSubmitButton.textContent = '저장 중...';

    try {
        const isEditing = editingEducationId !== null;

        const url = isEditing
            ? `/api/portfolio/educations/${editingEducationId}`
            : '/api/portfolio/educations';

        const method = isEditing ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                school_name: schoolName,
                major: major,
                degree: degree,
                start_date: startDate || null,
                end_date: endDate || null,
                description: description
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || '학력 저장에 실패했습니다.');
            return;
        }

        alert(isEditing
            ? '학력 정보가 수정되었습니다!'
            : '학력 정보가 등록되었습니다!');

        resetEducationForm();
        await loadEducations();

    } catch (error) {
        console.error('학력 저장 오류:', error);
        alert('서버와 연결할 수 없습니다.');

    } finally {
        educationSubmitButton.disabled = false;

        if (editingEducationId === null) {
            educationSubmitButton.textContent = '학력 등록';
        } else {
            educationSubmitButton.textContent = '수정 저장';
        }
    }
});


/* =========================
   자격증 관리
========================= */

const certificateForm = document.getElementById('certificate-form');
const certificateList = document.getElementById('certificate-list');
const certificateSubmitButton = document.getElementById('add-certificate-btn');

let editingCertificateId = null;

//자격증 임시저장
// 자격증 임시저장 키
const certificateDraftKey = 'portfolio_certificate_draft';

// 자격증 입력값 임시저장
function saveCertificateDraft() {
    const certificateDraft = {
        certificate_name:
            document.getElementById('certificate-name').value,

        issuing_organization:
            document.getElementById('certificate-organization').value,

        acquired_date:
            document.getElementById('certificate-date').value,

        certificate_number:
            document.getElementById('certificate-number').value,

        description:
            document.getElementById('certificate-description').value
    };

    localStorage.setItem(
        certificateDraftKey,
        JSON.stringify(certificateDraft)
    );
}

// 임시저장된 자격증 입력값 불러오기
function loadCertificateDraft() {
    const savedDraft = localStorage.getItem(certificateDraftKey);

    if (!savedDraft) {
        return;
    }

    const certificateDraft = JSON.parse(savedDraft);

    document.getElementById('certificate-name').value =
        certificateDraft.certificate_name || '';

    document.getElementById('certificate-organization').value =
        certificateDraft.issuing_organization || '';

    document.getElementById('certificate-date').value =
        certificateDraft.acquired_date || '';

    document.getElementById('certificate-number').value =
        certificateDraft.certificate_number || '';

    document.getElementById('certificate-description').value =
        certificateDraft.description || '';
}

// 자격증 입력값이 변경될 때마다 임시저장
certificateForm.addEventListener('input', saveCertificateDraft);
certificateForm.addEventListener('change', saveCertificateDraft);

// 자격증 목록 불러오기
async function loadCertificates() {
    try {
        const response = await fetch('/api/portfolio/certificates');
        const data = await response.json();
        const certificates = data.certificates;

        if (!response.ok) {
            throw new Error('자격증 목록을 불러오지 못했습니다.');
        }

        if (certificates.length === 0) {
            certificateList.innerHTML =
                '<p>등록된 자격증 정보가 없습니다.</p>';
            return;
        }

        certificateList.innerHTML = certificates.map(certificate => `
            <div class="education-card">
                <h3>${escapeCertificateHTML(certificate.certificate_name)}</h3>

                <p>
                    발급기관:
                    ${escapeCertificateHTML(certificate.issuing_organization || '미입력')}
                </p>

                <p>
                    취득일:
                    ${certificate.acquired_date
                        ? String(certificate.acquired_date).slice(0, 10)
                        : '미입력'}
                </p>

                <p>
                    자격증 번호:
                    ${escapeCertificateHTML(certificate.certificate_number || '미입력')}
                </p>

                <p>
                    ${escapeCertificateHTML(certificate.description || '')}
                </p>

                <button
                    type="button"
                    class="edit-certificate-btn"
                    data-id="${certificate.id}"
                >
                    수정
                </button>

                <button
                    type="button"
                    class="delete-certificate-btn"
                    data-id="${certificate.id}"
                >
                    삭제
                </button>
            </div>
        `).join('');

    } catch (error) {
        console.error('자격증 목록 조회 오류:', error);
        certificateList.innerHTML =
            '<p>자격증 목록을 불러오는 중 오류가 발생했습니다.</p>';
    }
}

// 입력값 초기화
function resetCertificateForm() {
    certificateForm.reset();

    // 임시저장된 자격증 입력값 삭제
    localStorage.removeItem(certificateDraftKey);

    editingCertificateId = null;
    certificateSubmitButton.textContent = '자격증 등록';
}

// 자격증 등록 또는 수정
certificateForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const certificateData = {
        certificate_name:
            document.getElementById('certificate-name').value.trim(),

        issuing_organization:
            document.getElementById('certificate-organization').value.trim(),

        acquired_date:
            document.getElementById('certificate-date').value || null,

        certificate_number:
            document.getElementById('certificate-number').value.trim(),

        description:
            document.getElementById('certificate-description').value.trim()
    };

    const url = editingCertificateId
        ? `/api/portfolio/certificates/${editingCertificateId}`
        : '/api/portfolio/certificates';

    const method = editingCertificateId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(certificateData)
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || '자격증 저장에 실패했습니다.');
            return;
        }

        alert(result.message || '자격증이 저장되었습니다.');

        resetCertificateForm();
        await loadCertificates();

    } catch (error) {
        console.error('자격증 저장 오류:', error);
        alert('자격증 저장 중 오류가 발생했습니다.');
    }
});

// 자격증 수정 버튼
certificateList.addEventListener('click', async (event) => {
    const editButton = event.target.closest('.edit-certificate-btn');

    if (!editButton) {
        return;
    }

    const certificateId = editButton.dataset.id;

    try {
        const response = await fetch('/api/portfolio/certificates');
        const data = await response.json();
        const certificates = data.certificates;

        const certificate = certificates.find(
            item => String(item.id) === String(certificateId)
        );

        if (!certificate) {
            alert('수정할 자격증을 찾을 수 없습니다.');
            return;
        }

        document.getElementById('certificate-name').value =
            certificate.certificate_name || '';

        document.getElementById('certificate-organization').value =
            certificate.issuing_organization || '';

        document.getElementById('certificate-date').value =
            certificate.acquired_date
                ? String(certificate.acquired_date).slice(0, 10)
                : '';

        document.getElementById('certificate-number').value =
            certificate.certificate_number || '';

        document.getElementById('certificate-description').value =
            certificate.description || '';

        editingCertificateId = certificate.id;
        certificateSubmitButton.textContent = '자격증 수정 완료';

        certificateForm.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });

    } catch (error) {
        console.error('자격증 수정 준비 오류:', error);
        alert('자격증 정보를 불러오지 못했습니다.');
    }
});

// 자격증 삭제 버튼
certificateList.addEventListener('click', async (event) => {
    const deleteButton = event.target.closest('.delete-certificate-btn');

    if (!deleteButton) {
        return;
    }

    const certificateId = deleteButton.dataset.id;

    if (!confirm('이 자격증 정보를 삭제할까요?')) {
        return;
    }

    try {
        const response = await fetch(
            `/api/portfolio/certificates/${certificateId}`,
            {
                method: 'DELETE'
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || '자격증 삭제에 실패했습니다.');
            return;
        }

        alert(result.message || '자격증이 삭제되었습니다.');

        if (String(editingCertificateId) === String(certificateId)) {
            resetCertificateForm();
        }

        await loadCertificates();

    } catch (error) {
        console.error('자격증 삭제 오류:', error);
        alert('자격증 삭제 중 오류가 발생했습니다.');
    }
});


// 자격증 입력값을 HTML에 안전하게 표시하기 위한 함수
function escapeCertificateHTML(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}


/* =========================
   기술·역량 관리
========================= */

const skillForm = document.getElementById('skill-form');
const skillList = document.getElementById('skill-list');
const skillSubmitButton = document.getElementById('add-skill-btn');

let editingSkillId = null;

// 기술·역량 임시저장
// 기술·역량 임시저장 키
const skillDraftKey = 'portfolio_skill_draft';

// 기술·역량 입력값 임시저장
function saveSkillDraft() {
    const skillDraft = {
        skill_name:
            document.getElementById('skill-name').value,

        proficiency:
            document.getElementById('skill-proficiency').value,

        description:
            document.getElementById('skill-description').value
    };

    localStorage.setItem(
        skillDraftKey,
        JSON.stringify(skillDraft)
    );
}

// 임시저장된 기술·역량 입력값 불러오기
function loadSkillDraft() {
    const savedDraft = localStorage.getItem(skillDraftKey);

    if (!savedDraft) {
        return;
    }

    const skillDraft = JSON.parse(savedDraft);

    document.getElementById('skill-name').value =
        skillDraft.skill_name || '';

    document.getElementById('skill-proficiency').value =
        skillDraft.proficiency || '';

    document.getElementById('skill-description').value =
        skillDraft.description || '';
}

// 입력값이 변경될 때마다 임시저장
skillForm.addEventListener('input', saveSkillDraft);
skillForm.addEventListener('change', saveSkillDraft);

// 기술·역량 목록 불러오기
async function loadSkills() {
    try {
        const response = await fetch('/api/portfolio/skills');
        const data = await response.json();

        if (!response.ok) {
            throw new Error('기술·역량 목록을 불러오지 못했습니다.');
        }

        const skills = data.skills;

        if (!Array.isArray(skills)) {
            throw new Error('기술·역량 응답 형식이 올바르지 않습니다.');
        }

        if (skills.length === 0) {
            skillList.innerHTML =
                '<p>등록된 기술·역량 정보가 없습니다.</p>';
            return;
        }

        skillList.innerHTML = skills.map(skill => `
            <div class="education-card">
                <h3>${escapeSkillHTML(skill.skill_name)}</h3>

                <p>
                    숙련도:
                    ${escapeSkillHTML(skill.proficiency || '미입력')}
                </p>

                <p>
                    ${escapeSkillHTML(skill.description || '')}
                </p>

                <button
                    type="button"
                    class="edit-skill-btn"
                    data-id="${skill.id}"
                >
                    수정
                </button>

                <button
                    type="button"
                    class="delete-skill-btn"
                    data-id="${skill.id}"
                >
                    삭제
                </button>
            </div>
        `).join('');

    } catch (error) {
        console.error('기술·역량 목록 조회 오류:', error);
        skillList.innerHTML =
            '<p>기술·역량 목록을 불러오는 중 오류가 발생했습니다.</p>';
    }
}


// 입력값 초기화
function resetSkillForm() {
    skillForm.reset();

    // 임시저장된 기술·역량 입력값 삭제
    localStorage.removeItem(skillDraftKey);

    editingSkillId = null;
    skillSubmitButton.textContent = '기술·역량 등록';
}

// 기술·역량 등록 또는 수정
skillForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const skillData = {
        skill_name:
            document.getElementById('skill-name').value.trim(),

        proficiency:
            document.getElementById('skill-proficiency').value || null,

        description:
            document.getElementById('skill-description').value.trim()
    };

    const url = editingSkillId
        ? `/api/portfolio/skills/${editingSkillId}`
        : '/api/portfolio/skills';

    const method = editingSkillId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(skillData)
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || '기술·역량 저장에 실패했습니다.');
            return;
        }

        alert(result.message || '기술·역량이 저장되었습니다.');

        resetSkillForm();
        await loadSkills();

    } catch (error) {
        console.error('기술·역량 저장 오류:', error);
        alert('기술·역량 저장 중 오류가 발생했습니다.');
    }
});


// 수정 및 삭제 버튼 처리
skillList.addEventListener('click', async (event) => {
    const editButton = event.target.closest('.edit-skill-btn');
    const deleteButton = event.target.closest('.delete-skill-btn');

    // 수정 버튼
    if (editButton) {
        const skillId = editButton.dataset.id;

        try {
            const response = await fetch('/api/portfolio/skills');
            const data = await response.json();

            if (!response.ok || !Array.isArray(data.skills)) {
                alert('기술·역량 정보를 불러오지 못했습니다.');
                return;
            }

            const skill = data.skills.find(
                item => String(item.id) === String(skillId)
            );

            if (!skill) {
                alert('수정할 기술·역량을 찾을 수 없습니다.');
                return;
            }

            document.getElementById('skill-name').value =
                skill.skill_name || '';

            document.getElementById('skill-proficiency').value =
                skill.proficiency || '';

            document.getElementById('skill-description').value =
                skill.description || '';

            editingSkillId = skill.id;
            skillSubmitButton.textContent = '기술·역량 수정 완료';

            skillForm.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });

        } catch (error) {
            console.error('기술·역량 수정 준비 오류:', error);
            alert('기술·역량 정보를 불러오지 못했습니다.');
        }

        return;
    }

    // 삭제 버튼
    if (deleteButton) {
        const skillId = deleteButton.dataset.id;

        if (!confirm('이 기술·역량 정보를 삭제할까요?')) {
            return;
        }

        try {
            const response = await fetch(
                `/api/portfolio/skills/${skillId}`,
                {
                    method: 'DELETE'
                }
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || '기술·역량 삭제에 실패했습니다.');
                return;
            }

            alert(result.message || '기술·역량이 삭제되었습니다.');

            if (String(editingSkillId) === String(skillId)) {
                resetSkillForm();
            }

            await loadSkills();

        } catch (error) {
            console.error('기술·역량 삭제 오류:', error);
            alert('기술·역량 삭제 중 오류가 발생했습니다.');
        }
    }
});


// 기술·역량 정보를 안전하게 표시하기 위한 함수
function escapeSkillHTML(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}


/* =========================
   활동 및 경험 관리
========================= */

const activityForm = document.getElementById('activity-form');
const activityList = document.getElementById('activity-list');
const activitySubmitButton = document.getElementById('add-activity-btn');

let editingActivityId = null;

// 활동 임시저장 키
const activityDraftKey = 'portfolio_activity_draft';

// 활동 입력값 임시저장
function saveActivityDraft() {
    const activityDraft = {
        activity_type:
            document.getElementById('activity-type').value,

        activity_name:
            document.getElementById('activity-name').value,

        organization:
            document.getElementById('activity-organization').value,

        start_date:
            document.getElementById('activity-start').value,

        end_date:
            document.getElementById('activity-end').value,

        description:
            document.getElementById('activity-description').value
    };

    localStorage.setItem(
        activityDraftKey,
        JSON.stringify(activityDraft)
    );
}

// 임시저장된 활동 입력값 불러오기
function loadActivityDraft() {
    const savedDraft = localStorage.getItem(activityDraftKey);

    if (!savedDraft) {
        return;
    }

    const activityDraft = JSON.parse(savedDraft);

    document.getElementById('activity-type').value =
        activityDraft.activity_type || '';

    document.getElementById('activity-name').value =
        activityDraft.activity_name || '';

    document.getElementById('activity-organization').value =
        activityDraft.organization || '';

    document.getElementById('activity-start').value =
        activityDraft.start_date || '';

    document.getElementById('activity-end').value =
        activityDraft.end_date || '';

    document.getElementById('activity-description').value =
        activityDraft.description || '';
}

// 입력값이 변경될 때마다 임시저장
activityForm.addEventListener('input', saveActivityDraft);
activityForm.addEventListener('change', saveActivityDraft);

// 활동 목록 불러오기
async function loadActivities() {
    try {
        const response = await fetch('/api/portfolio/activities');
        const data = await response.json();

        if (!response.ok) {
            throw new Error('활동 목록을 불러오지 못했습니다.');
        }

        const activities = data.activities;

        if (!Array.isArray(activities)) {
            throw new Error('활동 응답 형식이 올바르지 않습니다.');
        }

        if (activities.length === 0) {
            activityList.innerHTML =
                '<p>등록된 활동 정보가 없습니다.</p>';
            return;
        }

        activityList.innerHTML = activities.map(activity => `
            <div class="education-card">
                <h3>${escapeActivityHTML(activity.activity_name)}</h3>

                <p>
                    활동 유형:
                    ${escapeActivityHTML(activity.activity_type || '미입력')}
                </p>

                <p>
                    기관 또는 소속:
                    ${escapeActivityHTML(activity.organization || '미입력')}
                </p>

                <p>
                    활동 기간:
                    ${activity.start_date
                        ? String(activity.start_date).slice(0, 10)
                        : '미입력'}
                    ~
                    ${activity.end_date
                        ? String(activity.end_date).slice(0, 10)
                        : '미입력'}
                </p>

                <p>
                    ${escapeActivityHTML(activity.description || '')}
                </p>

                <button
                    type="button"
                    class="edit-activity-btn"
                    data-id="${activity.id}"
                >
                    수정
                </button>

                <button
                    type="button"
                    class="delete-activity-btn"
                    data-id="${activity.id}"
                >
                    삭제
                </button>
            </div>
        `).join('');

    } catch (error) {
        console.error('활동 목록 조회 오류:', error);
        activityList.innerHTML =
            '<p>활동 목록을 불러오는 중 오류가 발생했습니다.</p>';
    }
}


// 입력값 초기화
function resetActivityForm() {
    activityForm.reset();

    // 임시저장된 활동 입력값 삭제
    localStorage.removeItem(activityDraftKey);

    editingActivityId = null;
    activitySubmitButton.textContent = '활동 등록';
}

// 활동 등록 또는 수정
activityForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const activityData = {
        activity_type:
            document.getElementById('activity-type').value.trim(),

        activity_name:
            document.getElementById('activity-name').value.trim(),

        organization:
            document.getElementById('activity-organization').value.trim(),

        start_date:
            document.getElementById('activity-start').value || null,

        end_date:
            document.getElementById('activity-end').value || null,

        description:
            document.getElementById('activity-description').value.trim()
    };

    const url = editingActivityId
        ? `/api/portfolio/activities/${editingActivityId}`
        : '/api/portfolio/activities';

    const method = editingActivityId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(activityData)
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || '활동 저장에 실패했습니다.');
            return;
        }

        alert(result.message || '활동이 저장되었습니다.');

        resetActivityForm();
        await loadActivities();

    } catch (error) {
        console.error('활동 저장 오류:', error);
        alert('활동 저장 중 오류가 발생했습니다.');
    }
});


// 활동 수정 및 삭제 버튼 처리
activityList.addEventListener('click', async (event) => {
    const editButton = event.target.closest('.edit-activity-btn');
    const deleteButton = event.target.closest('.delete-activity-btn');

    // 수정 버튼
    if (editButton) {
        const activityId = editButton.dataset.id;

        try {
            const response = await fetch('/api/portfolio/activities');
            const data = await response.json();

            if (!response.ok || !Array.isArray(data.activities)) {
                alert('활동 정보를 불러오지 못했습니다.');
                return;
            }

            const activity = data.activities.find(
                item => String(item.id) === String(activityId)
            );

            if (!activity) {
                alert('수정할 활동을 찾을 수 없습니다.');
                return;
            }

            document.getElementById('activity-type').value =
                activity.activity_type || '';

            document.getElementById('activity-name').value =
                activity.activity_name || '';

            document.getElementById('activity-organization').value =
                activity.organization || '';

            document.getElementById('activity-start').value =
                activity.start_date
                    ? String(activity.start_date).slice(0, 10)
                    : '';

            document.getElementById('activity-end').value =
                activity.end_date
                    ? String(activity.end_date).slice(0, 10)
                    : '';

            document.getElementById('activity-description').value =
                activity.description || '';

            editingActivityId = activity.id;
            activitySubmitButton.textContent = '활동 수정 완료';

            activityForm.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });

        } catch (error) {
            console.error('활동 수정 준비 오류:', error);
            alert('활동 정보를 불러오지 못했습니다.');
        }

        return;
    }

    // 삭제 버튼
    if (deleteButton) {
        const activityId = deleteButton.dataset.id;

        if (!confirm('이 활동 정보를 삭제할까요?')) {
            return;
        }

        try {
            const response = await fetch(
                `/api/portfolio/activities/${activityId}`,
                {
                    method: 'DELETE'
                }
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || '활동 삭제에 실패했습니다.');
                return;
            }

            alert(result.message || '활동이 삭제되었습니다.');

            if (String(editingActivityId) === String(activityId)) {
                resetActivityForm();
            }

            await loadActivities();

        } catch (error) {
            console.error('활동 삭제 오류:', error);
            alert('활동 삭제 중 오류가 발생했습니다.');
        }
    }
});


// 활동 정보를 안전하게 표시하기 위한 함수
function escapeActivityHTML(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}


/* =========================
   프로젝트 관리 기능
========================= */

let portfolioProjects = [];
let editingProjectId = null;

// 프로젝트 임시저장 키
const projectDraftKey = 'portfolio_project_draft';

// 프로젝트 입력값 임시저장
function saveProjectDraft() {
    const projectDraft = {
        project_name:
            document.getElementById('project-name').value,

        project_type:
            document.getElementById('project-type').value,

        start_date:
            document.getElementById('project-start').value,

        end_date:
            document.getElementById('project-end').value,

        participation_role:
            document.getElementById('project-role').value,

        description:
            document.getElementById('project-description').value,

        achievements:
            document.getElementById('project-achievements').value,

        external_url:
            document.getElementById('project-url').value,

        // 수정 중이던 프로젝트 ID도 함께 저장
        editing_project_id: editingProjectId
    };

    localStorage.setItem(
        projectDraftKey,
        JSON.stringify(projectDraft)
    );
}

// 임시저장된 프로젝트 입력값 불러오기
function loadProjectDraft() {
    const savedDraft = localStorage.getItem(projectDraftKey);

    if (!savedDraft) {
        return;
    }

    const projectDraft = JSON.parse(savedDraft);

    document.getElementById('project-name').value =
        projectDraft.project_name || '';

    document.getElementById('project-type').value =
        projectDraft.project_type || '';

    document.getElementById('project-start').value =
        projectDraft.start_date || '';

    document.getElementById('project-end').value =
        projectDraft.end_date || '';

    document.getElementById('project-role').value =
        projectDraft.participation_role || '';

    document.getElementById('project-description').value =
        projectDraft.description || '';

    document.getElementById('project-achievements').value =
        projectDraft.achievements || '';

    document.getElementById('project-url').value =
        projectDraft.external_url || '';

    // 수정 중이던 프로젝트라면 수정 모드 복원
    editingProjectId = projectDraft.editing_project_id ?? null;

    document.getElementById('add-project-btn').textContent =
        editingProjectId !== null
            ? '프로젝트 수정 완료'
            : '프로젝트 등록';
}

// 입력값이 변경될 때마다 임시저장
document.getElementById('project-form').addEventListener(
    'input',
    saveProjectDraft
);

document.getElementById('project-form').addEventListener(
    'change',
    saveProjectDraft
);

// HTML에 안전하게 표시하기 위한 처리
function escapeProjectHTML(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// 프로젝트 목록 불러오기
async function loadProjects() {
    const projectList = document.getElementById('project-list');

    try {
        const response = await fetch('/api/portfolio/projects');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || '프로젝트 목록을 불러오지 못했습니다.');
        }

        portfolioProjects = data.projects;

        if (!Array.isArray(portfolioProjects) || portfolioProjects.length === 0) {
            projectList.innerHTML = '<p>등록된 프로젝트 정보가 없습니다.</p>';
            return;
        }

        projectList.innerHTML = portfolioProjects.map(project => `
            <div class="education-card">
                <h3>${escapeProjectHTML(project.project_name)}</h3>

                ${project.project_type
                    ? `<p><strong>프로젝트 유형:</strong> ${escapeProjectHTML(project.project_type)}</p>`
                    : ''}

                ${project.start_date || project.end_date
                    ? `<p><strong>기간:</strong>
                        ${escapeProjectHTML(project.start_date ? String(project.start_date).slice(0, 10) : '미정')}
                        ~
                        ${escapeProjectHTML(project.end_date ? String(project.end_date).slice(0, 10) : '미정')}
                    </p>`
                    : ''}

                ${project.participation_role
                    ? `<p><strong>참여 역할:</strong> ${escapeProjectHTML(project.participation_role)}</p>`
                    : ''}

                ${project.description
                    ? `<p><strong>프로젝트 설명:</strong><br>${escapeProjectHTML(project.description)}</p>`
                    : ''}

                ${project.achievements
                    ? `<p><strong>주요 성과:</strong><br>${escapeProjectHTML(project.achievements)}</p>`
                    : ''}

                ${project.external_url
                    ? `<p><strong>관련 링크:</strong>
                        <a href="${escapeProjectHTML(project.external_url)}"
                           target="_blank"
                           rel="noopener noreferrer">프로젝트 링크 열기</a>
                    </p>`
                    : ''}

                <button type="button" class="edit-project-btn" data-id="${project.id}">
                    수정
                </button>

                <button type="button" class="delete-project-btn" data-id="${project.id}">
                    삭제
                </button>
            </div>
        `).join('');

    } catch (error) {
        console.error('프로젝트 목록 불러오기 오류:', error);
        projectList.innerHTML = '<p>프로젝트 목록을 불러오는 중 오류가 발생했습니다.</p>';
    }
}

// 프로젝트 등록 및 수정
document.getElementById('project-form').addEventListener('submit', async function (event) {
    event.preventDefault();

    const projectName = document.getElementById('project-name').value.trim();

    if (!projectName) {
        alert('프로젝트명을 입력해 주세요.');
        return;
    }

    const projectData = {
        project_name: projectName,
        project_type: document.getElementById('project-type').value.trim(),
        start_date: document.getElementById('project-start').value || null,
        end_date: document.getElementById('project-end').value || null,
        participation_role: document.getElementById('project-role').value.trim(),
        description: document.getElementById('project-description').value.trim(),
        achievements: document.getElementById('project-achievements').value.trim(),
        external_url: document.getElementById('project-url').value.trim()
    };

    const isEditing = editingProjectId !== null;
    const url = isEditing
        ? `/api/portfolio/projects/${editingProjectId}`
        : '/api/portfolio/projects';

    try {
        const response = await fetch(url, {
            method: isEditing ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(projectData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || '프로젝트 저장에 실패했습니다.');
            return;
        }

        alert(isEditing ? '프로젝트가 수정되었습니다!' : '프로젝트가 등록되었습니다!');

        resetProjectForm();
        await loadProjects();

    } catch (error) {
        console.error('프로젝트 저장 오류:', error);
        alert('프로젝트 저장 중 오류가 발생했습니다.');
    }
});

// 프로젝트 수정 및 삭제 버튼 처리
document.getElementById('project-list').addEventListener('click', async function (event) {
    const editButton = event.target.closest('.edit-project-btn');
    const deleteButton = event.target.closest('.delete-project-btn');

    // 수정 버튼
    if (editButton) {
        const projectId = Number(editButton.dataset.id);
        const project = portfolioProjects.find(item => item.id === projectId);

        if (!project) {
            alert('프로젝트 정보를 찾을 수 없습니다.');
            return;
        }

        editingProjectId = projectId;

        document.getElementById('project-name').value = project.project_name || '';
        document.getElementById('project-type').value = project.project_type || '';
        document.getElementById('project-start').value = project.start_date
            ? String(project.start_date).slice(0, 10)
            : '';
        document.getElementById('project-end').value = project.end_date
            ? String(project.end_date).slice(0, 10)
            : '';
        document.getElementById('project-role').value = project.participation_role || '';
        document.getElementById('project-description').value = project.description || '';
        document.getElementById('project-achievements').value = project.achievements || '';
        document.getElementById('project-url').value = project.external_url || '';

        document.getElementById('add-project-btn').textContent = '프로젝트 수정 완료';
        saveProjectDraft();

        document.getElementById('project-form').scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });

        return;
    }

    // 삭제 버튼
    if (deleteButton) {
        const projectId = deleteButton.dataset.id;

        if (!confirm('이 프로젝트를 삭제할까요?')) {
            return;
        }

        try {
            const response = await fetch(`/api/portfolio/projects/${projectId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.message || '프로젝트 삭제에 실패했습니다.');
                return;
            }

            alert('프로젝트가 삭제되었습니다!');
            await loadProjects();

        } catch (error) {
            console.error('프로젝트 삭제 오류:', error);
            alert('프로젝트 삭제 중 오류가 발생했습니다.');
        }
    }
});

// 등록/수정 폼 초기화
function resetProjectForm() {
    document.getElementById('project-form').reset();

    // 임시저장된 프로젝트 입력값 삭제
    localStorage.removeItem(projectDraftKey);

    editingProjectId = null;
    document.getElementById('add-project-btn').textContent = '프로젝트 등록';
}

// 페이지가 열리면 정보 불러오기
async function initializePortfolio() {
    try {
        // 먼저 포트폴리오 계정 확인 및 생성
        const accountResponse = await fetch('/api/portfolio/account');
        const accountData = await accountResponse.json();

        if (!accountResponse.ok || !accountData.success) {
            console.error('포트폴리오 계정 확인 실패:', accountData.message);
            alert(accountData.message || '포트폴리오 계정을 확인하지 못했습니다.');
            return;
        }

        console.log('포트폴리오 계정 확인 완료:', accountData.accountId);

        // 계정 확인이 끝난 뒤 자기소개 불러오기
        await loadProfile();

        // 계정 확인이 끝난 뒤 기존 정보 불러오기
        loadEducationDraft();
        loadEducations();

        loadCertificateDraft();
        loadCertificates();

        loadSkillDraft();
        loadSkills();

        loadActivityDraft();
        loadActivities();

        loadProjectDraft();
        loadProjects();

    } catch (error) {
        console.error('포트폴리오 초기화 오류:', error);
        alert('포트폴리오 정보를 불러오는 중 오류가 발생했습니다.');
    }
}

initializePortfolio();