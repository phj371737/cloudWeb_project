const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// 로그인한 회원의 포트폴리오 계정 확인 및 생성
router.get('/account', async (req, res) => {
    try {
        // 로그인 여부 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

        // 로그인 계정의 고유 정보 확인
        const provider = user.provider;
        const providerUserId = user.providerId;

        if (!provider || !providerUserId) {
            return res.status(400).json({
                success: false,
                message: '회원 정보를 확인할 수 없습니다.'
            });
        }

        // 공통 포트폴리오 계정 생성
        // 이미 존재하는 계정이라면 기존 번호를 유지
        await pool.query(
            `INSERT INTO portfolio_accounts
                (provider, provider_user_id)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
            [provider, providerUserId]
        );

        // 생성되었거나 기존에 존재하던 계정 번호 조회
        const [accounts] = await pool.query(
            `SELECT id
             FROM portfolio_accounts
             WHERE provider = ?
               AND provider_user_id = ?`,
            [provider, providerUserId]
        );

        res.json({
            success: true,
            accountId: accounts[0].id,
            message: '포트폴리오 계정 확인 완료!'
        });

    } catch (error) {
        console.error('포트폴리오 계정 확인 오류:', error);

        res.status(500).json({
            success: false,
            message: '포트폴리오 계정을 확인하지 못했습니다.'
        });
    }
});

// 자기소개 정보 조회 및 기본 프로필 생성
router.get('/profile', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

        // 포트폴리오 계정 확인
        const [accounts] = await pool.query(
            `SELECT id
             FROM portfolio_accounts
             WHERE provider = ?
               AND provider_user_id = ?`,
            [user.provider, user.providerId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '포트폴리오 계정을 찾을 수 없습니다.'
            });
        }

        const accountId = accounts[0].id;

        // 기본 프로필이 없다면 생성
        await pool.query(
            `INSERT INTO portfolio_profiles (account_id)
             VALUES (?)
             ON DUPLICATE KEY UPDATE account_id = account_id`,
            [accountId]
        );

        // 자기소개 정보 조회
        const [profiles] = await pool.query(
            `SELECT id, introduction, created_at, updated_at
             FROM portfolio_profiles
             WHERE account_id = ?`,
            [accountId]
        );

        res.json({
            success: true,
            profile: profiles[0]
        });

    } catch (error) {
        console.error('포트폴리오 프로필 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '프로필 정보를 불러오지 못했습니다.'
        });
    }
});

module.exports = router;