"use strict";
const $ = (s, parent = document) => parent.querySelector(s);
const $$ = (s, parent = document) => Array.from(parent.querySelectorAll(s));
const icons = {
  cube:'<path stroke="none" fill="currentColor" d="M1 5.9 12 .5l11 5.4-11 5.5ZM.8 7.5l10.35 5.2v10.8L.8 18.2Zm22.4 0L12.85 12.7v10.8l10.35-5.3Z"/><path d="m6.4 3.2 11.3 5.4v4" stroke="var(--ivory)" stroke-width="1.4"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  left:'<path d="m15 6-6 6 6 6"/>',
  right:'<path d="m9 6 6 6-6 6"/>',
  x:'<path d="M6 6 18 18M18 6 6 18"/>',
  search:'<circle cx="10.4" cy="10.4" r="7.3"/><path d="m16 16 5 5"/>',
  check:'<path d="m5 12 4.8 4.5L20 6.8" stroke-width="3"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  play:'<path fill="currentColor" stroke="none" d="M5 4.2a1.6 1.6 0 0 1 2.4-1.4l13 7.8a1.6 1.6 0 0 1 0 2.8l-13 7.8A1.6 1.6 0 0 1 5 19.8Z"/>',
  cap:'<g fill="currentColor" stroke="none"><path d="m.55 8.45 11.1-5.2a.85.85 0 0 1 .7 0l11.1 5.2a.5.5 0 0 1 0 .9l-11.1 5.12a.85.85 0 0 1-.7 0L.55 9.35a.5.5 0 0 1 0-.9Z"/><path d="M4.5 12.45 12 15.9l7.5-3.45v5c-.7 1.1-4.2 2.65-7.5 2.65s-6.8-1.55-7.5-2.65Z"/><path d="M21.4 10h1.15v6l1 3.5h-3.1l.95-3.5Z"/></g>',
  pages:'<path stroke="none" fill="currentColor" d="M1 4q5-1 10 2v15Q6 18 1 19zm22 0q-5-1-10 2v15q5-3 10-2z"/><path d="M4 8q2 0 4 1m-4 3q2 0 4 1M20 8q-2 0-4 1m4 3q-2 0-4 1" stroke="var(--ivory)" stroke-width="1.25"/>',
  chat:'<g stroke="none" fill="currentColor"><path d="M1 10a8 8 0 0 1 16 0c0 4.4-3.5 8-8.2 8a9 9 0 0 1-3.5-.7L1 18.5l1.25-4.3A8 8 0 0 1 1 10Z"/><path d="M18.5 9.1A6.8 6.8 0 0 1 22.4 18l1 3.5-3.6-1.1c-3 1.4-6.2.7-8.2-1.4a9.4 9.4 0 0 0 6.9-9.9Z"/></g><path stroke="var(--ivory)" stroke-width="2.1" d="M5.6 10h.01m3.39 0h.01m3.39 0h.01"/>',
  users:'<g stroke="none" fill="currentColor"><circle cx="12" cy="7" r="3.8"/><circle cx="4.3" cy="9.1" r="2.7"/><circle cx="19.7" cy="9.1" r="2.7"/><path d="M6 19a6 6 0 0 1 12 0v1c-4 1.4-8 1.4-12 0ZM4.7 18.9C3 19 1.5 18.7 0 18v-1q.2-4.8 6.45-4.3A8.2 8.2 0 0 0 4.7 19ZM19.3 18.9c1.7.1 3.2-.2 4.7-.9v-1q-.2-4.8-6.45-4.3A8.2 8.2 0 0 1 19.3 19Z"/></g>',
  award:'<g fill="currentColor" stroke="none"><path d="M7 13 2.9 22l4.3-1 2.4 2 2.4-8 2.4 8 2.4-2 4.3 1-4.1-9Z"/><path d="M12 0 14 1.25l2.4-.1L17.6 3l2.1 1 .15 2.25L21 8.2l-1.15 2.1-.2 2.3-2 .85-1.3 2-2.25-.05-2.1 1.3-2.1-1.3-2.25.05-1.3-2-2-.85-.2-2.3L3 8.2l1.15-1.95L4.3 4l2.1-1 1.2-1.85 2.4.1Z"/></g><circle stroke="var(--ivory)" stroke-width="1.3" cx="12" cy="8.3" r="5.1"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  phone:'<path d="M5 3h3l2.2 5.1-2.3 2.3a16 16 0 0 0 5.7 5.7l2.3-2.3L21 16v3c0 1.35-1 2-2.3 2C10 20.5 3.5 14 3 5c0-1 .7-2 2-2Z"/>',
  whatsapp:'<path d="M21.5 11.7a9.4 9.4 0 0 1-14 8.2l-5 1.6 1.6-4.9a9.4 9.4 0 1 1 17.4-4.9Z"/><path fill="currentColor" stroke="none" d="m8 7 1.5.1 1.2 2.7-1 1.4c.4 1.1 2.2 2.8 3.4 3.1l1.3-1.4 2.8 1.4c0 1.6-.8 2.8-2.6 2.8C11.2 17.1 6.9 12.8 6.9 9c0-.7.4-1.5 1.1-2Z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M8 15h2"/>',
  compare:'<rect x="2.5" y="4" width="7.5" height="16" rx="1.5"/><rect x="14" y="4" width="7.5" height="16" rx="1.5"/>',
  plus:'<path d="M5 12h14M12 5v14"/>'
};
Object.assign(icons,{
  pencil:'<path d="m15 5 4 4M3 21l5-1L21 7q2-2-2-5-1-1-3 1L4 16Z"/>',
  facebook:'<path fill="currentColor" stroke="none" d="M14 22v-9h3l.7-3.6H14V7.8c0-2 .5-2.4 2.5-2.4H18V2.2L15 2c-4 0-5.4 2-5.4 5v2.4H7V13h2.6v9Z"/>',
  video:'<rect x="2" y="5" width="20" height="14" rx="4"/><path fill="currentColor" stroke="none" d="M10 8v8l6-4Z"/>'
});
const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
$$('[data-icon]').forEach(node => node.innerHTML=icon(node.dataset.icon));

