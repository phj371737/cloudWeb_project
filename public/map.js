
// 지도 초기 설정
const mapOptions = {
    center: new naver.maps.LatLng(37.5665, 126.9780),
    zoom: 13
};

const map = new naver.maps.Map('map', mapOptions);

// 마커 저장 배열
const markers = [];

// 수정 중인 기업 ID
let editingCompanyId = null;

// HTML 요소 가져오기
const companyForm = document.getElementById('company-form');
const companyNameInput = document.getElementById('company-name');
const companyAddressInput = document.getElementById('company-address');
const companyWebsiteInput = document.getElementById('company-website');

const formTitle = document.getElementById('company-form-title');
const formDescription = document.getElementById('company-form-description');
const submitButton = document.getElementById('company-submit-button');
const cancelButton = document.getElementById('cancel-edit-button');
const registerMessage = document.getElementById('register-message');
const registerSection = document.getElementById('company-register');


// 지도 범위 조정
function fitMapToMarkers() {
    if (markers.length === 0) {
        map.setCenter(new naver.maps.LatLng(37.5665, 126.9780));
        map.setZoom(13);
        return;
    }

    const bounds = new naver.maps.LatLngBounds();

    markers.forEach(company => {
        bounds.extend(company.marker.getPosition());
    });

    map.fitBounds(bounds);
}


// 기업 정보창 생성
function createInfoWindow(company, marker) {

    // HTML 문자열 대신 DOM 요소 사용
    const content = document.createElement('div');
    content.style.padding = '12px';
    content.style.minWidth = '180px';

    const name = document.createElement('strong');
    name.textContent = company.company_name;

    const address = document.createElement('p');
    address.textContent = company.address;
    address.style.marginTop = '6px';
    address.style.fontSize = '12px';

    content.appendChild(name);
    content.appendChild(address);

    // 홈페이지가 등록되어 있는 경우
    if (company.website) {
        const website = document.createElement('a');

        website.textContent = '홈페이지 방문';
        website.href = company.website;
        website.target = '_blank';
        website.rel = 'noopener noreferrer';

        content.appendChild(website);
    }

    // 수정 및 삭제 버튼 영역
    const actions = document.createElement('div');
    actions.className = 'company-info-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'info-edit-button';
    editButton.textContent = '수정';

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'info-delete-button';
    deleteButton.textContent = '삭제';

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);
    content.appendChild(actions);

    const infoWindow = new naver.maps.InfoWindow({
        content: content
    });

    // 수정 버튼
    editButton.addEventListener('click', function() {
        infoWindow.close();
        startEdit(company);
    });

    // 삭제 버튼
    deleteButton.addEventListener('click', function() {
        deleteCompany(company.company_id, company.company_name, marker, infoWindow);
    });

    return infoWindow;
}


// DB에서 기업 정보 가져오기
async function loadCompanies() {
    const message = document.getElementById('search-message');

    try {
        const response = await fetch('/api/companies');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('기업 정보 조회 실패');
        }

        const companies = data.companies;

        // 기업별 마커 생성
        companies.forEach(company => {

            const position = new naver.maps.LatLng(
                Number(company.latitude),
                Number(company.longitude)
            );

            const marker = new naver.maps.Marker({
                position: position,
                map: map,
                title: company.company_name
            });

            // 기업별 정보창 생성
            const infoWindow = createInfoWindow(company, marker);

            naver.maps.Event.addListener(marker, 'click', function() {
                infoWindow.open(map, marker);
            });

            markers.push({
                id: company.company_id,
                name: company.company_name,
                marker: marker,
                infoWindow: infoWindow
            });
        });

        // 모든 기업이 보이도록 지도 범위 조정
        fitMapToMarkers();

        message.textContent =
            `${companies.length}개 기업 정보를 불러왔습니다.`;

    } catch (error) {
        console.error('기업 정보 로딩 실패:', error);
        message.textContent = '기업 정보를 불러오지 못했습니다.';
    }
}


// 기업 검색 기능
function searchCompany() {
    const keyword = document
        .getElementById('company-search')
        .value.trim();

    const message = document.getElementById('search-message');

    if (!keyword) {
        message.textContent = '기업명을 입력해 주세요.';
        return;
    }

    // GA4 기업 검색 이벤트
    if (typeof window.trackEvent === 'function') {
        window.trackEvent('company_search');
    }

    // 대소문자 구분 없이 검색
    const result = markers.find(company =>
        company.name.toLowerCase().includes(keyword.toLowerCase())
    );

    if (!result) {
        message.textContent = '검색 결과가 없습니다.';
        return;
    }

    const position = result.marker.getPosition();

    map.setCenter(position);
    map.setZoom(16);

    message.textContent = `${result.name} 위치를 찾았습니다!`;

    naver.maps.Event.trigger(result.marker, 'click');
}


