# n8n → api.aros.uz isrofini olib tashlash (2026-12-16)

Manba: backend hisoboti `~/Downloads/n8n-interval-hisobot-v4-e52a.html` + n8n execution tahlili (12-16, 04–11 UZB).
Holat: 2026-12-16 13:52 — 9 ta workflow QORALAMA sifatida yozildi (MCP update_workflow), psql diff: nodes/edges/params/credentials 100% mos. PUBLISH Asilbekda.
Farq: Cache Builder 2-band (7 omborni loopdan chiqarish) QILINMADI — 6 tasi franshiza (FRANCHISE_MAP), ularni chiqarish dashboard'dagi franshiza qatorlarini to'xtatadi; to'g'ri yechim backend n8n userga 25,65,67,79,81,83 ga ruxsat berishi. 31 Xitoy plan Sheet'da (plan=1) — Sheet'dan olib tashlash yetarli.
RTR: 3 ta sticky note tushib qoldi (kosmetik), Wait node webhookId yangilandi (2 s vaqtli kutish, webhook ishlatmaydi). Har bir band = bitta workflow'da kichik o'zgarish, backend o'zgarmaydi.

| # | Workflow (id) | O'zgarish | Tejam |
|---|---|---|---|
| 1 | Cache Builder (`xgfB2F52mXZ5tJJk`) | 6 ta node URL: `v2/transfers?` → `v2/transfers/?` (Get Transfers Created/On Way/Canceled, Get Brak Created/On Way/Canceled) | −192 so'rov/run (301 yo'qoladi) |
| 2 | Cache Builder | Prepare Filials: `SKIP_WIDS = ['31','25','65','67','79','81','83']` (31 Xitoy API'da yo'q; qolgan 6 — plan 0, «kirish huquqi yo'q») → loopdan chiqarish, cache_filial'ga eski qiymat qoladi | −7×15 so'rov/run, 400 lar yo'qoladi |
| 3 | Debtors Cache (`0mY2RmaOYGtX1Jho`) | Get All Warehouses: `WHERE updated_at > now()-interval '30 days' AND warehouse_id::text NOT IN ('17','25','65','67','79','81','83','85')` (17 Sergeli yarmarka, 85 Fargona Oltiariq — iyun/iyuldan beri yangilanmagan) | −24 so'rov/soat (403 lar yo'qoladi) |
| 4 | Provodka Balans Sync (`5TB7ekGcBlU5qVZ0`) | Get Currency Rates URL → `https://api.aros.uz/api/admin/v2/currency-rates/?page=1&page_size=1000` (Build Payload `results[].base_currency.name/rate` ni o'qiydi — v2 bilan mos, Provodka Currency Rates shu formatda ishlaydi) | o'lik sync tiklanadi, −24 404/kun |
| 5 | Transfer Reconcile (`q0FgNvvhCMDLT13M`) | Build IDs → Get Detail orasiga IF `{{$json._skip}}` is not true (false → Done) | −48 404/kun |
| 6 | RESYNC Oldingi Yarim (`DZXMU8gEsEdwR4xg`) | cron `0 2-18 * * *` → `25 4 * * *` (o'tgan yarim ma'lumoti kuniga 1 marta yetadi) | −66×16 = −1056 so'rov/kun |
| 7 | Calendar Cache Builder (`g80u0xDXN17uvt4f`) | Daily 6AM cron `0 6` → `15 4`; Prepare Jobs `WINDOW_DAYS = 20` → `7`; Hourly `0 7-23` → `15 7-23` | 06:00 cho'qqisi 680 → 240, tunga ko'chadi |
| 8 | Yuk Bojxona Sync (`yFKvjPrdBWCciaTK`) | trigger 30 daqiqa → `20 * * * *` (soatlik); keyinchalik faqat `modified_datetime` o'zgarganlarni detail qilish | −~2200 so'rov/kun |
| 9 | Cron yoyish | Cache Builder `5 0,7-23/2`; Bugalter Sync `45 * * * *`; Debtors Cache `35 2-18 * * *`; Transfer Reconcile `10,40 * * * *`; Received Transfer Refresh 30 daq → cron `12,42 * * * *` | :00 to'plami tarqaladi |

Natija (taxmin): oddiy soat 540 → ~250 so'rov; 06:00 1200 → ~400; Cache Builder run 674 → ~280.
Keyingi bosqich (alohida): Cache Builder baza+delta → 30 daqiqa. Debtors Cache soatlik qoladi.

Tekshiruv (qo'llagandan 1 kun keyin, n8n DB, read-only):
```sql
select w.name, to_char(e."startedAt" at time zone 'Asia/Tashkent','HH24:MI') m, count(*) from execution_entity e join workflow_entity w on w.id=e."workflowId"
where e."startedAt">now()-interval '1 day' and e.mode='trigger' group by 1,2 order by 2;
```
Backend tomonidan: :01 dagi pod sakrashlari yo'qolishi, 301/403/404 soni ~0.