const lessons = [
  {id:'vocabulary',title:'Vocabulary',bn:'ছবি দেখে শব্দ শিখি',question:'What is on the card?',hint:'শিক্ষকের হাতের কার্ডটি দেখুন।',options:['A mango','An apple','A banana'],answer:1,why:'কার্ডে একটি আপেল আছে। “Apple” শব্দের শুরুতে স্বরধ্বনি থাকায় এর আগে “an” বসে।'},
  {id:'conversation',title:'Conversation',bn:'জোড়ায় কথা বলি',question:'May I borrow your book?',hint:'বইটি দিতে রাজি হলে কী বলবেন?',options:['Sure, here you are.','I am fine, thank you.','It is sunny today.'], answer:0,why:'“Sure, here you are.” অর্থ “অবশ্যই, এই নাও।” কারও হাতে কোনো জিনিস দেওয়ার সময় এভাবে বলা যায়।'},
  {id:'reading',title:'Reading',bn:'পড়ে বুঝতে শিখি',question:'We read a story together after lunch.',hint:'বাক্যটি পড়ুন। গল্পটি কখন পড়া হয়?',options:['Before school','At bedtime','After lunch'],answer:2,why:'“After lunch” অর্থ দুপুরের খাবারের পর। বাক্যের শেষ অংশ থেকে সময়টি জানা যায়।'},
  {id:'practice',title:'IELTS Speaking',bn:'উত্তর সাজাই',question:'Do you enjoy reading?',hint:'কোন উত্তরে মতামতের সঙ্গে একটি কারণও আছে?',options:['Yes, I do.','Yes, because stories help me relax.','My sister has a book.'],answer:1,why:'“Because” দিয়ে কেন পড়তে ভালো লাগে তা বলা হয়েছে। নিজের একটি ছোট উদাহরণ যোগ করেও উত্তরটি বাড়াতে পারেন।'}
];
const img=(slug, cls='')=>'<img class="'+cls+'" alt="" src="/homepage-redesign/assets/'+slug+'.webp" loading="lazy">';
const lookup=id=>courses.find(c=>c.id===id);
const href=c=>'/homepage-redesign/courses/'+c.slug+'/index.html';
const amount=c=>c.fee?'৳'+c.fee:'জানুন';
if($('#lesson-list'))$('#lesson-list').innerHTML=lessons.map((item,i)=>`
 <button data-lesson="${i}" class="lesson-card">
    ${img(item.id)}
    <span><strong>${item.title}</strong><small lang="bn">${item.bn}</small><i class="circle-go">${icon('play')}</i></span>
 </button>`).join('');