// 기업 정보 수정 모드
function startEdit(company) {

    editingCompanyId = company.company_id;

    // 기존 기업 정보 입력
    companyNameInput.value = company.company_name;
    companyAddressInput.value = company.address;
    companyWebsiteInput.value = company.website || '';

    // 제목 및 설명 변경
    formTitle.textContent = '기업 정보 수정';
    formDescription.textContent =
        '기업 정보를 수정한 후 저장해 주세요.';

    submitButton.textContent = '정보 수정';
    cancelButton.hidden = false;

    registerSection.classList.add('edit-mode');

    registerMessage.textContent = '기업 정보를 수정할 수 있습니다.';

    // 수정 폼으로 화면 이동
    registerSection.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
    });
}


// 수정 취소 및 등록 모드 복귀
function cancelEdit() {

    editingCompanyId = null;

    companyForm.reset();

    formTitle.textContent = '새로운 기업 등록';
    formDescription.textContent =
        '관심 있는 기업의 정보를 등록해 보세요.';

    submitButton.textContent = '기업 등록';
    cancelButton.hidden = true;

    registerSection.classList.remove('edit-mode');

    registerMessage.textContent = '';
}


// 기업 정보 등록 및 수정
companyForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const companyName = companyNameInput.value.trim();
    const address = companyAddressInput.value.trim();
    const website = companyWebsiteInput.value.trim();

    if (!companyName || !address) {
        registerMessage.textContent =
            '기업명과 주소를 입력해 주세요.';
        return;
    }

    const isEditing = editingCompanyId !== null;

    const url = isEditing
        ? `/api/companies/${editingCompanyId}`
        : '/api/companies';

    const method = isEditing ? 'PUT' : 'POST';

    try {
        submitButton.disabled = true;

        registerMessage.textContent = isEditing
            ? '기업 정보를 수정하고 있습니다...'
            : '기업 정보를 등록하고 있습니다...';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                company_name: companyName,
                address: address,
                website: website
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || '기업 정보 처리에 실패했습니다.'
            );
        }

        registerMessage.textContent = data.message;
        
        // GA4 기업 등록 성공 이벤트
        if (!isEditing && typeof window.trackEvent === 'function') {
            window.trackEvent('company_register');
        }

        // 등록 또는 수정 완료 후 지도 갱신
        setTimeout(() => {
            window.location.reload();
        }, 800);

    } catch (error) {
        console.error('기업 정보 처리 오류:', error);
        registerMessage.textContent = error.message;

    } finally {
        submitButton.disabled = false;
    }
});


// 기업 정보 삭제
async function deleteCompany(companyId, companyName, marker, infoWindow) {

    const confirmed = confirm(
        `"${companyName}" 기업 정보를 정말 삭제하시겠습니까?`
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/api/companies/${companyId}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || '기업 삭제에 실패했습니다.'
            );
        }

        // 정보창 닫기
        infoWindow.close();

        // 지도에서 마커 제거
        marker.setMap(null);

        // 마커 배열에서도 제거
        const index = markers.findIndex(
            company => company.id === companyId
        );

        if (index !== -1) {
            markers.splice(index, 1);
        }

        // 해당 기업을 수정 중이었다면 수정 모드 취소
        if (editingCompanyId === companyId) {
            cancelEdit();
        }

        // 지도 범위 다시 조정
        fitMapToMarkers();

        document.getElementById('search-message').textContent =
            data.message;

        // 기업 개수 갱신
        document.getElementById('search-message').textContent +=
            ` 현재 ${markers.length}개 기업이 등록되어 있습니다.`;

    } catch (error) {
        console.error('기업 삭제 오류:', error);
        alert(error.message);
    }
}


// 검색 버튼 클릭
document
    .getElementById('search-button')
    .addEventListener('click', searchCompany);


// Enter 키 검색
document
    .getElementById('company-search')
    .addEventListener('keydown', function(event) {
        if (event.key === 'Enter') {
            searchCompany();
        }
    });


// 카카오 주소 검색 기능
document
    .getElementById('address-search-button')
    .addEventListener('click', function() {

        new kakao.Postcode({
            oncomplete: function(data) {

                let selectedAddress;

                if (data.userSelectedType === 'R') {
                    selectedAddress = data.roadAddress;
                } else {
                    selectedAddress = data.jibunAddress;
                }

                companyAddressInput.value =
                    selectedAddress || data.address;
            }
        }).open();

    });


// 수정 취소 버튼
cancelButton.addEventListener('click', cancelEdit);


// 기업 정보 불러오기
loadCompanies();
