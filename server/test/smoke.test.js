import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const port=5800+Math.floor(Math.random()*300);
const base='http://127.0.0.1:'+port;
const temp=mkdtempSync(join(tmpdir(),'civiceye-test-'));
const child=spawn(process.execPath,[resolve('src/index.js')],{cwd:temp,env:{...process.env,PORT:String(port),JWT_SECRET:'ci-test-only-not-for-production-secret-12345',NODE_ENV:'test'},stdio:'pipe'});
async function request(path,options){const response=await fetch(base+path,options);return {status:response.status,body:await response.json()}}
test('registration, reporting, notifications, public dashboards and demo reset',async t=>{
 t.after(()=>{child.kill();rmSync(temp,{recursive:true,force:true})});
 let ready=false;
 for(let n=0;n<60;n++){if(child.exitCode!==null)break;try{const r=await request('/api/health');if(r.body.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}
 assert.ok(ready,'backend failed to start');
 const headers={'Content-Type':'application/json'};
 const registration=await request('/api/auth/register',{method:'POST',headers,body:JSON.stringify({name:'Test Resident',email:'resident@example.test',password:'StrongPass123!'})});
 assert.equal(registration.status,201);
 const auth={Authorization:'Bearer '+registration.body.token};
 const form=new FormData();for(const [k,v] of Object.entries({title:'Test pothole',description:'Deep pothole near the crossing',category:'Pothole',severity:'High',lat:'22.5726',lng:'88.3639',address:'Test road'}))form.append(k,v);
 const report=await request('/api/issues',{method:'POST',headers:auth,body:form});
 assert.equal(report.status,201);
 assert.equal(report.body.department,'Road Maintenance');
 const notifications=await request('/api/notifications',{headers:auth});
 assert.equal(notifications.status,200);assert.equal(notifications.body.length,1);
 const timeline=await request('/api/issues/'+report.body._id+'/timeline');
 assert.equal(timeline.status,200);assert.equal(timeline.body.status,'Reported');
 const decision=await request('/api/decision/'+report.body._id);
 assert.equal(decision.status,200);assert.equal(decision.body.factors.severityPoints,60);
 const demo=await request('/api/demo/load',{method:'POST'});assert.equal(demo.body.count,6);
 const reset=await request('/api/demo/reset',{method:'POST'});assert.equal(reset.body.ok,true);
 const issues=await request('/api/issues');assert.equal(issues.body.length,1);
 const transparency=await request('/api/transparency');assert.equal(transparency.body.total,1);
 const health=await request('/api/city-health');assert.equal(health.body.reportCount,1);
});
