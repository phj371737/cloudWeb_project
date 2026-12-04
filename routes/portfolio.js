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

// 자기소개 저장 및 수정
router.put('/profile', async (req, res) => {
    try {
        // 로그인 여부 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const introduction = req.body.introduction;

        // 자기소개 입력값 확인
        if (typeof introduction !== 'string') {
            return res.status(400).json({
                success: false,
                message: '자기소개 내용을 입력해 주세요.'
            });
        }

        if (introduction.length > 5000) {
            return res.status(400).json({
                success: false,
                message: '자기소개는 5000자 이내로 작성해 주세요.'
            });
        }

        // 로그인한 회원의 포트폴리오 계정 확인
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

        // 자기소개가 없으면 생성하고, 이미 있으면 수정
        await pool.query(
            `INSERT INTO portfolio_profiles
                (account_id, introduction)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE
                introduction = VALUES(introduction)`,
            [accountId, introduction.trim()]
        );

        // 저장된 자기소개 다시 조회
        const [profiles] = await pool.query(
            `SELECT id, introduction, created_at, updated_at
             FROM portfolio_profiles
             WHERE account_id = ?`,
            [accountId]
        );

        res.json({
            success: true,
            profile: profiles[0],
            message: '자기소개가 저장되었습니다.'
        });

    } catch (error) {
        console.error('자기소개 저장 오류:', error);

        res.status(500).json({
            success: false,
            message: '자기소개를 저장하지 못했습니다.'
        });
    }
});

/* =========================
   학력 정보 조회
   GET /api/portfolio/educations
========================= */
router.get('/educations', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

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

        const [educations] = await pool.query(
            `SELECT
                id,
                school_name,
                major,
                degree,
                start_date,
                end_date,
                description,
                created_at
             FROM portfolio_educations
             WHERE account_id = ?
             ORDER BY start_date DESC, created_at DESC`,
            [accountId]
        );

        res.json({
            success: true,
            educations: educations
        });

    } catch (error) {
        console.error('학력 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '학력 정보를 불러오지 못했습니다.'
        });
    }
});


/* =========================
   학력 정보 등록
   POST /api/portfolio/educations
========================= */
router.post('/educations', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

        const {
            school_name,
            major,
            degree,
            start_date,
            end_date,
            description
        } = req.body;

        if (
            typeof school_name !== 'string' ||
            school_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '학교명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `INSERT INTO portfolio_educations
                (
                    account_id,
                    school_name,
                    major,
                    degree,
                    start_date,
                    end_date,
                    description
                )
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                accountId,
                school_name.trim(),
                major || null,
                degree || null,
                start_date || null,
                end_date || null,
                description || null
            ]
        );

        res.status(201).json({
            success: true,
            educationId: result.insertId,
            message: '학력 정보가 등록되었습니다.'
        });

    } catch (error) {
        console.error('학력 등록 오류:', error);

        res.status(500).json({
            success: false,
            message: '학력 정보를 등록하지 못했습니다.'
        });
    }
});


