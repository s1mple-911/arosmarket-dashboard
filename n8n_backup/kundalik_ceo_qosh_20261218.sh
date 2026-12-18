#!/bin/bash
# Kundalik: 5384589051 (Bobur Maxsetov) ni 10 ta n8n workflow'dagi qattiq CEO ro'yxatlariga qo'shish.
# Ham qoralama (workflow_entity.nodes), ham ishlayotgan versiya (workflow_history, versionId=activeVersionId) yangilanadi,
# keyin n8n restart (webhooklar qayta ro'yxatdan o'tadi). Idempotent: id allaqachon bo'lsa tegmaydi.
set -e
NEW=5384589051
IDS="'W8OJ5FLegaFl5lVh','5IcRTvNTYlSj5lKX','3AqD76zvhI76nByf','N3FUObspigFbIEiC','qEsBNa7FRUkraYjZ','fPU2YPzjUAUcPIHx','ccWAMWlGiLu66kA8','lmWl5s4HNNOS5PnS','zk4jUf5h4o9WF4LV','wrpi3lmBlacBnuFu'"
TS=$(date +%Y%m%d_%H%M)
PSQL="docker exec -i n8n-postgres psql -U n8n -d n8n -q -v ON_ERROR_STOP=1"
echo "== zaxira"
$PSQL -c "create table if not exists workflow_entity_bak_${TS} as select * from workflow_entity where id in ($IDS);"
$PSQL -c "create table if not exists workflow_history_bak_${TS} as select h.* from workflow_history h join workflow_entity w on w.\"activeVersionId\"=h.\"versionId\" where w.id in ($IDS);"
echo "== yangilash"
$PSQL <<SQL
begin;
update workflow_entity set nodes = replace(nodes::text, '''331245247''', '''331245247'',''${NEW}''')::json
 where id in ($IDS) and nodes::text not like '%${NEW}%';
update workflow_history h set nodes = replace(h.nodes::text, '''331245247''', '''331245247'',''${NEW}''')::json
 from workflow_entity w where w."activeVersionId"=h."versionId" and w.id in ($IDS) and h.nodes::text not like '%${NEW}%';
commit;
SQL
echo "== tekshiruv (draft_cnt / active_cnt = yangi id soni)"
$PSQL -A -F" | " -c "select w.name, (length(w.nodes::text)-length(replace(w.nodes::text,'${NEW}','')))/10 as draft_cnt, (length(h.nodes::text)-length(replace(h.nodes::text,'${NEW}','')))/10 as active_cnt from workflow_entity w join workflow_history h on h.\"versionId\"=w.\"activeVersionId\" where w.id in ($IDS) order by w.name;"
echo "== n8n restart"
cd /var/www/n8n && docker compose restart n8n
sleep 20
docker ps --filter name=n8n --format '{{.Names}} {{.Status}}'
echo "TAYYOR"
