const messages={STAFF_KEY_REQUIRED:'Khóa nhân viên chưa đúng.',EMPTY_QUEUE:'Booth chưa có khách chờ.',ACTIVE_TICKET:'Bạn đã có vé tại booth này.',FINISH_CURRENT:'Hãy hoàn thành lượt đang gọi trước.',NOT_CALLED:'Vé này đã thay đổi. Hãy cập nhật danh sách.',BUSY:'Máy chủ đang bận.'};
export async function request(base,route,token,key){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  try{
    const headers={Authorization:'Bearer '+token};
    if(key)headers['Idempotency-Key']=key;
    const response=await fetch(base+'/api/v1'+route,{method:key?'POST':'GET',headers,signal:controller.signal,cache:'no-store'});
    const data=await response.json();
    if(!response.ok)throw Object.assign(Error(messages[data.code]||'Yêu cầu bị từ chối ('+response.status+').'),{status:response.status});
    return data;
  }finally{clearTimeout(timer);}
}
export function randomToken(bytes){return Array.from(crypto.getRandomValues(new Uint8Array(bytes)),v=>v.toString(16).padStart(2,'0')).join('');}
export async function mutate(base,route,token,store,slot){
  let pending=JSON.parse(store.getItem(slot)||'null');
  if(!pending){pending={route,key:randomToken(16)};store.setItem(slot,JSON.stringify(pending));}
  if(pending.route!==route)throw Error('Hãy kiểm tra giao dịch trước đang chờ.');
  try{
    const result=await request(base,route,token,pending.key);
    store.removeItem(slot);return result;
  }catch(error){
    if(error.status>=400 && error.status<500 && ![408,429].includes(error.status))store.removeItem(slot);
    throw error;
  }
}