/* =========================
   학력 정보 수정
   PUT /api/portfolio/educations/:id
========================= */
router.put('/educations/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const educationId = req.params.id;

        const {
            school_name,
            major,
            degree,
            start_date,
            end_date,
            description
        } = req.body;

        if (
            typeof school_name !== 'string' ||
            school_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '학교명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `UPDATE portfolio_educations
             SET school_name = ?,
                 major = ?,
                 degree = ?,
                 start_date = ?,
                 end_date = ?,
                 description = ?
             WHERE id = ?
               AND account_id = ?`,
            [
                school_name.trim(),
                major || null,
                degree || null,
                start_date || null,
                end_date || null,
                description || null,
                educationId,
                accountId
            ]
        );

        if (result.affectedRows === 0) {
            const [existing] = await pool.query(
                `SELECT id
                 FROM portfolio_educations
                 WHERE id = ?
                   AND account_id = ?`,
                [educationId, accountId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '수정할 학력 정보를 찾을 수 없습니다.'
                });
            }
        }

        res.json({
            success: true,
            message: '학력 정보가 수정되었습니다.'
        });

    } catch (error) {
        console.error('학력 수정 오류:', error);

        res.status(500).json({
            success: false,
            message: '학력 정보를 수정하지 못했습니다.'
        });
    }
});

/* =========================
   학력 정보 삭제
   DELETE /api/portfolio/educations/:id
========================= */
router.delete('/educations/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const educationId = req.params.id;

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

        const [result] = await pool.query(
            `DELETE FROM portfolio_educations
             WHERE id = ?
               AND account_id = ?`,
            [educationId, accountId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: '삭제할 학력 정보를 찾을 수 없습니다.'
            });
        }

        res.json({
            success: true,
            message: '학력 정보가 삭제되었습니다.'
        });

    } catch (error) {
        console.error('학력 삭제 오류:', error);

        res.status(500).json({
            success: false,
            message: '학력 정보를 삭제하지 못했습니다.'
        });
    }
});


/* =========================
   자격증 정보 조회
   GET /api/portfolio/certificates
========================= */
router.get('/certificates', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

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

        const [certificates] = await pool.query(
            `SELECT
                id,
                certificate_name,
                issuing_organization,
                acquired_date,
                certificate_number,
                description,
                created_at
             FROM portfolio_certificates
             WHERE account_id = ?
             ORDER BY acquired_date DESC, created_at DESC`,
            [accountId]
        );

        res.json({
            success: true,
            certificates: certificates
        });

    } catch (error) {
        console.error('자격증 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '자격증 정보를 불러오지 못했습니다.'
        });
    }
});

/* =========================
   자격증 정보 등록
   POST /api/portfolio/certificates
========================= */
router.post('/certificates', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

        const {
            certificate_name,
            issuing_organization,
            acquired_date,
            certificate_number,
            description
        } = req.body;

        if (
            typeof certificate_name !== 'string' ||
            certificate_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '자격증명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `INSERT INTO portfolio_certificates
                (
                    account_id,
                    certificate_name,
                    issuing_organization,
                    acquired_date,
                    certificate_number,
                    description
                )
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                accountId,
                certificate_name.trim(),
                issuing_organization || null,
                acquired_date || null,
                certificate_number || null,
                description || null
            ]
        );

        res.status(201).json({
            success: true,
            certificateId: result.insertId,
            message: '자격증 정보가 등록되었습니다.'
        });

    } catch (error) {
        console.error('자격증 등록 오류:', error);

        res.status(500).json({
            success: false,
            message: '자격증 정보를 등록하지 못했습니다.'
        });
    }
});


