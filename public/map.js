// 지도 초기 설정
const mapOptions = {
    center: new naver.maps.LatLng(37.5665, 126.9780),
    zoom: 13
};

const map = new naver.maps.Map('map', mapOptions);

// 마커 저장 배열
const markers = [];

// DB에서 기업 정보 가져오기
async function loadCompanies() {
    const message = document.getElementById('search-message');

    try {
        const response = await fetch('/api/companies');
        const data = await response.json();

        if (!data.success) {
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

            const infoWindow = new naver.maps.InfoWindow({
                content: `
                    <div style="padding: 12px; min-width: 180px;">
                        <strong>${company.company_name}</strong>
                        <p style="margin-top: 6px; font-size: 12px;">
                            ${company.address}
                        </p>
                        ${company.website ? `
                            <a href="${company.website}" target="_blank" rel="noopener noreferrer">
                                홈페이지 방문
                            </a>
                        ` : ''}
                    </div>
                `
            });

            naver.maps.Event.addListener(marker, 'click', function() {
                infoWindow.open(map, marker);
            });

            markers.push({
                name: company.company_name,
                marker: marker
            });
        });

        // 기업들이 모두 보이도록 지도 범위 조정
        if (markers.length > 0) {
            const bounds = new naver.maps.LatLngBounds();

            markers.forEach(company => {
                bounds.extend(company.marker.getPosition());
            });

            map.fitBounds(bounds);
        }

        message.textContent = `${companies.length}개 기업 정보를 불러왔습니다.`;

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

    const result = markers.find(company =>
        company.name.includes(keyword)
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

// 기업 정보 불러오기
loadCompanies();