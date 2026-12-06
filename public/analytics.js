
// Google Analytics 4 공통 설정
(function () {
    'use strict';

    const GA_ID = 'G-5TP0B6JGB9';

    // GA4 수집 대상 페이지
    const pages = {
        '/': '메인 페이지',
        '/index.html': '메인 페이지',
        '/dashboard': '대시보드',
        '/portfolio': '포트폴리오 관리',
        '/portfolio/preview': '포트폴리오 미리보기',
        '/portfolio/share': '포트폴리오 공유 관리',
        '/map.html': '기업 정보 및 지도'
    };

    const currentPath = window.location.pathname;

    // 허용된 페이지에서만 GA4 실행
    if (!Object.prototype.hasOwnProperty.call(pages, currentPath)) {
        return;
    }

    // 중복 실행 방지
    if (window.__analyticsInitialized) {
        return;
    }

    window.__analyticsInitialized = true;

    // Google Analytics 초기화
    window.dataLayer = window.dataLayer || [];

    window.gtag = function () {
        window.dataLayer.push(arguments);
    };

    window.gtag('js', new Date());

    // 개인정보 보호 및 기본 설정
    window.gtag('config', GA_ID, {
        send_page_view: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: window.location.origin + currentPath,
        page_title: pages[currentPath],
        page_referrer: ''
    });

    // Google 태그 불러오기
    const script = document.createElement('script');

    script.async = true;
    script.src =
        'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;

    document.head.appendChild(script);

    // 허용된 사용자 행동 이벤트
    const allowedEvents = [
        'portfolio_view',
        'portfolio_share',
        'portfolio_share_created',
        'ai_recommend_click',
        'map_view',
        'company_search',
        'company_register'
    ];

    window.trackEvent = function (eventName) {
        if (!allowedEvents.includes(eventName)) {
            return;
        }

        window.gtag('event', eventName);
    };

    // 포트폴리오 미리보기 이용 기록
    if (currentPath === '/portfolio/preview') {
        window.trackEvent('portfolio_view');
    }

    // 지도 이용 기록
    if (currentPath === '/map.html') {
        window.trackEvent('map_view');
    }
})();