/* =========================
   자격증 정보 수정
   PUT /api/portfolio/certificates/:id
========================= */
router.put('/certificates/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const certificateId = req.params.id;

        const {
            certificate_name,
            issuing_organization,
            acquired_date,
            certificate_number,
            description
        } = req.body;

        if (
            typeof certificate_name !== 'string' ||
            certificate_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '자격증명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `UPDATE portfolio_certificates
             SET certificate_name = ?,
                 issuing_organization = ?,
                 acquired_date = ?,
                 certificate_number = ?,
                 description = ?
             WHERE id = ?
               AND account_id = ?`,
            [
                certificate_name.trim(),
                issuing_organization || null,
                acquired_date || null,
                certificate_number || null,
                description || null,
                certificateId,
                accountId
            ]
        );

        if (result.affectedRows === 0) {
            const [existing] = await pool.query(
                `SELECT id
                 FROM portfolio_certificates
                 WHERE id = ?
                   AND account_id = ?`,
                [certificateId, accountId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '수정할 자격증 정보를 찾을 수 없습니다.'
                });
            }
        }

        res.json({
            success: true,
            message: '자격증 정보가 수정되었습니다.'
        });

    } catch (error) {
        console.error('자격증 수정 오류:', error);

        res.status(500).json({
            success: false,
            message: '자격증 정보를 수정하지 못했습니다.'
        });
    }
});

/* =========================
   자격증 정보 삭제
   DELETE /api/portfolio/certificates/:id
========================= */
router.delete('/certificates/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const certificateId = req.params.id;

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

        const [result] = await pool.query(
            `DELETE FROM portfolio_certificates
             WHERE id = ?
               AND account_id = ?`,
            [certificateId, accountId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: '삭제할 자격증 정보를 찾을 수 없습니다.'
            });
        }

        res.json({
            success: true,
            message: '자격증 정보가 삭제되었습니다.'
        });

    } catch (error) {
        console.error('자격증 삭제 오류:', error);

        res.status(500).json({
            success: false,
            message: '자격증 정보를 삭제하지 못했습니다.'
        });
    }
});


/* =========================
   기술 정보 조회
   GET /api/portfolio/skills
========================= */
router.get('/skills', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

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

        const [skills] = await pool.query(
            `SELECT
                id,
                skill_name,
                proficiency,
                description,
                created_at
             FROM portfolio_skills
             WHERE account_id = ?
             ORDER BY created_at DESC`,
            [accountId]
        );

        res.json({
            success: true,
            skills: skills
        });

    } catch (error) {
        console.error('기술 정보 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '기술 정보를 불러오지 못했습니다.'
        });
    }
});

/* =========================
   기술 정보 등록
   POST /api/portfolio/skills
========================= */
router.post('/skills', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

        const {
            skill_name,
            proficiency,
            description
        } = req.body;

        if (
            typeof skill_name !== 'string' ||
            skill_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '기술명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `INSERT INTO portfolio_skills
                (
                    account_id,
                    skill_name,
                    proficiency,
                    description
                )
             VALUES (?, ?, ?, ?)`,
            [
                accountId,
                skill_name.trim(),
                proficiency || null,
                description || null
            ]
        );

        res.status(201).json({
            success: true,
            skillId: result.insertId,
            message: '기술 정보가 등록되었습니다.'
        });

    } catch (error) {
        console.error('기술 정보 등록 오류:', error);

        res.status(500).json({
            success: false,
            message: '기술 정보를 등록하지 못했습니다.'
        });
    }
});


/* =========================
   기술 정보 수정
   PUT /api/portfolio/skills/:id
========================= */
router.put('/skills/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const skillId = req.params.id;

        const {
            skill_name,
            proficiency,
            description
        } = req.body;

        if (
            typeof skill_name !== 'string' ||
            skill_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '기술명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `UPDATE portfolio_skills
             SET skill_name = ?,
                 proficiency = ?,
                 description = ?
             WHERE id = ?
               AND account_id = ?`,
            [
                skill_name.trim(),
                proficiency || null,
                description || null,
                skillId,
                accountId
            ]
        );

        if (result.affectedRows === 0) {
            const [existing] = await pool.query(
                `SELECT id
                 FROM portfolio_skills
                 WHERE id = ?
                   AND account_id = ?`,
                [skillId, accountId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '수정할 기술 정보를 찾을 수 없습니다.'
                });
            }
        }

        res.json({
            success: true,
            message: '기술 정보가 수정되었습니다.'
        });

    } catch (error) {
        console.error('기술 정보 수정 오류:', error);

        res.status(500).json({
            success: false,
            message: '기술 정보를 수정하지 못했습니다.'
        });
    }
});

/* =========================
   기술 정보 삭제
   DELETE /api/portfolio/skills/:id
========================= */
router.delete('/skills/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const skillId = req.params.id;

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

        const [result] = await pool.query(
            `DELETE FROM portfolio_skills
             WHERE id = ?
               AND account_id = ?`,
            [skillId, accountId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: '삭제할 기술 정보를 찾을 수 없습니다.'
            });
        }

        res.json({
            success: true,
            message: '기술 정보가 삭제되었습니다.'
        });

    } catch (error) {
        console.error('기술 정보 삭제 오류:', error);

        res.status(500).json({
            success: false,
            message: '기술 정보를 삭제하지 못했습니다.'
        });
    }
});

/* =========================
   활동 정보 조회
   GET /api/portfolio/activities
========================= */
router.get('/activities', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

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

        const [activities] = await pool.query(
            `SELECT
                id,
                activity_type,
                activity_name,
                organization,
                start_date,
                end_date,
                description,
                created_at
             FROM portfolio_activities
             WHERE account_id = ?
             ORDER BY start_date DESC, created_at DESC`,
            [accountId]
        );

        res.json({
            success: true,
            activities: activities
        });

    } catch (error) {
        console.error('활동 정보 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '활동 정보를 불러오지 못했습니다.'
        });
    }
});

/* =========================
   활동 정보 등록
   POST /api/portfolio/activities
========================= */
router.post('/activities', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;

        const {
            activity_type,
            activity_name,
            organization,
            start_date,
            end_date,
            description
        } = req.body;

        if (
            typeof activity_name !== 'string' ||
            activity_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '활동명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `INSERT INTO portfolio_activities
                (
                    account_id,
                    activity_type,
                    activity_name,
                    organization,
                    start_date,
                    end_date,
                    description
                )
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                accountId,
                activity_type || null,
                activity_name.trim(),
                organization || null,
                start_date || null,
                end_date || null,
                description || null
            ]
        );

        res.status(201).json({
            success: true,
            activityId: result.insertId,
            message: '활동 정보가 등록되었습니다.'
        });

    } catch (error) {
        console.error('활동 정보 등록 오류:', error);

        res.status(500).json({
            success: false,
            message: '활동 정보를 등록하지 못했습니다.'
        });
    }
});