const faqGroups=[[0,1,2,3,4,5,6,17],[8,9,10,11,18],[12,13,14,19],[7,20,15,16]];
function showFaq(index){
 if(!$('#faq-list'))return;
 $$('[data-faq]').forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
 $('#faq-list').innerHTML=faqGroups[index].map(n=>`<details lang="bn" id="question-${n}"><summary>${faq[n][0]}${icon('plus')}</summary><p>${faq[n][1]}</p></details>`).join('');
}
$$('[data-faq]').forEach((b,i)=>b.onclick=()=>showFaq(i));
showFaq(0);
const dialog=$('#detail'), content=$('.dialog-content');
let beforeDialog=null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function showDialog(type,body,focusSelector='#dialog-title'){
 dialog.className='modal '+type;
 content.innerHTML=body;
 if(!dialog.open){
   beforeDialog=document.activeElement;
   dialog.showModal();
   document.documentElement.classList.add('locked');
 }
 dialog.scrollTop=0;
 const first=$(focusSelector,content);
 if(first){first.setAttribute('tabindex',first.tagName==='INPUT'?'0':'-1');first.focus({preventScroll:true})}
}
dialog.addEventListener('close',()=>{
 document.documentElement.classList.remove('locked');
 if(beforeDialog?.isConnected)beforeDialog.focus({preventScroll:true});
});
$('.close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
const head=title=>`<h2 id="dialog-title">${title}</h2>`;
function openCourse(id){location.assign(new URL(href(lookup(id)),document.baseURI))}
function compare(){
 showDialog('comparison',head('Compare Courses')+`
 <p lang="bn">বিস্তারিত দেখতে কোর্সের নামে ক্লিক করুন।</p>
 <div class="rows">${courses.map(c=>`
 <a class="compare-row" href="${href(c)}">
   ${img(c.id+'-icon')}<span><strong>${c.title}</strong>
   ${c.months?'<span lang="bn">'+c.months+' মাস · '+c.count+'</span>':''}<span lang="bn">${c.schedule}</span></span>
   <b lang="bn">${amount(c)}</b>${icon('right')}
 </a>`).join('')}</div>`);
}
const requests={
 join:['Enroll Now','ভর্তির আবেদন','কোর্সের তথ্য মিলিয়ে নিন। WhatsApp-এ বার্তা পাঠালে ভর্তি ও পরবর্তী ব্যাচের বিষয়ে টিমের সঙ্গে কথা বলতে পারবেন।'],
 ask:['Free Class Availability','ফ্রি ক্লাসের খোঁজ','এই কোর্সে ফ্রি ক্লাসের সুযোগ ও সময় জানতে আমাদের WhatsApp-এ জিজ্ঞেস করুন।'],
 demo:['Book a Free Demo Class','ফ্রি ডেমো ক্লাসের আবেদন','ডেমো ক্লাসের সময় জেনে নিন। শিশুদের ক্ষেত্রে ফর্মটি অভিভাবক পূরণ করবেন।'],
 enroll:['Course Enquiry','কোর্সের তথ্য ও ভর্তি','কোর্স বেছে নিয়ে আমাদের কাছে ফি ও পরবর্তী ব্যাচের সময় জেনে নিন।'],
 contact:['Contact Us','যোগাযোগ','কোর্স, ডেমো ক্লাস বা ভর্তি নিয়ে প্রশ্ন লিখুন।'],
 feedback:['Share Your Feedback','ক্লাস সম্পর্কে মতামত','একজন শিক্ষার্থী বা অভিভাবক হিসেবে ক্লাসের অভিজ্ঞতা জানান।']
};
function requestForm(type,id){
 const demo=type==='demo',contact=type==='contact',feedback=type==='feedback';
 const field=(name,label,kind='text',extra='required')=>`<label>${label}<input type="${kind}" name="${name}" ${extra} maxlength="100"></label>`;
 const options=courses.filter(c=>demo?c.demo:type==='ask'?!c.demo:(type==='join'||feedback)?c.id!=='math':true).map(c=>`<option value="${c.id}" ${c.id===id?'selected':''}>${c.title}</option>`).join('');
 return `<form class="message-form" data-kind="${type}">
 <p>${requests[type][2]}</p>
 <label>কোর্স নির্বাচন করুন<div class="select-box"><select name="course">${contact?'<option value="">সাধারণ প্রশ্ন</option>':''}${options}</select>${icon('down')}</div></label>
 <div class="current-choice" aria-live="polite"></div>
 <div class="form-grid">
 ${demo?field('student','শিক্ষার্থীর নাম')+field('age','শিক্ষার্থীর বয়স','number','required min="1" max="100"')+field('guardian','অভিভাবকের নাম'):''}
 ${type==='join'?field('name','শিক্ষার্থী বা অভিভাবকের নাম (ঐচ্ছিক)','text',''):''}
 ${contact||feedback?field('name',feedback?'শিক্ষার্থী বা অভিভাবকের নাম':'আপনার নাম'):''}
 ${contact||demo?field('phone','যোগাযোগের নম্বর','tel','required pattern="[+০-৯0-9 ]{8,20}" title="সঠিক ফোন নম্বর লিখুন"'):''}
 ${demo?field('whatsapp','WhatsApp নম্বর (ভিন্ন হলে)','tel','pattern="[+০-৯0-9 ]{8,20}"'):''}
 ${contact?field('email','ইমেইল (ঐচ্ছিক)','email','')+field('subject','বিষয়'):''}
 </div>
 <label>${feedback?'আপনার অভিজ্ঞতা':contact?'আপনার বার্তা':'অতিরিক্ত তথ্য (ঐচ্ছিক)'}<textarea name="message" rows="2" maxlength="600" ${feedback||contact?'required':''}></textarea></label>
 ${demo?'<label class="agree"><input type="checkbox" required>কোর্স ও ডেমো ক্লাসের জন্য এই তথ্য ব্যবহার করে আমার সঙ্গে যোগাযোগ করতে সম্মতি দিচ্ছি।</label>':''}
 <div class="modal-actions"><button type="submit" class="button primary">${icon('whatsapp')}WhatsApp-এ বার্তা প্রস্তুত করুন</button>
 <a class="button secondary" href="tel:+8801786558855">${icon('phone')}01786 558855</a></div>
 <p class="fine">WhatsApp খুললে বার্তা দেখে Send চাপুন। এই সাইটে ফর্মের তথ্য সংরক্ষণ করা হয় না।</p></form>`;
}
function bindForm(host){
 const form=$('form',host),sel=form.elements.course,type=form.dataset.kind;
 function update(){
   const c=lookup(sel.value),choice=$('.current-choice',form);
   choice.hidden=!c;
   if(!c)return;
   const guardian=form.elements.guardian;
   if(guardian){guardian.required=c.id==='kids';guardian.disabled=c.id!=='kids';guardian.closest('label').hidden=guardian.disabled}
   const fee=c.id==='math'?'Coming Soon':c.fee?'কোর্স ফি '+amount(c):'ফি ও মেয়াদ জানতে যোগাযোগ করুন';
   choice.innerHTML=img(c.id)+'<div><strong>'+(type==='demo'?'ফ্রি ডেমো ক্লাস':fee)+'</strong>'+(c.months?'<span>'+c.months+' মাস · '+c.count+'</span><span>'+c.schedule+'</span>':'')+'</div>';
 }
 sel.onchange=update; update();
 form.onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(form);
  const lines=['আসসালামু আলাইকুম।',requests[type][1],lookup(sel.value)?.title];
  const labels={student:'শিক্ষার্থী',guardian:'অভিভাবক',age:'বয়স',name:'নাম',phone:'ফোন',whatsapp:'WhatsApp',email:'ইমেইল',subject:'বিষয়',message:'বার্তা'};
  for(const key in labels){const value=data.get(key)?.trim();if(value)lines.push(labels[key]+' – '+value)}
  if(type==='demo')lines.push('পরবর্তী ডেমো ক্লাসের সময় জানাবেন কি?');
  if(type==='join')lines.push('আমি এই কোর্সে ভর্তি হতে চাই। পরবর্তী ব্যাচে আসন ও ভর্তির প্রক্রিয়া সম্পর্কে জানাবেন কি?');
  if(type==='ask')lines.push('এই কোর্সে কি ফ্রি ক্লাস করার সুযোগ আছে? থাকলে কীভাবে অংশ নিতে পারি জানাবেন কি?');
  if(type==='enroll')lines.push('কোর্সের ফি ও পরবর্তী ব্যাচের সময় জানাবেন কি?');
  window.open('https://wa.me/8801786558855?text='+encodeURIComponent(lines.filter(Boolean).join('\n')),'_blank','noopener,noreferrer');
 };
}
function admissions(type,id){
 if(type==='join'&&id==='math')type='enroll';
 showDialog('admissions',head(requests[type][0])+requestForm(type,id));bindForm(content);
}
if($('#form-host')){
 const host=$('#form-host');host.innerHTML=requestForm(host.dataset.type);bindForm(host);
}
function goQuestion(n){
 const index=faqGroups.findIndex(arr=>arr.includes(n));
 if(!$('#faq-list')){location.assign(new URL('/homepage-redesign/faq/index.html#question-'+n,document.baseURI));return}
 showFaq(index);
 const d=$('#question-'+n);d.open=true;
 requestAnimationFrame(()=>{d.scrollIntoView({block:'center'});$('summary',d).focus({preventScroll:true})});
}
if(/^#question-\d+$/.test(location.hash)&&$('#faq-list')){
 const n=Number(location.hash.slice(10));if(faq[n])goQuestion(n);
}
function lesson(n){
 const item=lessons[n],last=n===lessons.length-1;
 showDialog('lesson-modal',`
 <div class="lesson-hero">${img(item.id)}<div>${head(item.title)}<span lang="bn">${item.bn} · ${n+1} / ${lessons.length}</span></div></div>
 <h3>${item.question}</h3><p lang="bn">${item.hint}</p>
 <div class="answers">${item.options.map((a,index)=>`<button data-answer="${index}"><b>${'ABC'[index]}</b>${a}</button>`).join('')}</div>
 <div class="feedback" lang="bn" role="status"></div>
 <div class="modal-actions"><button class="button primary" data-lesson="${last?0:n+1}">${last?'First Lesson':'Next Lesson'}${icon('right')}</button><button class="button secondary" data-admission="demo" data-id="${n===3?'speaking':'kids'}">Book a Demo</button></div>`);
 const answers=$$('[data-answer]');
 answers.forEach((btn,i)=>btn.onclick=()=>{
  const correct=i===item.answer;
  answers.forEach((button,j)=>{
    button.classList.toggle('incorrect',i===j&&!correct);
    button.classList.toggle('correct',j===item.answer);
    button.setAttribute('aria-pressed',i===j);
  });
  $('.feedback').innerHTML='<b>'+(correct?'সঠিক উত্তর!':'সঠিক উত্তর '+item.options[item.answer])+'</b> '+item.why;
 });
}
function search(){
 showDialog('search-modal',head('Search')+`
   <div class="search-bar">${icon('search')}<input type="search" autofocus aria-label="Search courses, lessons and questions" placeholder="কোর্স বা বিষয় খুঁজুন…"></div>
   <div id="results" aria-live="polite"></div>`,'input');
 const input=$('.search-bar input');
 const data=[
  ...courses.map(c=>({t:c.title,k:'Course',text:[c.bn,c.text,c.fee,c.schedule,...c.topics].join(' '),attr:'data-course="'+c.id+'"',pic:img(c.id)})),
  ...lessons.map((l,n)=>({t:l.title,k:'Lesson',text:l.bn+' '+l.question,attr:'data-lesson="'+n+'"',pic:img(l.id)})),
  ...faq.map(([q,a],n)=>({t:q,k:'FAQ',text:a,attr:'data-question="'+n+'"',pic:icon('chat')}))
 ];
 const normalize=s=>s.normalize('NFC').toLowerCase().replace(/[-–,?]/g,' ');
 const results=$('#results');
 function filter(){
  const words=normalize(input.value.trim()).split(/\s+/);
  const items=data.filter(item=>words.every(word=>normalize(item.k+' '+item.t+' '+item.text).includes(word)));
  results.innerHTML=items.length?items.map(i=>`<button class="result" ${i.attr}>${i.pic}<span>${i.t}<small>${i.k}</small></span>${icon('right')}</button>`).join(''):'<p class="empty" lang="bn">কিছু পাওয়া যায়নি। “Kids” বা “IELTS” লিখে দেখুন।</p>';
 }
 input.oninput=filter;
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#results button')?.click()};
 filter();
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');
 if(!el)return;
 const d=el.dataset;
 if('course' in d)openCourse(d.course);
 if('admission' in d)admissions(d.admission,d.id);
 if('search' in d)search();
 if('compare' in d)compare();
 if('lesson' in d)lesson(+d.lesson);
 if('question' in d){dialog.close();goQuestion(+d.question)}
 if('feedback' in d){
   admissions('feedback');
   const prompt=$('.j-prompts p:not([hidden])');
   if(prompt) $('textarea',content).placeholder=prompt.textContent;
 }
 if('profile' in d)showDialog('profile',head('Sharif Russel')+`<p>English Intensive Care Program</p>
  <p>সর্বোচ্চ ১০ জন শিক্ষার্থীর ব্যাচে তিনি ইংরেজিতে কথোপকথন ও ব্যাকরণ শেখান। শিক্ষার্থীদের Spelling Bee ও English Olympiad প্রস্তুতিতেও দিকনির্দেশনা দেন।</p>
  <h3>Class Schedule</h3><p>শনি, সোম ও বুধবার রাত ৮:৩০ থেকে ৯:৩০ পর্যন্ত ক্লাস। প্রতিটি ক্লাসের পর ৫০ নম্বরের কুইজ আর প্রতি মাসে ২০০ নম্বরের পরীক্ষা।</p>
  <h3>Learning Support</h3><p>সপ্তাহে ৬ দিন মিনি লেসন ও শিক্ষকের সহায়তা। প্রতি ১৫ দিনে অভিভাবক সেশনে অগ্রগতি নিয়ে আলোচনা।</p>
  <div class="modal-actions"><a href="${href(lookup('care'))}" class="button primary">View Program</a><button class="button secondary" data-admission="enroll" data-id="care">Contact Us</button></div>`);
});

