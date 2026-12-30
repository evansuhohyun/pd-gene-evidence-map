const fs=require('fs'),L=require('./gaitlib.js')(JSON.parse(fs.readFileSync('gait.json'))),G=JSON.parse(fs.readFileSync('gait.json')),B=JSON.parse(fs.readFileSync('body.json')),P=require('./pose.js')(B);
const o={};for(const g in G){const q=P.prep(L.jointsOf(g),g!=='HC',G[g].ev),m=[];for(let f=0;f<=50;f++)m.push([...P.solve(q,f/50)].map(v=>+v.toFixed(5)));o[g]={m,stride:G[g].m.stride[0],T:G[g].m.stride[0]/G[g].m.speed[0]};console.log(g,q.dy.toFixed(3),q.flat)}
fs.writeFileSync('/home/user/sim/mats.json',JSON.stringify(o));
