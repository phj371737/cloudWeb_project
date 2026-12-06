
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// 로그인한 사용자의 포트폴리오 계정 ID 조회
async function getPortfolioAccountId(req) {
    const user = req.session.user;

    if (!user) {
        return null;
    }

    const [accounts] = await pool.query(
        `SELECT id
         FROM portfolio_accounts
         WHERE provider = ?
           AND provider_user_id = ?
         LIMIT 1`,
        [user.provider, user.providerId]
    );

    if (accounts.length === 0) {
        return null;
    }

    return accounts[0].id;
}

// 기업 목록 조회
router.get('/', async (req, res) => {
    try {
        // 로그인한 사용자의 포트폴리오 계정 ID 확인
const accountId = await getPortfolioAccountId(req);

if (accountId === null) {
    return res.status(401).json({
        success: false,
        message: '포트폴리오 계정을 찾을 수 없습니다.'
    });
}

// 공통 예시 기업 + 현재 로그인한 사용자의 기업만 조회
const [companies] = await pool.query(
    `SELECT *
     FROM companies
     WHERE account_id IS NULL
        OR account_id = ?
     ORDER BY company_id ASC`,
    [accountId]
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

// 기업 등록
router.post('/', async (req, res) => {
    try {
        // 로그인 여부 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        // 로그인한 사용자의 포트폴리오 계정 ID 확인
const accountId = await getPortfolioAccountId(req);

if (accountId === null) {
    return res.status(401).json({
        success: false,
        message: '포트폴리오 계정을 찾을 수 없습니다.'
    });
}

        const { company_name, address, website } = req.body;

        // 필수 입력값 확인
        if (
            typeof company_name !== 'string' ||
            typeof address !== 'string' ||
            !company_name.trim() ||
            !address.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: '기업명과 주소를 입력해 주세요.'
            });
        }

        const name = company_name.trim();
        const inputAddress = address.trim();

        if (name.length > 100 || inputAddress.length > 255) {
            return res.status(400).json({
                success: false,
                message: '기업명 또는 주소의 길이가 너무 깁니다.'
            });
        }

        // 홈페이지 주소 확인 (선택 입력)
        let companyWebsite = null;

        if (website && typeof website === 'string' && website.trim()) {
            try {
                const parsedUrl = new URL(website.trim());

                if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
                    throw new Error('잘못된 주소 형식');
                }

                companyWebsite = parsedUrl.toString();

                if (companyWebsite.length > 255) {
                    throw new Error('주소가 너무 깁니다.');
                }

            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: '홈페이지 주소를 올바르게 입력해 주세요. (https:// 포함)'
                });
            }
        }

        // 네이버 Geocoding API로 주소 변환
        const url = new URL(
            'https://maps.apigw.ntruss.com/map-geocode/v2/geocode'
        );

        url.searchParams.set('query', inputAddress);

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'x-ncp-apigw-api-key-id': process.env.NAVER_MAP_CLIENT_ID,
                'x-ncp-apigw-api-key': process.env.NAVER_MAP_CLIENT_SECRET,
                'Accept': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('네이버 Geocoding 오류:', data);

            return res.status(502).json({
                success: false,
                message: '주소 검색 서비스에 문제가 발생했습니다.'
            });
        }

        if (!data.addresses || data.addresses.length === 0) {
            return res.status(404).json({
                success: false,
                message: '해당 주소를 찾을 수 없습니다.'
            });
        }

        const result = data.addresses[0];

        const latitude = Number(result.y);
        const longitude = Number(result.x);

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            return res.status(502).json({
                success: false,
                message: '주소의 좌표를 확인하지 못했습니다.'
            });
        }

        const finalAddress =
            result.roadAddress || result.jibunAddress || inputAddress;

        // RDS에 기업 정보 저장
       const [insertResult] = await pool.query(
    `INSERT INTO companies
    (company_name, address, latitude, longitude, website, account_id)
    VALUES (?, ?, ?, ?, ?, ?)`,
    [
        name,
        finalAddress,
        latitude,
        longitude,
        companyWebsite,
        accountId
    ]
);

        res.status(201).json({
            success: true,
            message: '기업이 등록되었습니다.',
            company: {
                company_id: insertResult.insertId,
                company_name: name,
                address: finalAddress,
                latitude: latitude,
                longitude: longitude,
                website: companyWebsite,
                account_id: accountId
            }
        });

    } catch (error) {
        console.error('기업 등록 실패:', error.message);

        res.status(500).json({
            success: false,
            message: '기업 등록 중 오류가 발생했습니다.'
        });
    }
});


