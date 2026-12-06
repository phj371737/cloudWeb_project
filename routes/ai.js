
const express = require('express');
const router = express.Router();

// Gemini API 테스트
router.get('/test', async (req, res) => {
    try {
        // 로그인 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        // 환경변수에 API 키가 있는지 확인
        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                success: false,
                message: '.env에서 GEMINI_API_KEY를 찾을 수 없습니다.'
            });
        }

        // CommonJS 프로젝트에서 SDK를 동적으로 불러오기
        const { GoogleGenAI } = await import('@google/genai');

        const ai = new GoogleGenAI({
            apiKey: apiKey
        });

        // 포트폴리오 정보가 아닌 짧은 테스트 문장만 전송
        const response = await ai.models.generateContent({
            model: 'gemini-3.7-flash',
            contents: '한국어로 "Gemini API 연결 성공!"이라고 짧게 답해 주세요.'
        });

        res.json({
            success: true,
            message: 'Gemini API 연결 성공!',
            result: response.text
        });

    } catch (error) {
        console.error('Gemini API 테스트 오류:', error);

        res.status(500).json({
            success: false,
            message: 'Gemini API 호출에 실패했습니다.',
            error: error.message
        });
    }
});


 // AI 경험 분석
router.post('/analyze', async (req, res) => {
    try {
        // 로그인 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const { company, position, question, experiences } = req.body;

        // 필수 입력 확인
        if (!company || !position || !question) {
            return res.status(400).json({
                success: false,
                message: '기업, 직무, 자소서 질문을 모두 입력해 주세요.'
            });
        }

        // 선택 경험 확인
        if (!Array.isArray(experiences) || experiences.length === 0) {
            return res.status(400).json({
                success: false,
                message: '분석할 포트폴리오 경험을 선택해 주세요.'
            });
        }

        // 너무 많은 데이터가 한 번에 전달되지 않도록 제한
        if (experiences.length > 8) {
            return res.status(400).json({
                success: false,
                message: '경험은 최대 8개까지 선택할 수 있습니다.'
            });
        }

        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                success: false,
                message: 'Gemini API 키 설정을 확인해 주세요.'
            });
        }

        const { GoogleGenAI } = await import('@google/genai');

        const ai = new GoogleGenAI({
            apiKey: apiKey
        });

        // AI에게 전달할 경험 정보 정리
        const experienceText = experiences.map((experience, index) => {
            return `
[경험 ${index + 1}]
분류: ${experience.category || ''}
제목: ${experience.title || ''}
기관: ${experience.organization || ''}
설명: ${experience.description || ''}
상세 정보: ${experience.detail || ''}
`;
        }).join('\n');

        const prompt = `
당신은 취업 자기소개서 작성을 돕는 전문적인 커리어 코치입니다.

사용자가 실제로 등록한 포트폴리오 경험을 바탕으로
지원 직무와 자기소개서 질문에 적합한 경험을 분석해 주세요.

[지원 정보]
기업: ${company}
직무: ${position}
자기소개서 질문: ${question}

[사용자가 선택한 포트폴리오 경험]
${experienceText}

다음 형식으로 한국어 답변을 작성해 주세요.

1. 경험 적합도 분석
각 경험이 지원 직무와 자기소개서 질문에 얼마나 적합한지 설명합니다.

2. 핵심 강조 포인트
자기소개서에서 강조하면 좋을 역량과 경험의 구체적인 부분을 알려줍니다.

3. 자기소개서 작성 방향
선택한 경험을 질문에 맞게 어떤 순서와 흐름으로 작성하면 좋을지 제안합니다.

4. 자기소개서 초안
사용자가 제공한 사실만 활용하여 자연스러운 초안을 작성합니다.

중요한 규칙:
- 사용자가 제공하지 않은 성과, 수치, 역할, 사실을 절대로 만들어내지 마세요.
- 정보가 부족한 부분은 추측하지 말고 추가로 작성할 내용을 안내하세요.
- 과장된 표현보다 구체적이고 진솔한 표현을 사용하세요.
- 결과는 한국어로 작성하세요.
`;

        const response = await ai.models.generateContent({
            model: 'gemini-3.7-flash',
            contents: prompt,
            config: {
                temperature: 0.4,
                maxOutputTokens: 4000
            }
        });

        res.json({
            success: true,
            result: response.text
        });

    } catch (error) {
        console.error('AI 경험 분석 오류:', error);

        res.status(500).json({
            success: false,
            message: 'AI 경험 분석 중 오류가 발생했습니다.',
            error: error.message
        });
    }
});

module.exports = router;
