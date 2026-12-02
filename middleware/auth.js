
const { pool } = require('../config/database');

// 관리자 권한 확인
async function requireAdmin(req, res, next) {
    try {
        // 로그인 여부 확인
        if (!req.session.user) {
            return res.status(401).json({
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        let rows;

        // 일반 이메일 로그인 계정
        if (user.accountType === 'local' || user.provider === 'local') {
            [rows] = await pool.query(
                'SELECT role FROM users WHERE id = ?',
                [user.userId]
            );
        }
        // 구글 또는 카카오 로그인 계정
        else {
            [rows] = await pool.query(
                'SELECT role FROM MEMBER WHERE provider = ? AND provider_id = ?',
                [user.provider, user.providerId]
            );
        }

        // DB에서 관리자 권한을 다시 확인
        if (!rows || rows.length === 0 || rows[0].role !== 'admin') {
            return res.status(403).json({
                message: '관리자 권한이 없습니다.'
            });
        }

        next();
    } catch (error) {
        console.error('관리자 권한 확인 오류:', error);

        return res.status(500).json({
            message: '관리자 권한 확인 중 오류가 발생했습니다.'
        });
    }
}

module.exports = {
    requireAdmin
};
