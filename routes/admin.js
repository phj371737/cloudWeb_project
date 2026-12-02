
const express = require('express');
const router = express.Router();

const { pool } = require('../config/database');
const { requireAdmin } = require('../middleware/auth');

// 관리자 접근 테스트
router.get('/check', requireAdmin, (req, res) => {
    res.json({
        success: true,
        message: '관리자 권한 확인 완료!',
        role: 'admin'
    });
});

// 회원 목록 조회
router.get('/users', requireAdmin, async (req, res) => {
    try {
        // 일반 이메일 로그인 회원
        const [localUsers] = await pool.query(`
            SELECT id, name, email, provider, role, created_at
            FROM users
            ORDER BY id DESC
        `);

        // 구글 및 카카오 로그인 회원
        const [socialUsers] = await pool.query(`
            SELECT member_id, name, email, provider, role, created_at
            FROM MEMBER
            ORDER BY member_id DESC
        `);

        res.json({
            success: true,
            localUsers,
            socialUsers
        });
    } catch (error) {
        console.error('회원 목록 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '회원 목록을 불러오지 못했습니다.'
        });
    }
});

module.exports = router;
