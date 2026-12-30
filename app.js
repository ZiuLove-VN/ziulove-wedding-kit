'use strict';
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('vi-VN');
const money = n => fmt(n)+ '\u00a0₫';
const fields = ['yes','waiting','rate','size','extra','price'];
const limits = [[0,100000],[0,100000],[0,100],[1,100],[0,1000],[0,1000000000]];
const names = ['Số khách đã xác nhận','Số khách chưa phản hồi','Tỷ lệ','Số khách mỗi bàn','Số bàn dự phòng','Giá mỗi bàn'];
const storageKey = 'ziulove.kit.v2';
let saved = {};
function offline(){ $('storage').textContent='Không lưu được trên máy này. Hãy in hoặc lưu PDF trước khi đóng trang.' }
try{saved=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{offline()}
if(Array.isArray(saved.values)&&saved.values.length===6){
  fields.forEach((id,i)=>$(id).value=saved.values[i]);
  $('hint').textContent='Đã mở lại số liệu trên máy này.';
}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{offline()}
}
function drawTable(size,used){
  // The last main table, assuming earlier tables are full.
  const seats=Math.min(size,24);
  let art='<circle r="40" fill="#ffffff0d" stroke="#ffdfcb" stroke-width="1.5"/><circle r="35" fill="none" stroke="#ffdfcb66"/>';
  if(size<=24) for(let i=0;i<seats;i++){
    const w=Math.min(22,230/seats);
    art+='<rect x="'+(-w/2)+'" y="-56" width="'+w+'" height="11" rx="4" transform="rotate('+360*i/seats+')" fill="'+(i<used?'#ffe2c7':'none')+'" stroke="#ffe2c7"/>';
  }
  $('diagram').innerHTML=art+'<text text-anchor="middle" fill="#fff" font-size="17" font-weight="700" y="2">'+used+'/'+size+'</text><text text-anchor="middle" fill="#ffe0d6" font-size="10" y="16">Bàn cuối</text>';
}
function calculate(){
  const values=fields.map(id=>$(id).value.trim());
  const nums=values.map((v,i)=>/^\d+$/.test(v)?Number(v):i===5&&/^\d{1,3}([.]\d{3})+$/.test(v)?Number(v.replaceAll('.','')):NaN);
  let error='';
  nums.forEach((n,i)=>{
    const [min,max]=limits[i], bad=!Number.isInteger(n)||n<min||n>max;
    $(fields[i]).setAttribute('aria-invalid',String(bad));
    if(bad&&!error)error=names[i]+' cần là số nguyên từ '+fmt(min)+' đến '+fmt(max)+'.';
  });
  const [yes,waiting,rate,size,extra,price]=nums;
  $('percent').textContent=rate+'%';
  $('error').textContent=error;
  $('rateHint').textContent=Number.isInteger(waiting)&&waiting<=100000?fmt(Math.ceil(waiting*rate/100))+' khách dự kiến đến':'';
  $('result').hidden=!!error;
  document.querySelector('.right .action').hidden=!!error;
  $('summary').href=error?'#inputs':'#result';
  if(error){$('summary').textContent='Kiểm tra số liệu bên dưới';return false}
  const expected=yes+Math.ceil(waiting*rate/100), count=Math.ceil(expected/size);
  const total=count+extra, max=yes+waiting, gap=Math.ceil(max/size)-total;
  $('count').textContent=fmt(count);
  $('estimate').textContent=fmt(expected)+' khách · '+(count*size-expected)+' chỗ trống';
  $('reserve').textContent=fmt(extra)+' bàn';
  $('capacity').textContent=fmt(total)+' bàn · '+fmt(total*size)+' chỗ';
  $('base').textContent=money(count*price);
  $('more').textContent=money(extra*price);
  $('sum').textContent=money(total*price);
  $('scenario').textContent=max===0?'Nhập số khách để bắt đầu tính bàn.':'Nếu cả '+fmt(max)+' khách đều đến, '+(gap>0?'cần thêm '+fmt(gap)+' bàn ngoài số bàn đã dự phòng.':'bạn đã có đủ chỗ'+(total*size>max?', còn dư '+fmt(total*size-max)+' chỗ.':'.'));
  $('summary').textContent=fmt(count)+' bàn chính · '+money(count*price)+' ↓';
  drawTable(size,count?expected-(count-1)*size:0);
  return true;
}
function edit(){
  $('hint').textContent='Tính theo số người, kể cả người đi cùng. Loại khách đã báo vắng.';
  if(calculate()){saved.values=fields.map(id=>$(id).value);save()}
}
$('price').onfocus=e=>{e.target.value=e.target.value.replaceAll('.','');e.target.select()};
$('price').onblur=()=>{
  const p=$('price');
  if(/^\d{1,10}$/.test(p.value))p.value=fmt(Number(p.value));
  edit();
};
$('inputs').oninput=e=>{
  const p=$('price');
  if(e.target===p&&e.data!=='.'&&e.inputType!=='insertFromPaste'&&/^\d[\d.]*$/.test(p.value)){
    const digits=p.value.replaceAll('.','');
    if(digits.length<=10){
      let tail=p.value.slice(p.selectionStart).replaceAll('.','').length;
      p.value=fmt(Number(digits));
      let pos=p.value.length;
      while(tail&&pos>0)if(p.value[--pos]!=='.')tail--;
      p.setSelectionRange(pos,pos);
    }
  }
  edit();
};
$('inputs').onsubmit=e=>e.preventDefault();
$('inputs').onreset=e=>{
  e.preventDefault();
  if(!confirm('Xóa số liệu buổi tiệc và nhập lại từ đầu?'))return;
  fields.forEach((id,i)=>$(id).value=[0,0,60,10,0,0][i]);
  edit();$('yes').focus();$('yes').select();
};
document.querySelectorAll('[data-d]').forEach(btn=>btn.onclick=()=>{
  $('extra').value=Math.min(1000,Math.max(0,(Number($('extra').value)||0)+Number(btn.dataset.d)));edit()
});
const groups=[
  [
    "Khi gửi thiệp",
    [
      "Tách danh sách theo buổi tiệc và thống nhất người phụ trách từng bên.",
      "Đánh dấu khách trùng giữa hai gia đình.",
      "Kiểm tra địa chỉ, giờ đón khách và giờ khai tiệc trên điện thoại.",
      "Hẹn ngày phản hồi trước hạn nhà hàng yêu cầu chốt bàn."
    ]
  ],
  [
    "Trước hạn chốt",
    [
      "Hỏi lại khách chưa phản hồi, xác nhận số người đi cùng và trẻ em cần ghế.",
      "Tổng hợp suất chay, dị ứng thực phẩm và nhu cầu hỗ trợ di chuyển.",
      "Thử hai phương án trong công cụ tính bàn, một theo dự kiến và một khi tất cả đều đến.",
      "Kiểm tra số ghế trống nếu xếp riêng họ hàng, đồng nghiệp và bạn bè.",
      "Hỏi phí giữ bàn, điều kiện mở bàn dự phòng, đồ uống, thuế và phụ thu."
    ]
  ],
  [
    "Ngày đãi tiệc",
    [
      "Giao sơ đồ bàn cho người đón khách.",
      "Thống nhất một người có quyền yêu cầu mở bàn dự phòng.",
      "Đối chiếu số bàn thực mở và các khoản phát sinh trước khi thanh toán."
    ]
  ]
];
const checks=[];
for(const [title,items] of groups){
  const h=document.createElement('h3');h.textContent=title;$('groups').append(h);
  for(const item of items){
    const box=document.createElement('input'),label=document.createElement('label');
    box.type='checkbox';box.checked=!!saved.checks?.[checks.length];
    checks.push(box);label.append(box,item);$('groups').append(label)
  }
}
function progress(){
  saved.checks=checks.map(c=>c.checked);
  const done=saved.checks.filter(Boolean).length;
  $('progress').textContent='Đã xong '+done+'/'+checks.length+' việc';
  const meter=document.querySelector('progress');meter.max=checks.length;meter.value=done;
}
$('groups').onchange=()=>{progress();save()};
$('clear').onclick=()=>{
  if(!confirm('Bỏ tất cả dấu tích trong checklist?'))return;
  checks.forEach(c=>c.checked=false);progress();save()
};
function route(){
  const list=location.hash==='#checklist';
  $('planner').hidden=list;$('tasks').hidden=!list;
  $('title').textContent=list?'Checklist chốt tiệc':'Tính bàn tiệc cưới';
  $('lead').textContent=list?'Theo dõi từng việc từ lúc gửi thiệp đến ngày đãi tiệc.':'Ước tính số bàn và chi phí cho một buổi tiệc.';
  $(list?'calcLink':'listLink').removeAttribute('aria-current');
  $(list?'listLink':'calcLink').setAttribute('aria-current','page');
  if(!['#result','#inputs'].includes(location.hash))window.scrollTo(0,0)
}
window.onhashchange=route;
document.querySelectorAll('.action').forEach(b=>b.onclick=()=>window.print());
calculate();progress();route();
