
const express = require('express');
const router = express.Router();

// 주소를 좌표로 변환
router.get('/', async (req, res) => {
    try {
        const address = req.query.address;

        if (!address) {
            return res.status(400).json({
                success: false,
                message: '주소를 입력해 주세요.'
            });
        }

        const url = new URL(
            'https://maps.apigw.ntruss.com/map-geocode/v2/geocode'
        );

        url.searchParams.set('query', address);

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

            return res.status(response.status).json({
                success: false,
                message: '네이버 주소 검색에 실패했습니다.'
            });
        }

        if (!data.addresses || data.addresses.length === 0) {
            return res.status(404).json({
                success: false,
                message: '해당 주소의 검색 결과가 없습니다.'
            });
        }

        const result = data.addresses[0];

        res.json({
            success: true,
            address: result.roadAddress || result.jibunAddress,
            longitude: Number(result.x),
            latitude: Number(result.y)
        });

    } catch (error) {
        console.error('Geocoding 처리 실패:', error.message);

        res.status(500).json({
            success: false,
            message: '주소 변환 중 오류가 발생했습니다.'
        });
    }
});

module.exports = router;
