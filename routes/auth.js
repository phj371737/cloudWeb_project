const axios = require('axios');
const express = require('express');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const { pool } = require('../config/database');

const router = express.Router();

const oauthClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_CALLBACK_URL
);

// 구글 로그인 시작
router.get('/google', (req, res) => {
    const state = crypto.randomBytes(32).toString('hex');

    req.session.oauthState = state;

    const authUrl = oauthClient.generateAuthUrl({
        access_type: 'online',
        scope: ['openid', 'email', 'profile'],
        state: state,
        prompt: 'select_account'
    });

    res.redirect(authUrl);
});


// 구글 로그인 콜백
router.get('/google/callback', async (req, res) => {
    try {
        const { code, state, error } = req.query;

        if (error) {
            return res.status(400).send('구글 로그인이 취소되었거나 거부되었습니다.');
        }

        if (!code || !state || state !== req.session.oauthState) {
            return res.status(400).send('인증 정보가 올바르지 않습니다. 다시 로그인해 주세요.');
        }

        delete req.session.oauthState;

        // 인증 코드를 토큰으로 교환
        const { tokens } = await oauthClient.getToken(code);

        if (!tokens.id_token) {
            return res.status(401).send('구글 ID 토큰을 받지 못했습니다.');
        }

        // ID 토큰 검증
        const ticket = await oauthClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        // 구글 회원 정보 추출
        const provider = 'google';
        const providerId = payload.sub;
        const name = payload.name || null;
        const email = payload.email || null;
        const profileImage = payload.picture || null;

        // 회원 정보 저장 또는 기존 회원 정보 갱신
        await pool.execute(
            `INSERT INTO MEMBER
                (provider, provider_id, name, email, profile_image)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = ?, email = ?, profile_image = ?`,
            [
                provider,
                providerId,
                name,
                email,
                profileImage,
                name,
                email,
                profileImage
            ]
        );

        // DB에 저장된 회원 정보 조회
        const [rows] = await pool.execute(
            `SELECT member_id, provider, provider_id, name, email, profile_image
             FROM MEMBER
             WHERE provider = ? AND provider_id = ?`,
            [provider, providerId]
        );

        const member = rows[0];

        if (!member) {
            return res.status(500).send('회원 정보를 확인할 수 없습니다.');
        }

        // 기존 세션 재생성
        req.session.regenerate((sessionError) => {
            if (sessionError) {
                console.error('세션 생성 오류:', sessionError.message);
                return res.status(500).send('로그인 세션 생성에 실패했습니다.');
            }

            // DB 회원 정보를 세션에 저장
            req.session.user = {
                memberId: member.member_id,
                provider: member.provider,
                providerId: member.provider_id,
                name: member.name,
                email: member.email,
                profileImage: member.profile_image
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error('세션 저장 오류:', saveError.message);
                    return res.status(500).send('로그인 정보 저장에 실패했습니다.');
                }

                res.redirect('/auth/me');
            });
        });

    } catch (error) {
        console.error('Google 로그인 처리 오류:', error.message);
        res.status(500).send('구글 로그인 처리 중 오류가 발생했습니다.');
    }
});


// ================================
// 카카오 로그인 시작
// ================================
router.get('/kakao', (req, res) => {
    const state = crypto.randomBytes(32).toString('hex');

    req.session.kakaoOauthState = state;

    const params = new URLSearchParams({
        response_type: 'code',
        client_id: process.env.KAKAO_REST_API_KEY,
        redirect_uri: process.env.KAKAO_CALLBACK_URL,
        state: state
    });

    const kakaoAuthUrl =
        `https://kauth.kakao.com/oauth/authorize?${params.toString()}`;

    res.redirect(kakaoAuthUrl);
});


// ================================
// 카카오 로그인 콜백
// ================================
router.get('/kakao/callback', async (req, res) => {
    try {
        const { code, state, error } = req.query;

        if (error) {
            return res.status(400).send('카카오 로그인이 취소되었거나 거부되었습니다.');
        }

        if (!code || !state || state !== req.session.kakaoOauthState) {
            return res.status(400).send('카카오 인증 정보가 올바르지 않습니다.');
        }

        delete req.session.kakaoOauthState;

        // 1. 인가 코드로 액세스 토큰 요청
        const tokenParams = new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: process.env.KAKAO_REST_API_KEY,
            redirect_uri: process.env.KAKAO_CALLBACK_URL,
            code: code,
            client_secret: process.env.KAKAO_CLIENT_SECRET
        });

        const tokenResponse = await axios.post(
            'https://kauth.kakao.com/oauth/token',
            tokenParams.toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8'
                }
            }
        );

        const accessToken = tokenResponse.data.access_token;

        if (!accessToken) {
            throw new Error('카카오 액세스 토큰을 받지 못했습니다.');
        }

        // 2. 액세스 토큰으로 카카오 사용자 정보 조회
        const userResponse = await axios.get(
            'https://kapi.kakao.com/v2/user/me',
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            }
        );

        const kakaoUser = userResponse.data;
        const kakaoAccount = kakaoUser.kakao_account || {};
        const profile = kakaoAccount.profile || {};

        // 3. 카카오 회원 정보 추출
        const provider = 'kakao';
        const providerId = String(kakaoUser.id);
        const name = profile.nickname || null;
        const email = kakaoAccount.email || null;
        const profileImage = profile.profile_image_url || null;

        // 4. 회원 정보 저장 또는 기존 회원 정보 갱신
        await pool.execute(
            `INSERT INTO MEMBER
                (provider, provider_id, name, email, profile_image)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = ?, email = ?, profile_image = ?`,
            [
                provider,
                providerId,
                name,
                email,
                profileImage,
                name,
                email,
                profileImage
            ]
        );

        // 5. DB에서 회원 정보 조회
        const [rows] = await pool.execute(
            `SELECT member_id, provider, provider_id, name, email, profile_image
             FROM MEMBER
             WHERE provider = ? AND provider_id = ?`,
            [provider, providerId]
        );

        const member = rows[0];

        if (!member) {
            return res.status(500).send('카카오 회원 정보를 확인할 수 없습니다.');
        }

        // 6. 세션 재생성 및 로그인 처리
        req.session.regenerate((sessionError) => {
            if (sessionError) {
                console.error('카카오 세션 생성 오류:', sessionError.message);
                return res.status(500).send('로그인 세션 생성에 실패했습니다.');
            }

            req.session.user = {
                memberId: member.member_id,
                provider: member.provider,
                providerId: member.provider_id,
                name: member.name,
                email: member.email,
                profileImage: member.profile_image
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error('카카오 세션 저장 오류:', saveError.message);
                    return res.status(500).send('로그인 정보 저장에 실패했습니다.');
                }

                res.redirect('/auth/me');
            });
        });

    } catch (error) {
        console.error(
            '카카오 로그인 오류:',
            error.response?.data || error.message
        );

        res.status(500).send('카카오 로그인 처리 중 오류가 발생했습니다.');
    }
});


// 현재 로그인한 사용자 확인
router.get('/me', (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: '로그인되어 있지 않습니다.'
        });
    }

    res.json({
        success: true,
        message: '로그인 성공!',
        user: req.session.user
    });
});

// 로그아웃
router.get('/logout', (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).send('로그아웃에 실패했습니다.');
        }

        res.clearCookie('connect.sid');
        res.send('로그아웃 성공! <a href="/">홈으로 돌아가기</a>');
    });
});

module.exports = router;