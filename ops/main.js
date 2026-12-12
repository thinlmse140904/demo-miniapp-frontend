import {request,mutate} from './http.js';
const $=s=>document.querySelector(s);
let base='',key='',slot='',current=null,busy=false,loading=false,epoch=0;
$('#base').value=localStorage.getItem('val-ops-api')||'http://localhost:3001';
function feedback(text){$('#notice').textContent=text;}
function paintPending(){const pending=!!sessionStorage.getItem(slot);$('#retry').hidden=!pending;if(pending)$('#action').disabled=true;}
async function refresh(){
 if(!key||loading||busy)return;loading=true;const start=epoch;
 try{
  const tickets=await request(base,'/staff/tickets',key);
  if(start!==epoch)return;
  const list=tickets.filter(t=>t.booth===$('#booth').value);
  current=list.find(t=>t.status==='called');
  $('#queue').innerHTML=list.length?list.map(t=>'<article><b>'+t.number+'</b> · '+(t.status==='called'?'Đang gọi':'Chờ')+'</article>').join(''):'<p>Booth chưa có vé.</p>';
  $('#action').textContent=current?'Hoàn thành '+current.number:'Gọi lượt tiếp theo';$('#action').disabled=!list.length;
  paintPending();feedback(sessionStorage.getItem(slot)?'Cần đối chiếu thao tác trước.':'Đã đồng bộ · '+new Date().toLocaleTimeString('vi-VN'));
 }catch(e){$('#action').disabled=true;feedback(e.message);}
 finally{loading=false;}
}
$('#connect').onsubmit=async e=>{
 e.preventDefault();if(busy)return;busy=true;epoch++;$('#desk').hidden=true;key='';
 try{
 const url=new URL($('#base').value);
 if(url.protocol!=='https:' && !(url.protocol==='http:' && ['localhost','127.0.0.1'].includes(url.hostname)))throw Error('Hãy dùng HTTPS cho backend từ xa.');
 const candidate=$('#key').value,origin=url.origin;
 await request(origin,'/staff/tickets',candidate);
 const booths=await request(origin,'/booths',candidate);
 base=origin;key=candidate;slot='val-staff-pending:'+base;localStorage.setItem('val-ops-api',base);
 $('#booth').innerHTML=booths.map(b=>'<option value="'+b.id+'">'+b.name+'</option>').join('');
 $('#desk').hidden=false;
 }catch(e){feedback(e.message);}
 finally{busy=false;}await refresh();
};
async function act(route){
 if(busy||!route)return;busy=true;epoch++;$('#action').disabled=true;feedback('Đang kiểm tra kết quả…');
 try{await mutate(base,route,key,sessionStorage,slot);}
 catch(e){feedback(e.status?e.message:'Mất kết nối. Kiểm tra lại với cùng mã giao dịch.');paintPending();return;}
 finally{busy=false;}
 await refresh();
}
$('#action').onclick=()=>act(current?'/staff/tickets/'+current.id+'/completions':'/staff/booths/'+$('#booth').value+'/calls');
$('#retry').onclick=()=>act(JSON.parse(sessionStorage.getItem(slot)||'null')?.route);
$('#booth').onchange=()=>{epoch++;current=null;$('#action').disabled=true;refresh();};
setInterval(()=>{if(!document.hidden)refresh()},3000);
