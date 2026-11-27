const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// 기업 목록 조회
router.get('/', async (req, res) => {
    try {
        const [companies] = await pool.query(
            'SELECT * FROM companies ORDER BY company_id ASC'
        );

        res.json({
            success: true,
            companies: companies
        });

    } catch (error) {
        console.error('기업 정보 조회 실패:', error.message);

        res.status(500).json({
            success: false,
            message: '기업 정보를 불러오지 못했습니다.'
        });
    }
});

module.exports = router;