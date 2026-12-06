
const express = require('express');
const router = express.Router();

const { pool } = require('../config/database');
const { requireAdmin } = require('../middleware/auth');

// Google Analytics 4 연결
const { BetaAnalyticsDataClient } = require('@google-analytics/data');

const analyticsClient = new BetaAnalyticsDataClient({
    keyFilename: process.env.GA4_CREDENTIALS_PATH
});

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

// GA4 방문자 및 페이지 분석 데이터 조회
router.get('/analytics', requireAdmin, async (req, res) => {
    try {
        const propertyId = process.env.GA4_PROPERTY_ID;

        if (!propertyId) {
            throw new Error('GA4_PROPERTY_ID가 설정되지 않았습니다.');
        }

        const [summary] = await analyticsClient.runReport({
            property: `properties/${propertyId}`,
            dateRanges: [{
                startDate: '30daysAgo',
                endDate: 'today'
            }],
            metrics: [
                { name: 'activeUsers' },
                { name: 'screenPageViews' }
            ]
        });

        const [pageReport] = await analyticsClient.runReport({
            property: `properties/${propertyId}`,
            dateRanges: [{
                startDate: '30daysAgo',
                endDate: 'today'
            }],
            dimensions: [{ name: 'pagePath' }],
            metrics: [{ name: 'screenPageViews' }],
            orderBys: [{
                metric: { metricName: 'screenPageViews' },
                desc: true
            }],
            limit: 10
        });

        const metrics = summary.rows?.[0]?.metricValues || [];

        res.json({
            success: true,
            period: '최근 30일',
            activeUsers: Number(metrics[0]?.value || 0),
            pageViews: Number(metrics[1]?.value || 0),
            pages: (pageReport.rows || []).map(row => ({
                path: row.dimensionValues[0].value,
                views: Number(row.metricValues[0].value)
            }))
        });

    } catch (error) {
        console.error('GA4 분석 데이터 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '분석 데이터를 불러오지 못했습니다.'
        });
    }
});

module.exports = router;
