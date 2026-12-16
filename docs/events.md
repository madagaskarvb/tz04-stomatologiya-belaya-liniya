| Событие | Файл | Параметры (примеры) |
|---|---|---|
| page_view | GA4 Enhanced Measurement | page_location, page_title |
| scroll | GA4 Enhanced Measurement | percent_scrolled=90 |
| click | GA4 Enhanced Measurement | link_url, outbound=true |
| file_download | GA4 Enhanced Measurement | file_name=price-list.pdf |
| form_start | GA4 Enhanced Measurement | form_id=booking-form |
| form_submit | GA4 Enhanced Measurement | form_id=booking-form |
| generate_lead | js/main.js (после ok:true) | lead_service=hygiene, lead_source=telegram |
| cta_click | js/analytics.js (делегирование) | button_name=hero_booking, page_section=hero |
| service_view | js/analytics.js | service_name=Профессиональная гигиена |
| select_service | js/analytics.js | service_name=Профессиональная гигиена, price_from=3900 |
| doctor_view | js/analytics.js | doctor_id=vetrova, specialty=Терапевт |
| doctor_filter | js/main.js | specialty=Ортодонт |
| price_search | js/main.js (через 1 с) | search_term=имплант, results_count=5 |
| promo_copy | js/main.js | promo_code=CHECK500 |
| contact_click | js/analytics.js | contact_type=tel |
| messenger_click | js/analytics.js | messenger=telegram |
| social_click | js/analytics.js | network=telegram, page_section=footer |
| form_error | js/main.js | field_name=phone, error_type=invalid_phone |
| map_open | js/analytics.js | map_service=yandex_maps |
| license_open | js/analytics.js | page_section=contacts |