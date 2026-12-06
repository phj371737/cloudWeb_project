const path = require('path');
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const { pool, testConnection } = require('./config/database');
const { requireAdmin } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const adminRoutes = require('./routes/admin');

// JSON 데이터 처리
app.use(express.json());

// 로그인 세션 설정
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false, // localhost 개발용
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60
    }
}));

// public 폴더의 정적 파일 제공
app.use(express.static(path.join(__dirname, 'public')));

// 데이터베이스 연결 확인
app.get('/api/db-check', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT 1 AS result');

        res.json({
            success: true,
            message: 'MySQL 연결 성공!',
            result: rows[0].result
        });
    } catch (error) {
        console.error('DB 확인 실패:', error.message);

        res.status(500).json({
            success: false,
            message: 'MySQL 연결 실패'
        });
    }
});

// 로그인 라우터 연결
const authRouter = require('./routes/auth');
const portfolioRouter = require('./routes/portfolio');
app.use('/auth', authRouter);
app.use('/api/portfolio', portfolioRouter);
app.use('/api/admin', adminRoutes);

const companiesRouter = require('./routes/companies');
app.use('/api/companies', companiesRouter);

const geocodingRouter = require('./routes/geocoding');
app.use('/api/geocode', geocodingRouter);

const aiRouter = require('./routes/ai');
const competencyRouter = require('./routes/competency');
app.use('/api/ai', aiRouter);
app.use('/api/competency', competencyRouter);

// 기존 대시보드
app.get('/dashboard', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

app.get('/my-info', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    res.sendFile(path.join(__dirname, 'views', 'my-info.html'));
});

 // AI 경험 추천 페이지
app.get('/ai-recommend', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    res.sendFile(path.join(__dirname, 'views', 'ai-recommend.html'));
});

app.get('/competency', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    res.sendFile(path.join(__dirname, 'views', 'competency.html'));
});

// 새 포트폴리오 화면
app.get('/portfolio', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    res.sendFile(path.join(__dirname, 'views', 'portfolio.html'));
});

// 포트폴리오 미리보기 화면
app.get('/portfolio/preview', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    res.sendFile(path.join(__dirname, 'views', 'portfolio-preview.html'));
});


// 포트폴리오 공유 관리 화면
app.get('/portfolio/share', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }

    res.sendFile(
        path.join(__dirname, 'views', 'portfolio-share.html')
    );
});

// 다른 사람이 공유 링크로 접속하는 공개 화면
app.get('/portfolio/shared/:token', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'views', 'portfolio-shared.html')
    );
});


// 관리자 페이지
app.get('/admin', requireAdmin, (req, res) => {
    res.sendFile(__dirname + '/views/admin.html');
});

// 서버 실행
app.listen(PORT, async () => {
    console.log(`Express 서버 실행: http://localhost:${PORT}`);
    await testConnection();
});