/* =========================
   활동 정보 수정
   PUT /api/portfolio/activities/:id
========================= */
router.put('/activities/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const activityId = req.params.id;

        const {
            activity_type,
            activity_name,
            organization,
            start_date,
            end_date,
            description
        } = req.body;

        if (
            typeof activity_name !== 'string' ||
            activity_name.trim() === ''
        ) {
            return res.status(400).json({
                success: false,
                message: '활동명을 입력해 주세요.'
            });
        }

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

        const [result] = await pool.query(
            `UPDATE portfolio_activities
             SET activity_type = ?,
                 activity_name = ?,
                 organization = ?,
                 start_date = ?,
                 end_date = ?,
                 description = ?
             WHERE id = ?
               AND account_id = ?`,
            [
                activity_type || null,
                activity_name.trim(),
                organization || null,
                start_date || null,
                end_date || null,
                description || null,
                activityId,
                accountId
            ]
        );

        if (result.affectedRows === 0) {
            const [existing] = await pool.query(
                `SELECT id
                 FROM portfolio_activities
                 WHERE id = ?
                   AND account_id = ?`,
                [activityId, accountId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '수정할 활동 정보를 찾을 수 없습니다.'
                });
            }
        }

        res.json({
            success: true,
            message: '활동 정보가 수정되었습니다.'
        });

    } catch (error) {
        console.error('활동 정보 수정 오류:', error);

        res.status(500).json({
            success: false,
            message: '활동 정보를 수정하지 못했습니다.'
        });
    }
});

/* =========================
   활동 정보 삭제
   DELETE /api/portfolio/activities/:id
========================= */
router.delete('/activities/:id', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const user = req.session.user;
        const activityId = req.params.id;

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

        const [result] = await pool.query(
            `DELETE FROM portfolio_activities
             WHERE id = ?
               AND account_id = ?`,
            [activityId, accountId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: '삭제할 활동 정보를 찾을 수 없습니다.'
            });
        }

        res.json({
            success: true,
            message: '활동 정보가 삭제되었습니다.'
        });

    } catch (error) {
        console.error('활동 정보 삭제 오류:', error);

        res.status(500).json({
            success: false,
            message: '활동 정보를 삭제하지 못했습니다.'
        });
    }
});

/* =========================
   프로젝트 조회 API
========================= */
router.get('/projects', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: '로그인이 필요합니다.'
        });
    }

    try {
        const [accounts] = await pool.query(
            `SELECT id
             FROM portfolio_accounts
             WHERE provider = ? AND provider_user_id = ?`,
            [
                req.session.user.provider,
                req.session.user.providerId
            ]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '포트폴리오 계정을 찾을 수 없습니다.'
            });
        }

        const accountId = accounts[0].id;

        const [projects] = await pool.query(
            `SELECT *
             FROM portfolio_projects
             WHERE account_id = ?
             ORDER BY start_date DESC, created_at DESC`,
            [accountId]
        );

        res.json({
            success: true,
            projects
        });

    } catch (error) {
        console.error('프로젝트 조회 오류:', error);

        res.status(500).json({
            success: false,
            message: '프로젝트 조회 중 오류가 발생했습니다.'
        });
    }
});