// The sketch follows document scroll. No scroll locking or synthetic wheel events.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const hero=$('#hero-scene'),stage=$('#model-stage'),chapters=$$('.chapter'),chapterNav=$$('[data-scene]');
const fixedArt=$('.banner-picture');
let movFrame=0,activeChapter=-1;
const entrance=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){e.target.classList.add('in-view');entrance.unobserve(e.target)}
},{threshold:.045,rootMargin:'0px 0px 24px'});
$$('.program,.lesson-card,.how .steps>div,.method .steps>div,.teacher,.why-picture,.feedback-box,.interior .contact').forEach((e,i)=>{
 e.classList.add('enter');
 e.style.setProperty('--delay',((i%3)*55)+'ms');entrance.observe(e);
});
$$('.tilt,.lesson-card').forEach(card=>{
 card.addEventListener('pointermove',event=>{
  if(reduced.matches||event.pointerType!=='mouse')return;
  const box=card.getBoundingClientRect();
  card.style.setProperty('--rx',((.5-(event.clientY-box.top)/box.height)*11)+'deg');
  card.style.setProperty('--ry',(((event.clientX-box.left)/box.width-.5)*12)+'deg');
 });
 card.addEventListener('pointerleave',()=>{card.style.removeProperty('--rx');card.style.removeProperty('--ry')});
});
const stackedBook=matchMedia('(max-width:760px) and (min-height:510px),(max-width:549px)');
function chapterFocus(){return stackedBook.matches ? .70 : .55}
if(stage){
 const lazy=new IntersectionObserver(entries=>{
  if(!entries.some(x=>x.isIntersecting))return;
  const script=document.createElement('script');script.src='/homepage-redesign/scene.bundle.js';document.head.appendChild(script);
  lazy.disconnect();
 },{rootMargin:'1000px 0px'});
 lazy.observe(stage);
 chapterNav.forEach((b,i)=>b.onclick=()=>{
   const r=chapters[i].getBoundingClientRect();
   const focus=chapterFocus();
   let target=scrollY+r.top+r.height/2-innerHeight*focus;
   // Keep the entire heading below the sticky art, even if the chapter
   // is taller than the free space on this phone.
   if(stackedBook.matches){
     const pinned=$('.pinned');
     const occupied=parseFloat(getComputedStyle(pinned).top)+pinned.offsetHeight;
     target=Math.min(target,scrollY+r.top-occupied);
   }
   scrollTo({top:target,behavior:reduced.matches?'instant':'smooth'});
 });
}
function frame(){
 movFrame=0;
 const vh=innerHeight;
 const hr=hero?.getBoundingClientRect(),cr=fixedArt?.getBoundingClientRect();
 const metrics=chapters.map(c=>c.getBoundingClientRect());
 if(hero&&hr.bottom>-vh*.3){
  const s=reduced.matches?0:clamp(scrollY/(hr.height+hr.top+scrollY));
  hero.style.setProperty('--travel',s.toFixed(4));
 }
 if(stage){
  const focus=vh*chapterFocus();
  const mids=metrics.map(r=>r.top+r.height/2);
  const idx=clamp(mids.findIndex(y=>y>focus)-1,0,mids.length-2);
  const prev=mids.at(-1)<=focus?mids.length-2:idx;
  const t=clamp(prev+(focus-mids[prev])/(mids[prev+1]-mids[prev]),-.23,3.25);
  const active=clamp(Math.round(t),0,mids.length-1);
  if(activeChapter!==active){
   activeChapter=active;
   chapters.forEach((c,i)=>{c.classList.toggle('active',active===i);chapterNav[i].setAttribute('aria-pressed',active===i)});
   $('.plain-book img',stage).src='/homepage-redesign/assets/'+chapters[active].dataset.key+'-icon.webp';
  }
  const time=reduced.matches?active:t, frac=Math.abs(time-active);
  if(stage.bookTime!==time){
   stage.bookTime=time;
   stage.style.setProperty('--angle',(time*.65-.5)+'rad');
   stage.style.setProperty('--flip',clamp((time-Math.floor(time)-.24)/.52)*-180+'deg');
   stage.style.setProperty('--shrink',clamp((.5-frac)*4,.01,1));
   stage.dispatchEvent(new Event('drawpage'));
  }
 }
 if(cr&&cr.top<vh&&cr.bottom>0&&!reduced.matches)fixedArt.style.setProperty('--pan',((cr.top+cr.height*.5)/vh-.5)*-12+'%');
}
function schedule(){if(!movFrame)movFrame=requestAnimationFrame(frame)}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);addEventListener('load',schedule);
reduced.addEventListener('change',schedule);new ResizeObserver(schedule).observe(document.body);schedule();

