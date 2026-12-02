// Worker Cloudflare - Mídia Indoor | KV binding: CFG | Secret: MP_TOKEN
const H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Content-Type,X-Pass","Access-Control-Allow-Methods":"GET,POST,OPTIONS"};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...H,"Content-Type":"application/json"}});
const MP="https://api.mercadopago.com/v1/payments";
const today=()=>new Date(Date.now()-3*36e5).toISOString().slice(0,10);
export default{async fetch(req,env){
 const u=new URL(req.url),p=u.pathname,auth={Authorization:"Bearer "+env.MP_TOKEN};
 if(req.method==="OPTIONS")return new Response(null,{headers:H});
 const cfg=JSON.parse(await env.CFG.get("cfg")||"null");
 if(p==="/ping")return new Response("Midia Indoor OK | Mercado Pago: "+(env.MP_TOKEN?"token configurado":"SEM TOKEN")+" | config: "+(cfg?"salva":"vazia"),{headers:H});
 if(p==="/config"){
  if(req.method==="POST"){
   if(cfg&&req.headers.get("X-Pass")!==cfg.adm.senha)return J({erro:"senha"},401);
   const b=await req.json();if(!b.adm)return J({erro:"invalido"},400);
   await env.CFG.put("cfg",JSON.stringify(b));return J({ok:1})}
  if(!cfg)return J({});
  if(req.headers.get("X-Pass")===cfg.adm.senha)return J(cfg);
  const c=structuredClone(cfg);delete c.adm.senha;c.pay=[];
  c.ads.forEach(a=>{delete a.doc;delete a.resp;delete a.zap;delete a.pixCode});c.pdvs.forEach(x=>{delete x.doc;delete x.zap});
  return J(c)}
 if(p==="/pix"&&req.method==="POST"){
  const b=await req.json();
  const r=await fetch(MP,{method:"POST",headers:{...auth,"Content-Type":"application/json","X-Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({transaction_amount:Number(b.valor),description:b.desc||"Anuncio",payment_method_id:"pix",external_reference:String(b.ref),notification_url:u.origin+"/webhook",payer:{email:"cliente@midiaindoor.com.br"}})});
  const j=await r.json(),t=j.point_of_interaction&&j.point_of_interaction.transaction_data;
  return t?J({id:j.id,qr_code:t.qr_code}):J({erro:j},400)}
 if(p==="/status"){
  const j=await(await fetch(MP+"/"+u.searchParams.get("id"),{headers:auth})).json();return J({status:j.status})}
 if(p==="/webhook"){
  try{let b={};try{b=await req.json()}catch(e){}
   const id=(b.data&&b.data.id)||u.searchParams.get("data.id");
   if(id&&cfg){const j=await(await fetch(MP+"/"+id,{headers:auth})).json();
    if(j.status==="approved"){const a=cfg.ads.find(x=>x.id===j.external_reference);
     if(a&&!cfg.pay.some(x=>x.mp===j.id)){a.on=true;a.inicio=today();cfg.pay.push({ad:a.id,valor:j.transaction_amount,data:today(),mp:j.id});await env.CFG.put("cfg",JSON.stringify(cfg))}}}}catch(e){}
  return J({ok:1})}
 return J({erro:"rota"},404)}};