/* =========================
   프로젝트 등록 API
========================= */
router.post('/projects', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: '로그인이 필요합니다.'
        });
    }

    const {
        project_name,
        project_type,
        start_date,
        end_date,
        participation_role,
        description,
        achievements,
        external_url
    } = req.body;

    if (!project_name || !project_name.trim()) {
        return res.status(400).json({
            success: false,
            message: '프로젝트명은 필수입니다.'
        });
    }

    try {
        const [accounts] = await pool.query(
            `SELECT id
             FROM portfolio_accounts
             WHERE provider = ? AND provider_user_id = ?`,
            [
                req.session.user.provider,
                req.session.user.providerId
            ]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '포트폴리오 계정을 찾을 수 없습니다.'
            });
        }

        const accountId = accounts[0].id;

        const [result] = await pool.query(
            `INSERT INTO portfolio_projects
            (
                account_id,
                project_name,
                project_type,
                start_date,
                end_date,
                participation_role,
                description,
                achievements,
                external_url
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                accountId,
                project_name.trim(),
                project_type || null,
                start_date || null,
                end_date || null,
                participation_role || null,
                description || null,
                achievements || null,
                external_url || null
            ]
        );

        res.status(201).json({
            success: true,
            message: '프로젝트가 등록되었습니다.',
            projectId: result.insertId
        });

    } catch (error) {
        console.error('프로젝트 등록 오류:', error);

        res.status(500).json({
            success: false,
            message: '프로젝트 등록 중 오류가 발생했습니다.'
        });
    }
});

/* 프로젝트 수정 */
router.put('/projects/:id', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: '로그인이 필요합니다.'
        });
    }

    try {
        const { provider, providerId } = req.session.user;
        const projectId = req.params.id;

        const {
            project_name,
            project_type,
            start_date,
            end_date,
            participation_role,
            description,
            achievements,
            external_url
        } = req.body;

        if (!project_name || !project_name.trim()) {
            return res.status(400).json({
                success: false,
                message: '프로젝트명은 필수입니다.'
            });
        }

        const [accounts] = await pool.query(
            `SELECT id
             FROM portfolio_accounts
             WHERE provider = ? AND provider_user_id = ?`,
            [provider, providerId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '포트폴리오 계정을 찾을 수 없습니다.'
            });
        }

        const accountId = accounts[0].id;

        const [result] = await pool.query(
            `UPDATE portfolio_projects
             SET project_name = ?,
                 project_type = ?,
                 start_date = ?,
                 end_date = ?,
                 participation_role = ?,
                 description = ?,
                 achievements = ?,
                 external_url = ?
             WHERE id = ? AND account_id = ?`,
            [
                project_name.trim(),
                project_type || null,
                start_date || null,
                end_date || null,
                participation_role || null,
                description || null,
                achievements || null,
                external_url || null,
                projectId,
                accountId
            ]
        );

        if (result.affectedRows === 0) {
            const [existing] = await pool.query(
                `SELECT id
                 FROM portfolio_projects
                 WHERE id = ? AND account_id = ?`,
                [projectId, accountId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '수정할 프로젝트를 찾을 수 없습니다.'
                });
            }
        }

        res.json({
            success: true,
            message: '프로젝트가 수정되었습니다.'
        });

    } catch (error) {
        console.error('프로젝트 수정 오류:', error);

        res.status(500).json({
            success: false,
            message: '프로젝트 수정 중 오류가 발생했습니다.'
        });
    }
});

/* 프로젝트 삭제 */
router.delete('/projects/:id', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: '로그인이 필요합니다.'
        });
    }

    try {
        const { provider, providerId } = req.session.user;
        const projectId = req.params.id;

        const [accounts] = await pool.query(
            `SELECT id
             FROM portfolio_accounts
             WHERE provider = ? AND provider_user_id = ?`,
            [provider, providerId]
        );

        if (accounts.length === 0) {
            return res.status(404).json({
                success: false,
                message: '포트폴리오 계정을 찾을 수 없습니다.'
            });
        }

        const accountId = accounts[0].id;

        const [result] = await pool.query(
            `DELETE FROM portfolio_projects
             WHERE id = ? AND account_id = ?`,
            [projectId, accountId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: '삭제할 프로젝트를 찾을 수 없습니다.'
            });
        }

        res.json({
            success: true,
            message: '프로젝트가 삭제되었습니다.'
        });

    } catch (error) {
        console.error('프로젝트 삭제 오류:', error);

        res.status(500).json({
            success: false,
            message: '프로젝트 삭제 중 오류가 발생했습니다.'
        });
    }
});

module.exports = router;