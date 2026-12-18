const fs=require('fs');
const wfs=fs.readFileSync('load/active_wfs.jsonl','utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l.replace(/\\\\/g,'\\')));
const byId=id=>JSON.parse(JSON.stringify(wfs.find(w=>w.id===id)));
const TRIG=/Trigger$|n8n-nodes-base\.webhook$|n8n-nodes-base\.cron$/;
const vname=n=>'n_'+n.replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'n_x';
function toSdk(w){
  const nodes=w.nodes.filter(n=>n.type!=='n8n-nodes-base.stickyNote');
  const dropped=w.nodes.length-nodes.length;
  const names=new Map(); const used=new Set();
  nodes.forEach(n=>{let v=vname(n.name);while(used.has(v))v+='_';used.add(v);names.set(n.name,v);});
  const lines=["import { workflow, node, trigger, ifElse, splitInBatches, nextBatch, expr } from '@n8n/workflow-sdk';",""];
  for(const n of nodes){
    const cfg={name:n.name,position:n.position,parameters:n.parameters||{}};
    if(n.credentials)cfg.credentials=n.credentials;
    for(const k of ['executeOnce','alwaysOutputData','onError','retryOnFail','maxTries','waitBetweenTries','webhookId','disabled','notes','notesInFlow','continueOnFail'])if(n[k]!==undefined)cfg[k]=n[k];
    const v=names.get(n.name);
    if(TRIG.test(n.type)) lines.push(`const ${v} = trigger({ type: ${JSON.stringify(n.type)}, version: ${n.typeVersion}, config: ${JSON.stringify(cfg)}, output: [{}] });`);
    else if(n.type==='n8n-nodes-base.if') lines.push(`const ${v} = ifElse({ version: ${n.typeVersion}, config: ${JSON.stringify(cfg)}, output: [{}] });`);
    else if(n.type==='n8n-nodes-base.splitInBatches') lines.push(`const ${v} = splitInBatches({ version: ${n.typeVersion}, config: ${JSON.stringify(cfg)}, output: [{}] });`);
    else lines.push(`const ${v} = node({ type: ${JSON.stringify(n.type)}, version: ${n.typeVersion}, config: ${JSON.stringify(cfg)}, output: [{}] });`);
  }
  const typeOf=name=>(nodes.find(n=>n.name===name)||{}).type;
  const conn=w.connections||{};
  // reachability from each loop's output 1 (to detect back edges)
  const succ=(name)=>{const out=[];for(const o of (conn[name]&&conn[name].main)||[])for(const t of o||[])out.push(t.node);return out;};
  const loopInside={};
  for(const n of nodes) if(n.type==='n8n-nodes-base.splitInBatches'){const seen=new Set();const st=((conn[n.name]&&conn[n.name].main&&conn[n.name].main[1])||[]).map(t=>t.node);while(st.length){const x=st.pop();if(seen.has(x)||x===n.name)continue;seen.add(x);st.push(...succ(x));}loopInside[n.name]=seen;}
  const edges=[]; const connected=new Set(); const loopEdges={};
  const order=[...nodes.filter(n=>TRIG.test(n.type)).map(n=>n.name),...nodes.filter(n=>!TRIG.test(n.type)).map(n=>n.name)];
  for(const src of order){
    const outs=(conn[src]&&conn[src].main)||[]; if(!names.has(src))continue;
    outs.forEach((targets,oi)=>{for(const t of targets||[]){ if(!names.has(t.node))continue; connected.add(src);connected.add(t.node);
      const sv=names.get(src), tv=names.get(t.node), st=typeOf(src), tt=typeOf(t.node);
      let target=tv; if(tt==='n8n-nodes-base.splitInBatches' && loopInside[t.node] && loopInside[t.node].has(src)) target=`nextBatch(${tv})`;
      if(st==='n8n-nodes-base.if') edges.push(`  .add(${sv}.${oi===0?'onTrue':'onFalse'}(${target}))`);
      else if(st==='n8n-nodes-base.splitInBatches') { loopEdges[sv]=loopEdges[sv]||{}; (loopEdges[sv][oi===0?'onDone':'onEachBatch']=loopEdges[sv][oi===0?'onDone':'onEachBatch']||[]).push(target); }
      else if(oi>0) edges.push(`  .add(${sv}.output(${oi})).to(${target})`);
      else edges.push(`  .add(${sv}).to(${target})`);
    }});
  }
  for(const sv of Object.keys(loopEdges)){const d=loopEdges[sv].onDone||[], e=loopEdges[sv].onEachBatch||[];
    if(d.length<=1&&e.length<=1) edges.push(`  .add(${sv}${d.length?`.onDone(${d[0]})`:''}${e.length?`.onEachBatch(${e[0]})`:''})`);
    else { d.forEach(t=>edges.push(`  .add(${sv}.onDone(${t}))`)); e.forEach(t=>edges.push(`  .add(${sv}.onEachBatch(${t}))`)); } }
  for(const n of nodes) if(!connected.has(n.name)) edges.push(`  .add(${names.get(n.name)})`);
  lines.push('',`export default workflow(${JSON.stringify(w.id)}, ${JSON.stringify(w.name)})`,...edges,';');
  return {code:lines.join('\n'),dropped,nodes};
}
module.exports={byId,toSdk};