// One course controls the scene, information, applications and orbit.
if(hero){
 hero.style.setProperty('--bars','0px');
 const period=5000;
 const orbit=$('.spot-orbit',hero), buttons=$$('.spot-orbit button',hero);
 const names=$('#headline',hero), layers=$$('[data-feature]',hero);
 const art=$$('[data-slide]',hero), actions=$$('.spot-actions>*',hero);
 const demo=$('[data-hero-action="demo"]',hero);
 const enrol=$('[data-hero-action="enroll"]',hero);
 const details=$('[data-hero-action="details"]',hero);
 const total=courses.length;
 let index=0,timeout,paused=reduced.matches,visible=false;
 let progressAnimation;
 const progress=document.createElementNS('http://www.w3.org/2000/svg','svg');
 progress.setAttribute('viewBox','0 0 100 100');
 progress.setAttribute('aria-hidden','true');
 progress.classList.add('spot-progress');
 const progressCircle=document.createElementNS('http://www.w3.org/2000/svg','circle');
 progressCircle.setAttribute('cx','50');progressCircle.setAttribute('cy','50');
 progressCircle.setAttribute('r','47');progressCircle.setAttribute('pathLength','100');
 progress.appendChild(progressCircle);
 let held=false,overAction=false,onAction=false,keyboardInOrbit=false;
 const wrap=n=>(n+total)%total;
 function scheduleSlides(){
   clearTimeout(timeout);
   progressAnimation?.cancel();
   buttons[index].appendChild(progress);
   if(!visible||paused||document.hidden||held||overAction||onAction||keyboardInOrbit||dialog.open)return;
   progressAnimation=progressCircle.animate([{strokeDashoffset:'100'},{strokeDashoffset:'0'}],{duration:period,fill:'forwards'});
   timeout=setTimeout(()=>step(1),period);
 }
 function syncOrbit(){
   orbit.classList.toggle('stopped',paused);
   for(const [i,button] of buttons.entries()){
     const delta=wrap(i-index);
     const place=delta===0?'current':delta===1?'next':delta===total-1?'previous':'out';
     const label=place==='current'?(paused?'স্লাইডশো চালু করুন':'স্লাইডশো থামান'):
       place==='next'?'পরের কোর্স':'আগের কোর্স';
     button.dataset.place=place;
     button.dataset.side=delta<=total/2?'high':'low';
     button.setAttribute('aria-label',label+' · '+courses[i].title);
     button.title=label+' · '+courses[i].title;
     button.tabIndex=place==='out'?-1:0;
     button.inert=place==='out';
     button.setAttribute('aria-hidden',String(button.inert));
     if(place==='current')button.setAttribute('aria-current','true');
     else button.removeAttribute('aria-current');
   }
 }
 function setPause(state){
   paused=state;
   syncOrbit();
   scheduleSlides();
 }
 function displayCourse(animate){
   const course=courses[index];
   hero.dataset.courseId=course.id;
   names.setAttribute('aria-label',course.title);
   for(const item of layers){
     const hidden=item.dataset.feature!==course.id;
     item.setAttribute('aria-hidden',String(hidden));
     item.inert=hidden;
   }
   for(const item of art){
     const current=item.dataset.slide===course.id;
     item.classList.toggle('on',current);
     item.setAttribute('aria-hidden',String(!current));
   }
   enrol.dataset.id=demo.dataset.id=course.id;
   demo.dataset.admission=course.demo?'demo':'ask';
   $('span',demo).textContent=course.demo?'ফ্রি ডেমো ক্লাসে অংশ নিন':'ফ্রি ক্লাসের খোঁজ নিন';
   $('.spot-short',demo).textContent=course.demo?'ফ্রি ডেমো ক্লাস':'ফ্রি ক্লাসের খোঁজ';
   details.href=href(course);
   actions.forEach((action,i)=>{
     action.setAttribute('aria-label',(action===demo?$('span',demo):action).textContent.trim()+' · '+course.title);
     if(animate&&!reduced.matches&&action.animate){
       action.getAnimations().filter(a=>a.id==='course-action').forEach(a=>a.cancel());
       action.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],
         {id:'course-action',duration:340,delay:1370+i*100,easing:'cubic-bezier(.17,.75,.26,1)',fill:'backwards'});
     }
   });
   syncOrbit();
   scheduleSlides();
 }
 function step(direction,focusPlace){
   hero.dataset.turn=direction>0?'forward':'back';
   index=wrap(index+direction);
   displayCourse(true);
   if(focusPlace)$('[data-place="'+focusPlace+'"]',orbit).focus({preventScroll:true});
 }
 orbit.hidden=false;
 displayCourse(true);
 // Do not animate the orbit from its initial, unpositioned state.
 requestAnimationFrame(()=>requestAnimationFrame(()=>orbit.classList.add('ready')));
 orbit.addEventListener('click',event=>{
   const button=event.target.closest('button');
   if(!button)return;
   const place=button.dataset.place;
   if(place==='current')setPause(!paused);
   if(place==='next'||place==='previous')step(place==='next'?1:-1,event.detail===0?place:null);
 });
 orbit.addEventListener('keydown',event=>{
   const direction={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[event.key];
   if(!direction)return;
   event.preventDefault();
   step(direction,'current');
 });
 orbit.addEventListener('focusin',event=>{
   keyboardInOrbit=event.target.matches(':focus-visible')&&event.target.dataset.place!=='current';
   scheduleSlides();
 });
 orbit.addEventListener('focusout',()=>{keyboardInOrbit=false;scheduleSlides()});
 // A gesture changes the course only after horizontal movement dominates.
 let touch;
 hero.addEventListener('touchstart',e=>{
   touch=e.touches.length===1&&!e.target.closest('a,button')?e.touches[0]:null;
 },{passive:true});
 hero.addEventListener('touchend',e=>{
   if(!touch)return;
   const dx=touch.clientX-e.changedTouches[0].clientX,dy=touch.clientY-e.changedTouches[0].clientY;
   touch=null;
   if(Math.abs(dx)>40&&Math.abs(dx)>1.5*Math.abs(dy))step(Math.sign(dx));
 },{passive:true});
 hero.addEventListener('touchcancel',()=>{touch=null},{passive:true});
 // Keep the current course stable while choosing an action or using a form.
 for(const node of [...actions,...$$('.spot-enquiry button',hero)]){
   node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){overAction=true;scheduleSlides()}});
   node.addEventListener('pointerleave',()=>{overAction=false;scheduleSlides()});
   node.addEventListener('focus',()=>{onAction=node.matches(':focus-visible');scheduleSlides()});
   node.addEventListener('blur',()=>{onAction=false;scheduleSlides()});
 }
 hero.addEventListener('pointerdown',()=>{held=true;scheduleSlides()});
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{
   if(held){held=false;scheduleSlides()}
 });
 new MutationObserver(scheduleSlides).observe(dialog,{attributes:true,attributeFilter:['open']});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;scheduleSlides()}).observe(hero);
 document.addEventListener('visibilitychange',scheduleSlides);
 reduced.addEventListener('change',e=>setPause(e.matches));
}