// 기업 정보 수정
router.put('/:id', async (req, res) => {
    try {
        // 로그인 여부 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        const accountId = await getPortfolioAccountId(req);

if (accountId === null) {
    return res.status(401).json({
        success: false,
        message: '포트폴리오 계정을 찾을 수 없습니다.'
    });
}

        const companyId = Number(req.params.id);

        if (!Number.isInteger(companyId) || companyId <= 0) {
            return res.status(400).json({
                success: false,
                message: '올바르지 않은 기업 번호입니다.'
            });
        }

        const { company_name, address, website } = req.body;

        // 필수 입력값 확인
        if (
            typeof company_name !== 'string' ||
            typeof address !== 'string' ||
            !company_name.trim() ||
            !address.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: '기업명과 주소를 입력해 주세요.'
            });
        }

        const name = company_name.trim();
        const inputAddress = address.trim();

        if (name.length > 100 || inputAddress.length > 255) {
            return res.status(400).json({
                success: false,
                message: '기업명 또는 주소의 길이가 너무 깁니다.'
            });
        }

        // 홈페이지 주소 확인
        let companyWebsite = null;

        if (website && typeof website === 'string' && website.trim()) {
            try {
                const parsedUrl = new URL(website.trim());

                if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
                    throw new Error('잘못된 주소 형식');
                }

                companyWebsite = parsedUrl.toString();

                if (companyWebsite.length > 255) {
                    throw new Error('주소가 너무 깁니다.');
                }

            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: '홈페이지 주소를 올바르게 입력해 주세요. (https:// 포함)'
                });
            }
        }

        // 수정할 기업이 현재 로그인한 사용자의 기업인지 확인
const [existing] = await pool.query(
    `SELECT company_id
     FROM companies
     WHERE company_id = ?
       AND account_id = ?`,
    [companyId, accountId]
);

        if (existing.length === 0) {
            return res.status(403).json({
                success: false,
                message: '수정 권한이 없습니다.'
            });
        }

        // 네이버 Geocoding API로 새 주소 좌표 변환
        const url = new URL(
            'https://maps.apigw.ntruss.com/map-geocode/v2/geocode'
        );

        url.searchParams.set('query', inputAddress);

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'x-ncp-apigw-api-key-id': process.env.NAVER_MAP_CLIENT_ID,
                'x-ncp-apigw-api-key': process.env.NAVER_MAP_CLIENT_SECRET,
                'Accept': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('네이버 Geocoding 오류:', data);

            return res.status(502).json({
                success: false,
                message: '주소 검색 서비스에 문제가 발생했습니다.'
            });
        }

        if (!data.addresses || data.addresses.length === 0) {
            return res.status(404).json({
                success: false,
                message: '해당 주소를 찾을 수 없습니다.'
            });
        }

        const result = data.addresses[0];

        const latitude = Number(result.y);
        const longitude = Number(result.x);

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            return res.status(502).json({
                success: false,
                message: '주소의 좌표를 확인하지 못했습니다.'
            });
        }

        const finalAddress =
            result.roadAddress || result.jibunAddress || inputAddress;

        // DB의 기업 정보 수정
await pool.query(
    `UPDATE companies
    SET company_name = ?,
        address = ?,
        latitude = ?,
        longitude = ?,
        website = ?
    WHERE company_id = ?
      AND account_id = ?`,
    [
        name,
        finalAddress,
        latitude,
        longitude,
        companyWebsite,
        companyId,
        accountId
    ]
);

        res.json({
            success: true,
            message: '기업 정보가 수정되었습니다.'
        });

    } catch (error) {
        console.error('기업 정보 수정 실패:', error.message);

        res.status(500).json({
            success: false,
            message: '기업 정보 수정 중 오류가 발생했습니다.'
        });
    }
});

// 기업 정보 삭제
router.delete('/:id', async (req, res) => {
    try {
        // 로그인 여부 확인
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: '로그인이 필요합니다.'
            });
        }

        // 로그인한 사용자의 포트폴리오 계정 ID 조회
        const accountId = await getPortfolioAccountId(req);

        if (accountId === null) {
            return res.status(401).json({
                success: false,
                message: '포트폴리오 계정을 찾을 수 없습니다.'
            });
        }

        const companyId = Number(req.params.id);

        if (!Number.isInteger(companyId) || companyId <= 0) {
            return res.status(400).json({
                success: false,
                message: '올바르지 않은 기업 번호입니다.'
            });
        }

        const [deleteResult] = await pool.query(
    'DELETE FROM companies WHERE company_id = ? AND account_id = ?',
    [companyId, accountId]
);

        if (deleteResult.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: '삭제할 수 없습니다.'
            });
        }

        res.json({
            success: true,
            message: '기업 정보가 삭제되었습니다.'
        });

    } catch (error) {
        console.error('기업 정보 삭제 실패:', error.message);

        res.status(500).json({
            success: false,
            message: '기업 정보 삭제 중 오류가 발생했습니다.'
        });
    }
});

module.exports = router;
