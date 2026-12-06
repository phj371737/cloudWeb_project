
const analyzeButton = document.getElementById('competency-analyze-button');
const loadingMessage = document.getElementById('competency-loading');
const statusMessage = document.getElementById('competency-status');
const detailList = document.getElementById('competency-detail-list');
const chartCanvas = document.getElementById('competency-chart');

let competencyChart = null;

// 학교의 6개 역량
const competencyLabels = [
    '자기경영',
    '글로벌',
    '나눔',
    '소통',
    '융합',
    '도전성취'
];

// 사용자 입력 및 AI 결과를 HTML로 해석하지 않도록 처리
function escapeHTML(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// 분석 결과 표시
function renderCompetencyResult(analysis) {
    const axes = analysis.axes || [];

    // 역량별 점수 준비
    const scores = competencyLabels.map(label => {
        const axis = axes.find(item => item.label === label);

        // 근거가 부족한 경우 null로 표시
        if (!axis || axis.score === null || axis.score === undefined) {
            return null;
        }

        const score = Number(axis.score);

        if (!Number.isFinite(score)) {
            return null;
        }

        return Math.max(0, Math.min(100, score));
    });

    // 기존 그래프가 있다면 제거
    if (competencyChart) {
        competencyChart.destroy();
    }

    // 육각형 레이더 차트 생성
    competencyChart = new Chart(chartCanvas, {
        type: 'radar',

        data: {
            labels: competencyLabels,

            datasets: [{
                label: '포트폴리오 근거 수준',
                data: scores,

                backgroundColor: 'rgba(124, 131, 253, 0.18)',
                borderColor: '#7c83fd',
                borderWidth: 2,

                pointBackgroundColor: '#686ff0',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 5
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                r: {
                    min: 0,
                    max: 100,

                    ticks: {
                        stepSize: 20,
                        backdropColor: 'transparent',
                        color: '#999bab'
                    },

                    grid: {
                        color: '#e8e8f2'
                    },

                    angleLines: {
                        color: '#e8e8f2'
                    },

                    pointLabels: {
                        color: '#55556b',
                        font: {
                            size: 13,
                            weight: '600'
                        }
                    }
                }
            },

            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: '#686883'
                    }
                }
            }
        }
    });

    // 역량별 상세 설명 표시
    renderCompetencyDetails(axes);

    // 분석 안내 문구
    statusMessage.textContent =
        analysis.overallMessage ||
        '포트폴리오 기록을 바탕으로 역량 분석이 완료되었습니다.';

    loadingMessage.hidden = true;
}

// 역량별 상세 분석 표시
function renderCompetencyDetails(axes) {
    detailList.innerHTML = competencyLabels.map(label => {
        const axis = axes.find(item => item.label === label);

        if (!axis) {
            return `
                <article class="competency-detail-card">
                    <h3>${escapeHTML(label)}</h3>
                    <p>아직 분석 결과가 없습니다.</p>
                </article>
            `;
        }

        const scoreText =
            axis.score === null || axis.score === undefined
                ? '분석 근거 부족'
                : `근거 수준: ${escapeHTML(axis.score)}점`;

        const evidence = Array.isArray(axis.evidence)
            ? axis.evidence
            : [];

        const evidenceHTML = evidence.length > 0
            ? evidence.map(item => `
                <p>
                    <strong>${escapeHTML(item.title || '포트폴리오 기록')}</strong><br>
                    ${escapeHTML(item.reason || item.excerpt || '')}
                </p>
            `).join('')
            : '<p>현재 기록에서 구체적인 근거를 충분히 찾지 못했습니다.</p>';

        return `
            <article class="competency-detail-card">
                <h3>${escapeHTML(label)}</h3>
                <p>${scoreText}</p>
                <p>${escapeHTML(axis.summary || '')}</p>
                ${evidenceHTML}
            </article>
        `;
    }).join('');
}

// 분석 버튼 클릭
analyzeButton.addEventListener('click', async () => {
    analyzeButton.disabled = true;
    analyzeButton.textContent = '역량 분석 중...';

    loadingMessage.hidden = false;
    loadingMessage.textContent = '포트폴리오 기록을 분석하고 있습니다...';

    statusMessage.textContent = '잠시 기다려 주세요.';

    detailList.innerHTML = `
        <div class="competency-empty">
            역량 분석 결과를 준비하고 있습니다...
        </div>
    `;

    try {
        const response = await fetch('/api/competency/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || '역량 분석에 실패했습니다.'
            );
        }

        renderCompetencyResult(data.analysis);

    } catch (error) {
        console.error('역량 분석 오류:', error);

        loadingMessage.hidden = false;
        loadingMessage.textContent = '분석을 완료하지 못했습니다.';

        statusMessage.textContent =
            error.message || '잠시 후 다시 시도해 주세요.';

        detailList.innerHTML = `
            <div class="competency-empty">
                분석 결과를 불러오지 못했습니다.<br>
                잠시 후 다시 시도해 주세요.
            </div>
        `;

    } finally {
        analyzeButton.disabled = false;
        analyzeButton.textContent = '역량 분석하기';
    }
});
