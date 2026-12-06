const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// 역량 분석 API
router.post('/analyze', async (req, res) => {
    try {
        // 1. 로그인 여부 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

        // 2. 로그인한 사용자의 포트폴리오 계정 조회
        const [accounts] = await pool.query(
            `SELECT id
             FROM portfolio_accounts
             WHERE provider = ? AND provider_user_id = ?`,
            [user.provider, user.providerId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '포트폴리오 계정을 찾을 수 없습니다.'
            });
        }

        const accountId = accounts[0].id;

        // 3. 해당 계정의 포트폴리오 기록 조회
        const [educations] = await pool.query(
            `SELECT school_name, major, degree, start_date, end_date, description
             FROM portfolio_educations
             WHERE account_id = ?`,
            [accountId]
        );

        const [certificates] = await pool.query(
            `SELECT certificate_name, issuing_organization, acquired_date, description
             FROM portfolio_certificates
             WHERE account_id = ?`,
            [accountId]
        );

        const [skills] = await pool.query(
            `SELECT skill_name, proficiency, description
             FROM portfolio_skills
             WHERE account_id = ?`,
            [accountId]
        );

        const [activities] = await pool.query(
            `SELECT activity_type, activity_name, organization,
                    start_date, end_date, description
             FROM portfolio_activities
             WHERE account_id = ?`,
            [accountId]
        );

        const [projects] = await pool.query(
            `SELECT project_name, project_type, start_date, end_date,
                    participation_role, description, achievements, external_url
             FROM portfolio_projects
             WHERE account_id = ?`,
            [accountId]
        );

        // 4. 분석할 기록을 하나의 배열로 정리
        const records = [];

        educations.forEach(item => {
            records.push({
                type: '학력',
                title: item.school_name,
                content: [
                    item.major,
                    item.degree,
                    item.description
                ].filter(Boolean).join(' / ')
            });
        });

        certificates.forEach(item => {
            records.push({
                type: '자격증',
                title: item.certificate_name,
                content: [
                    item.issuing_organization,
                    item.description
                ].filter(Boolean).join(' / ')
            });
        });

        skills.forEach(item => {
            records.push({
                type: '기술',
                title: item.skill_name,
                content: [
                    item.proficiency,
                    item.description
                ].filter(Boolean).join(' / ')
            });
        });

        activities.forEach(item => {
            records.push({
                type: '활동',
                title: item.activity_name,
                content: [
                    item.activity_type,
                    item.organization,
                    item.description
                ].filter(Boolean).join(' / ')
            });
        });

        projects.forEach(item => {
            records.push({
                type: '프로젝트',
                title: item.project_name,
                content: [
                    item.project_type,
                    item.participation_role,
                    item.description,
                    item.achievements
                ].filter(Boolean).join(' / ')
            });
        });

        // 내용이 없는 기록은 분석 대상에서 제외
        const usableRecords = records.filter(record =>
            record.title && (record.content || record.title)
        );

        // 기록이 하나도 없는 경우
        if (usableRecords.length === 0) {
            return res.json({
                success: true,
                analysis: {
                    axes: [
                        '자기경영', '글로컬', '나눔',
                        '소통', '융합', '도전성취'
                    ].map(label => ({
                        label,
                        score: null,
                        summary: '분석할 포트폴리오 기록이 부족합니다.',
                        evidence: []
                    })),
                    overallMessage:
                        '등록된 포트폴리오 기록이 없어 역량을 분석하기 어렵습니다. 기록을 추가한 뒤 다시 분석해 주세요.'
                }
            });
        }

        // 5. Gemini API 설정 확인
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                success: false,
                message: 'Gemini API 키가 설정되어 있지 않습니다.'
            });
        }

        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        // 6. Gemini에게 분석 요청
        const prompt = `
너는 대학생의 포트폴리오 기록을 분석하는 도우미야.

아래 6개 역량 기준으로 포트폴리오 기록을 분석해 줘.

[역량 기준]
1. 자기경영: 목표 설정, 계획, 자기주도 학습, 자기 관리, 성장
2. 글로컬: 외국어, 국제 경험, 문화 이해, 다양한 관점
3. 나눔: 봉사, 기여, 공동체 지원, 다른 사람을 돕는 활동
4. 소통: 발표, 의견 전달, 협업, 조율, 의사소통
5. 융합: 여러 지식이나 기술의 결합, 창의적 문제 해결
6. 도전성취: 새로운 도전, 어려움 극복, 목표 달성, 결과물 완성

이 기준은 포트폴리오 분석을 위한 참고 기준이야.
실제 능력을 객관적으로 측정하거나 공식적인 평가를 내리는 것이 아니야.

[분석 규칙]
- 기록에 명시된 내용만 근거로 판단해.
- 기록에 없는 경험이나 성과를 만들어 내지 마.
- 한 기록이 여러 역량의 근거가 될 수 있어.
- 근거가 부족한 역량은 점수를 null로 표시해.
- 기록이 없다는 이유만으로 해당 역량이 낮다고 판단하지 마.
- 점수는 실제 능력이 아니라 포트폴리오에 나타난 근거 수준이야.
- 근거가 있다면 어떤 기록의 어떤 내용이 관련되는지 설명해.
- evidence의 recordIndex는 아래 기록 배열의 인덱스 번호를 사용해.

[점수 기준]
0~30: 관련 근거가 매우 제한적
31~60: 일부 관련 근거가 확인됨
61~80: 구체적인 관련 근거가 여러 부분에서 확인됨
81~100: 매우 구체적이고 풍부한 관련 근거가 확인됨

근거가 없거나 판단하기 어려우면 점수를 억지로 부여하지 말고 null로 반환해.

[포트폴리오 기록]
${JSON.stringify(usableRecords, null, 2)}

반드시 아래 JSON 형식으로만 답해.
마크다운이나 코드 블록은 사용하지 마.

{
  "axes": [
    {
      "label": "자기경영",
      "score": 0,
      "summary": "분석 요약",
      "evidence": [
        {
          "recordIndex": 0,
          "reason": "이 기록이 해당 역량과 관련되는 이유",
          "excerpt": "기록에서 확인한 근거 내용"
        }
      ]
    }
  ],
  "overallMessage": "전체 분석 안내"
}

axes에는 위에서 지정한 6개 역량을 모두 포함해.
score는 0~100 사이의 숫자 또는 null이야.
`;

        const response = await ai.models.generateContent({
            model: 'gemini-3.7-flash',
            contents: prompt,
            config: {
                temperature: 0.2,
                maxOutputTokens: 4000
            }
        });

        // 7. Gemini 응답을 JSON으로 변환
        let resultText = response.text.trim();

        // 혹시 응답에 코드 블록이 포함된 경우 제거
        resultText = resultText
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '');

        const analysis = JSON.parse(resultText);

        const competencyLabels = [
            '자기경영', '글로컬', '나눔',
            '소통', '융합', '도전성취'
        ];

        // 8. 응답 검증 및 실제 포트폴리오 기록과 근거 연결
        const axes = competencyLabels.map(label => {
            const axis = Array.isArray(analysis.axes)
                ? analysis.axes.find(item => item.label === label)
                : null;

            if (!axis) {
                return {
                    label,
                    score: null,
                    summary: '분석 결과를 확인할 수 없습니다.',
                    evidence: []
                };
            }

            const rawScore = axis.score;
            const score = rawScore === null
                ? null
                : Number(rawScore);

            const validScore =
                score !== null &&
                Number.isFinite(score) &&
                score >= 0 &&
                score <= 100;

            const evidence = Array.isArray(axis.evidence)
                ? axis.evidence
                    .filter(item =>
                        Number.isInteger(item.recordIndex) &&
                        item.recordIndex >= 0 &&
                        item.recordIndex < usableRecords.length
                    )
                    .map(item => {
                        const record = usableRecords[item.recordIndex];

                        return {
                            title: record.title,
                            reason: String(item.reason || ''),
                            excerpt: String(item.excerpt || '')
                        };
                    })
                : [];

            return {
                label,
                score: validScore && evidence.length > 0
                    ? score
                    : null,
                summary: String(axis.summary || ''),
                evidence
            };
        });

        return res.json({
            success: true,
            analysis: {
                axes,
                overallMessage: String(
                    analysis.overallMessage ||
                    '포트폴리오 기록을 바탕으로 분석했습니다.'
                )
            }
        });

    } catch (error) {
        console.error('역량 분석 오류:', error);

        return res.status(500).json({
            success: false,
            message: '역량 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
        });
    }
});

module.exports = router;