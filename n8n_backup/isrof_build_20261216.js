const fs=require('fs');const {byId,toSdk}=require('./convert.js');
const setCron=(w,nodeName,expr)=>{const n=w.nodes.find(x=>x.name===nodeName);if(!n)throw new Error('no node '+nodeName);n.parameters.rule={interval:[{field:'cronExpression',expression:expr}]};};
const P={};
// 1 Cache Builder
P.xgfB2F52mXZ5tJJk=w=>{setCron(w,'Every 1 Hour','5 0,7-23/2 * * *');let c=0;for(const n of w.nodes){if(/httpRequest/.test(n.type)&&/v2\/transfers\?/.test(n.parameters.url)){n.parameters.url=n.parameters.url.replace('v2/transfers?','v2/transfers/?');c++;}}if(c!==6)throw new Error('transfers urls '+c);};
// 3 Debtors Cache
P['0mY2RmaOYGtX1Jho']=w=>{setCron(w,'Every Hour Sync','35 2-18 * * *');const n=w.nodes.find(x=>x.name==='Get All Warehouses');
 n.parameters.query="-- 2026-12-16: 30 kundan beri yangilanmagan (17 Sergeli yarmarka, 85 Fargona Oltiariq) va API ruxsat bermaydigan franshizalar (25,65,67,79,81,83 -> 403) chiqarildi\nSELECT DISTINCT warehouse_id, COALESCE((data->>'api_warehouse_id'), warehouse_id::text) AS api_warehouse_id\nFROM cache_filial\nWHERE updated_at > NOW() - INTERVAL '30 days'\n  AND warehouse_id::text NOT IN ('17','85','25','65','67','79','81','83')\nORDER BY warehouse_id";};
// 4 Balans Sync
P['5TB7ekGcBlU5qVZ0']=w=>{const n=w.nodes.find(x=>x.name==='Get Currency Rates');if(!/\/currency-rates\/\?base_currency__id=/.test(n.parameters.url))throw new Error('url');n.parameters.url='https://api.aros.uz/api/admin/v2/currency-rates/?page=1&page_size=1000';};
// 5 Transfer Reconcile
P.q0FgNvvhCMDLT13M=w=>{setCron(w,'Every 30 min','10,40 * * * *');const n=w.nodes.find(x=>x.name==='Build IDs');const old="if (toFetch.length === 0) return [{ json: { id: 0, _skip: true } }];";if(!n.parameters.jsCode.includes(old))throw new Error('build ids');n.parameters.jsCode=n.parameters.jsCode.replace(old,"// 2026-12-16: yangi transfer bo'lmasa id=0 so'rovi (404) yuborilmaydi\nif (toFetch.length === 0) return [];");};
// 6 RESYNC
P.DZXMU8gEsEdwR4xg=w=>setCron(w,'Every Hour','25 4 * * *');
// 7 Calendar
P.g80u0xDXN17uvt4f=w=>{setCron(w,'Daily 6AM','15 4 * * *');setCron(w,'Hourly','15 7-23 * * *');const n=w.nodes.find(x=>x.name==='Prepare Jobs');const old='const WINDOW_DAYS = 20;';if(!n.parameters.jsCode.includes(old))throw new Error('window');n.parameters.jsCode=n.parameters.jsCode.replace(old,'const WINDOW_DAYS = 7; // 2026-12-16: 20 -> 7 (API yuki)');};
// 8 Yuk Bojxona
P.yFKvjPrdBWCciaTK=w=>setCron(w,'Har 30 daqiqa','20 * * * *');
// 9 Bugalter Sync + Received Transfer Refresh
P.t6nBWXXlC7NQiGfu=w=>{const n=w.nodes.find(x=>/scheduleTrigger/.test(x.type));setCron(w,n.name,'45 * * * *');};
P.Vdxi3IfgqiokFmGr=w=>setCron(w,'Har 30 daqiqa','12,42 * * * *');
fs.mkdirSync('isrof/out',{recursive:true});
for(const id of Object.keys(P)){const w=byId(id);const before=JSON.stringify(w);P[id](w);fs.writeFileSync(`isrof/out/${id}.expected.json`,JSON.stringify({nodes:w.nodes,connections:w.connections},null,0));const {code,dropped,nodes}=toSdk(w);fs.writeFileSync(`isrof/out/${id}.sdk.js`,code);
 const diff=[];const b=JSON.parse(before);w.nodes.forEach((n,i)=>{if(JSON.stringify(n)!==JSON.stringify(b.nodes[i]))diff.push(n.name)});
 console.log(id.padEnd(18),w.name.padEnd(42),'nodes',nodes.length,'dropped sticky',dropped,'bytes',code.length,'changed:',diff.join(', '));}
