"""Build the static content and course pages from the approved bilingual copy."""
from pathlib import Path
from html import escape as esc
import re,json
src=Path(__file__).resolve().parent
root=src.parent/'dist'
text=(src/'homepage.txt').read_text(encoding='utf8')
parts=re.split('(?m)^# PART [0-9]+: .*$',text)
def sections(part):
    return re.split('(?m)^## SECTION [0-9]+: .*$',parts[part])
def entries(raw):
    return [t.strip() for t in raw.splitlines() if t.strip() and t.strip()!='---']
def groups(raw):
    return [(entries(t)[0],entries(t)[1:]) for t in raw.split('### ')[1:]]
def file(path,body):
    path.parent.mkdir(exist_ok=True,parents=True);path.write_text(body,encoding='utf8')
home=sections(2)
seo=re.split('(?m)^## [0-9]+[.] .*$',parts[14])
raw=home[4].split('### COURSE ')[1:]
items=[
('kids','Kids Spoken English – Level 1','Kids Spoken<br>English','kids-spoken-english',3,['kids','english'],'কিডস স্পোকেন বাচ্চা ইংরেজি শিশু','৫,০০০','৩','২৪টি ক্লাস · ৬–১০ বছর','ব্যাচের সময় জানতে যোগাযোগ করুন।','খেলা, গল্প ও কথোপকথনে ইংরেজিতে নিজের কথা বলার অভ্যাস।'),
('math','Kids Mathematics','Kids<br>Mathematics','kids-math',7,['kids','math'],'ম্যাথ গণিত অঙ্ক বাচ্চা শিশু','','','','বয়সসীমা, সময়সূচি ও ফি জানতে যোগাযোগ করুন।','খেলার মাধ্যমে সংখ্যা চেনা, মনে মনে হিসাব ও সমস্যা সমাধান।'),
('care','English Intensive Care Program','English<br>Intensive Care','english-intensive-care',4,['kids','english'],'ইনটেনসিভ কেয়ার ইংলিশ শিশু ইংরেজি','১৫,০০০','৩','সর্বোচ্চ ১০ জন · দুই কিস্তি','শনি, সোম ও বুধবার · রাত ৮:৩০–৯:৩০','ছোট ব্যাচে ব্যাকরণ, বানান, কথা বলা ও অলিম্পিয়াডের প্রস্তুতি।'),
('general','General Spoken English','Spoken<br>English','spoken-english',8,['english'],'স্পোকেন ইংলিশ কথোপকথন ইংরেজি','','','','সিলেবাস, সময়সূচি ও ফি জানতে যোগাযোগ করুন।','পড়াশোনা, কর্মক্ষেত্র ও দৈনন্দিন জীবনে সাবলীল কথোপকথন।'),
('speaking','IELTS Speaking Course','IELTS<br>Speaking','ielts-speaking',5,['ielts'],'আইইএলটিএস স্পিকিং আইএলটিএস','৪,০০০','২','২৪টি ক্লাস · ২৪টি লেকচার শিট','রবি, মঙ্গল ও বৃহস্পতিবার · রাত ৯:৩০–১০:৩০','তিনটি পর্বের অনুশীলন ও চার মাসের স্পিকিং ক্লাব।'),
('writing','IELTS Writing Full Course','IELTS<br>Writing','ielts-writing',6,['ielts'],'আইইএলটিএস রাইটিং লেখা আইএলটিএস','৪,০০০','২','সপ্তাহে ৩–৪টি ক্লাস','শনি, সোম ও বুধবার · রাত ৯:৩০–১০:৩০','Task 1, Task 2 ও ছয় ধরনের প্রবন্ধ লেখার অনুশীলন।')]
courses=[]
for i,(id,title,label,slug,part,categories,bn,fee,months,count,schedule,desc) in enumerate(items):
    lines=entries(raw[i]);topics=[l[2:] for l in lines if l.startswith('- ')]
    courses.append(dict(id=id,title=title,label=label,slug=slug,part=part,categories=categories,bn=bn,fee=fee,months=months,count=count,schedule=schedule,text=desc,topics=topics,subtitle=lines[1][10:],intro=lines[2],demo=id in ['kids','speaking','writing']))
faq=[[k,v[0]] for k,v in groups(home[15])]
faq.extend([
    ["Kids Mathematics-এ ভর্তি কি শুরু হয়েছে?", "কোর্সটি এখনো চালু হয়নি। চালুর সময় জানতে WhatsApp-এ আমাদের সঙ্গে যোগাযোগ করতে পারেন।"],
    ["সন্তানের অগ্রগতি কীভাবে জানব?", "প্রতি ক্লাসের পর ৫০ নম্বরের কুইজ ও প্রতি মাসে ২০০ নম্বরের পরীক্ষা হয়। প্রতি ১৫ দিনে অভিভাবক সেশনে অগ্রগতি নিয়ে আলোচনা হয়।"],
    ["Writing কোর্সে কী ধরনের লেখা চর্চা করব?", "Task 1 ও Task 2 নিয়ে কাজ করবেন। এর মধ্যে ছয় ধরনের প্রবন্ধ লেখার অনুশীলন রয়েছে।"],
    ["ডেমো ফর্ম পূরণের পর কী করতে হবে?", "WhatsApp খুললে খসড়াটি পড়ে Send চাপুন। টিমের সঙ্গে কথা বলে ডেমোর তারিখ ও সময় নিশ্চিত করুন। শিশুদের জন্য অভিভাবক ফর্মটি পূরণ করবেন।"]
])
file(root/'content.js','const courses = '+json.dumps(courses,ensure_ascii=False,indent=2)+';\nconst faq = '+json.dumps(faq,ensure_ascii=False,indent=2)+';\n')
def ico(name):
    return f'<i data-icon="{name}"></i>'
def url(c):
    return 'courses/'+c['slug']+'/index.html'
def cta(text,attr='data-admission="demo"',color='primary'):
    return f'<button class="button {color}" {attr}>{text}</button>'
def buttons(c):
    k=c['id'];a='data-admission="demo"' if c['demo'] else 'data-admission="enroll"'
    return cta('ফ্রি ডেমো ক্লাস বুক করুন' if c['demo'] else 'যোগাযোগ করুন',a+f' data-id="{k}"')
def courseCard(c):
    meta='৳'+c['fee'] if c['fee'] else 'ফি জানতে যোগাযোগ করুন'
    duration=c['months']+' মাস' if c['months'] else ''
    return f'''<a class="program tilt" href="{url(c)}">
        <img class="program-icon" src="assets/{c['id']}-icon.webp" loading="lazy" alt="">
        <strong>{c['title']}</strong><span lang="bn">{c['text']}</span>
        <span class="program-foot" lang="bn"><b>{meta}</b><span>{duration}</span><span class="circle-go">{ico('right')}</span></span>
    </a>'''
def listHtml(entries):
    return '<ul class="benefits">'+''.join('<li>'+ico('check')+esc(t)+'</li>' for t in entries)+'</ul>'
def accordion(items):
    return ''.join('<details><summary>'+esc(q)+ico('plus')+'</summary><div class="expand">'+body+'</div></details>' for q,body in items)
def paragraphs(lines):
    out='';li=[]
    for t in lines+['']:
        if t.startswith('- '):li.append(t[2:]);continue
        if li:out+=listHtml(li);li=[]
        if not t or t.startswith(('Button:','Primary Button:','Secondary Button:','WhatsApp:','Section Label:','Page Title:','# ')):continue
        if t.endswith(':'):out+='<h4>'+esc(t[:-1])+'</h4>'
        else:out+='<p>'+esc(t)+'</p>'
    return out
def stackCard(c,entry):
    key=c['id']
    first,second=map(esc,entry['lines'])
    def fact(symbol,value):
        return f'<span>{ico(symbol)}{esc(value)}</span>'
    if key=='math':
        facts=f'<strong lang="en">{ico("calendar")}Coming Soon</strong>'
    elif not c['fee']:
        facts=fact("phone","ফি জানতে যোগাযোগ করুন")
    else:
        count=c['count'].split(' · ')[0]
        facts=fact('calendar',c['months']+' মাস')+fact('users',count)+f'<strong><span>কোর্স ফি</span>৳{c["fee"]}</strong>'
    return f'''<a class="course-sheet" data-key="{key}" href="{url(c)}">
        <div class="sheet-photo" aria-hidden="true"><img src="assets/{key}.webp" alt="" width="650" height="433" decoding="async"></div>
        <div class="sheet-copy">
          <h3 lang="en">{first} <span>{second}</span></h3>
          <p>{esc(c["text"])}</p>
          <div class="sheet-facts">{facts}</div>
          <span class="button primary">কোর্সের বিস্তারিত দেখুন</span>
        </div>
        <span class="sheet-object" aria-hidden="true"><img src="assets/{key}-icon.webp" alt="" decoding="async"></span>
    </a>'''
def programSection(stack=False):
    head='''<div class="program-head"><div><h2 id="program-title" lang="bn">সঠিক কোর্স বেছে নিন,<br>দক্ষতার সঙ্গে এগিয়ে যান</h2></div>
      <p lang="bn">শিশু থেকে IELTS পরীক্ষার্থী, সবার জন্যই রয়েছে বয়স ও শেখার প্রয়োজন অনুযায়ী সাজানো কোর্স।</p>
      <button class="button secondary" data-compare>'''+ico('compare')+'''Compare Courses</button></div>'''
    if stack:
        info=json.loads((src/'hero-data.json').read_text(encoding='utf8'))
        sheets=''.join(stackCard(c,info[c['id']]) for c in courses)
        controls=''.join(f'<button type="button" aria-label="{esc(c["title"])}" title="{esc(c["title"])}"></button>' for c in courses)
        content=f'''<div class="deck-track">
         <div class="deck-pin">
          {head}
          <div class="deck-body">
           <div class="course-pile">{sheets}</div>
           <div class="deck-tools" hidden>
            <span class="deck-index" aria-hidden="true"><b>01</b> / {len(courses):02}</span>
            <div class="deck-select" role="group" aria-label="কোর্স বেছে নিন">{controls}</div>
            <span class="deck-cue" aria-hidden="true"><svg viewBox="0 0 20 28" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="1" width="16" height="26" rx="8"/><path d="M10 7v5" stroke-linecap="round"/></svg>স্ক্রল করুন</span>
           </div>
          </div>
         </div>
        </div>'''
    else:
        content=head+'\n      <div class="program-list">'+''.join(map(courseCard,courses))+'</div>'
    return '<section class="wrap programs" id="programs" aria-labelledby="program-title">\n      '+content+'</section>'
def story():
    steps=[
     ('Kids Spoken English','আপনার সন্তান ইংরেজিতে কথা বলুক আত্মবিশ্বাসের সঙ্গে','ছবি দেখে শব্দ শেখা থেকে নিজের গল্প বলা। ৬–১০ বছরের শিশুরা ২৪টি ক্লাসে ধাপে ধাপে ইংরেজিতে কথা বলার চর্চা করবে।',['৬০০–৮০০টি শব্দ ও ১৫০টির বেশি বাক্যকাঠামো ও অভিব্যক্তি','জোড়ায় কথোপকথন, উচ্চারণ ও প্রেজেন্টেশন'],[0]),
     ('Kids Mathematics','গণিত হোক আনন্দের, শেখা হোক বুঝে','একটি সমস্যার উত্তর কীভাবে পাওয়া গেল, শিশুরা খেলতে খেলতে তা ব্যাখ্যা করতে শিখবে।',['সংখ্যার সম্পর্ক বোঝা ও মনে মনে হিসাব করা','যুক্তি দিয়ে বাস্তব জীবনের সমস্যা সমাধান'],[1]),
     ('Personalized Learning','বিশেষ যত্নে ইংরেজির শক্তিশালী ভিত্তি','সর্বোচ্চ ১০ জনের ব্যাচে Sharif Russel-এর সঙ্গে তিন মাসের নিবিড় অনুশীলন।',['সপ্তাহে ৬ দিন মিনি লেসন ও শিক্ষকের সহায়তা','প্রতি ১৫ দিনে অভিভাবক সেশন, নিয়মিত কুইজ ও মাসিক পরীক্ষা'],[2]),
     ('IELTS Preparation','Prepare with Purpose. Perform with Confidence.','Speaking-এর তিনটি পর্বে উত্তর সাজানো আর Writing-এ তথ্য বিশ্লেষণ ও যুক্তি দিয়ে লেখার অনুশীলন করুন।',['Speaking-এ ২৪টি ক্লাস ও ৪ মাসের ক্লাব অ্যাক্সেস','Writing-এ Task 1, Task 2 ও ছয় ধরনের প্রবন্ধ'],[4,5])]
    out='<section class="study" id="highlights" aria-label="Learning highlights"><div class="wrap chapters"><div class="scene-column"><div class="pinned"><div class="model-stage" id="model-stage" aria-hidden="true"><div class="rings"></div><div class="plain-book"><span></span><span></span><b></b><img src="assets/kids-icon.webp" alt=""></div><canvas></canvas></div><div class="chapter-dots" aria-label="Learning highlights">'
    for i,(k,*_) in enumerate(steps):
        out+=f'<button data-scene="{i}" aria-label="{k}" aria-pressed="{str(i==0).lower()}"></button>'
    out+='</div></div></div><div class="chapter-text">'
    for i,(_,title,p,bullets,ids) in enumerate(steps):
        out+=f'<article id="chapter-{i}" class="chapter" data-key="{courses[ids[0]]["id"]}"><div><h2 lang="{"bn" if i<3 else "en"}">{title}</h2><p lang="bn">{p}</p>'+listHtml(bullets)+'<div class="chapter-actions">'
        for n in ids:
            label='View Course Details' if i<3 else ['IELTS Speaking','IELTS Writing'][n-4]
            out+='<a class="button '+('primary' if n!=5 else 'secondary')+'" href="'+url(courses[n])+'">'+label+'</a>'
        out+='</div></div></article>'
    return out+'</div></div></section>'
why=groups(home[5])
def teachingShowcase(steps):
    data=json.loads((src/'teaching.json').read_text(encoding='utf8'))
    icons=['pages','chat','pencil','users','award']
    assert len(data['steps'])==len(steps)==len(icons)
    tabs=[];panels=[]
    for i,((key,_),entry,ic) in enumerate(zip(steps,data['steps'],icons)):
        name=esc(key.split('— ')[-1])
        tabs.append(f'''<button type="button" aria-controls="method-{i}" lang="en">
          <span>{ico(ic)}</span>{name}</button>''')
        panels.append(f'''<article class="method-page" data-panel="{i}" id="method-{i}">
          <div class="method-text">
            <h3 lang="en">{name}</h3>
            <h4>{esc(entry['heading'])}</h4>
            <p>{esc(entry['body'])}</p>
            <blockquote><strong lang="en">{esc(entry['example'])}</strong><span>{esc(entry['meaning'])}</span></blockquote>
          </div>
          <div class="method-print" role="img" aria-label="{esc(entry['alt'])}"></div>
        </article>''')
    photos=[];copies=[];choices=[]
    for i,item in enumerate(data['classes']):
        image='assets/'+item['image']+'.webp'
        assert (root/image).is_file()
        title=esc(item['title'])
        choices.append(f'''<button type="button" aria-label="{title}" title="{title}" aria-controls="activity-{i}"><img src="{image}" loading="lazy" alt=""></button>''')
        photos.append(f'''<button type="button" data-panel="{i}" class="class-photo" data-lesson="{i}" aria-label="{title} অনুশীলন করুন">
          <img src="{image}" width="600" height="465" loading="lazy" alt="{esc(item['alt'])}"><span>{ico('play')}</span>
        </button>''')
        copies.append(f'''<article class="class-text" data-panel="{i}" id="activity-{i}">
          <h3 lang="en">{title}</h3><h4>{esc(item['heading'])}</h4>
          <p>{esc(item['body'])}</p>
          <p class="class-question" lang="en">{ico('chat')}{esc(item['example'])}</p>
          <button type="button" class="button primary" data-lesson="{i}">{ico('play')}প্রশ্নের উত্তর দিন</button>
        </article>''')
    return f'''<section class="workshop fixed-paper" id="learning" aria-labelledby="teaching-title">
     <div class="wrap">
      <div class="center"><h2 id="teaching-title" lang="bn">বুঝে শেখা, অনুশীলন ও বাস্তবে প্রয়োগ</h2></div>
      <div class="flow-track">
       <div class="flow-pin">
        <div class="method-line" role="group" aria-label="শেখার পাঁচটি ধাপ" data-select hidden>{''.join(tabs)}</div>
        <div class="method-stack">{''.join(panels)}</div>
       </div>
      </div>
     </div>
    </section>
    <section class="workshop" id="classes" aria-labelledby="classes-title">
     <div class="wrap flow-track">
      <div class="flow-pin">
       <div class="center"><h2 id="classes-title" lang="en">Inside Our Classes</h2></div>
       <div class="class-layout">
        <div class="class-content">
         <div class="class-stories">{''.join(copies)}</div>
         <div class="class-picks" role="group" aria-label="অনুশীলন বেছে নিন" data-select hidden>{''.join(choices)}</div>
        </div>
        <div class="class-stack">{''.join(photos)}</div>
       </div>
      </div>
     </div>
    </section>'''

def teaching(animated=False):
    steps=groups(home[6])
    intro='''<section class="wrap why" id="about"><div class="why-picture"><img src="assets/conversation.webp" loading="lazy" alt="শিক্ষকের সঙ্গে শিশুদের কথোপকথন"><span class="photo-note">'''+ico('cap')+'''Excel with TestPrep</span></div><div><h2 lang="bn">শেখা হোক বাস্তব জীবনের দক্ষতায়</h2><p>আমরা চাই শিক্ষার্থীরা প্রশ্ন করুক, ভুল থেকে শিখুক এবং শেখা বিষয়গুলো দৈনন্দিন জীবনে ব্যবহার করুক।</p><div class="why-features">'''+''.join('<span>'+ico('check')+esc(k.split('. ',1)[1])+'</span>' for k,v in why)+'''</div><a class="text-link" href="about-us/index.html">About TestPrep Center '''+ico('right')+'''</a></div></section>
    '''
    if animated: return intro+teachingShowcase(steps)
    return intro+'''<section class="method fixed-paper" id="learning"><div class="wrap"><div class="center"><h2 lang="bn">বুঝে শেখা, অনুশীলন ও বাস্তবে প্রয়োগ</h2></div><div class="steps">'''+''.join(f'<div><span>{ico(ic)}</span><h3>{k.split("— ")[-1]}</h3><p>{v[0]}</p></div>' for (k,v),ic in zip(steps,['pages','chat','pencil','users','award']))+'''</div>
    <div class="lesson-row"><div class="lesson-lead"><h2>Inside Our Classes</h2><p lang="bn">একটি বিষয় বেছে নিন। প্রশ্নের উত্তর দিয়ে মিলিয়ে দেখুন।</p></div><div id="lesson-list"></div></div></div></section>'''
def teacher():
    return f'''<section id="teachers" class="mentor j-section" aria-labelledby="mentor-title">
      <div class="wrap j-width">
        <div class="center"><h2 id="mentor-title" lang="bn">সঠিক দিকনির্দেশনায় এগিয়ে যাক শেখার যাত্রা</h2></div>
        <article class="j-pair" data-float>
          <div class="j-art">
            <div class="j-frame"><div class="j-image" role="img" aria-label="শিক্ষক দুই শিক্ষার্থীর সঙ্গে বই পড়ছেন"></div></div>
            <div class="j-badge">{ico('users')}<span>প্রতি ব্যাচে<strong>সর্বোচ্চ ১০ জন</strong></span></div>
          </div>
          <div class="j-copy">
            <h3 lang="en">Sharif Russel</h3><strong lang="en">English Intensive Care Program</strong>
            <p>ইংরেজিতে কথা বলার সময় কোন শব্দটি বেছে নেব, বাক্যটি কীভাবে সাজাব? ছোট ব্যাচে শরীফ স্যার প্রত্যেকের কথা শোনেন। কথোপকথন ও ব্যাকরণের পাশাপাশি তিনি Spelling Bee ও English Olympiad-এর প্রস্তুতিতেও সাহায্য করেন।</p>
            <ul class="j-support">
              <li>{ico("pages")}<span><b>সপ্তাহে ৬ দিন</b> মিনি লেসন ও শিক্ষকের সহায়তা</span></li>
              <li>{ico("calendar")}<span><b>প্রতি ১৫ দিনে</b> অভিভাবকদের সঙ্গে অগ্রগতি নিয়ে আলোচনা</span></li>
            </ul>
            <div class="j-actions"><button class="button primary" data-profile>View Teacher Profile {ico("right")}</button>
            <a href="{url(courses[2])}" class="text-link">কোর্সের বিস্তারিত {ico("right")}</a></div>
          </div>
        </article>
      </div>
    </section>'''

def outcomes():
    ideas=[
      ('chat','English','Conversation','বন্ধুকে প্রশ্ন করি','বইয়ের ছবি দেখে বন্ধুকে তার প্রিয় ফলের কথা জিজ্ঞেস করো। এবার পালা বদলে নিজের পছন্দের কথা বলো।',
       'What’s your favourite fruit?', 'My favourite fruit is mango. I like it because it’s sweet.',
       'ছবির বই নিয়ে দুজন শিক্ষার্থী কথা বলছে'),
      ('cube','Maths','Problem Solving','রঙিন ব্লকে ভাগ শিখি','১২টি ব্লক তিন বন্ধুর মধ্যে সমান করে ভাগ করো। একজন কতটি পাবে? এবার গুনে দেখো, সব মিলিয়ে ১২টি হয় কি না।',
       '12 ÷ 3 = ?', 'প্রত্যেকে ৪টি করে ব্লক পাবে। তিনটি দলে ৪টি করে রাখলে ৪ + ৪ + ৪ = ১২।',
       'একটি শিশু রঙিন ব্লক দিয়ে ঘর বানাচ্ছে'),
      ('award','Life Skills','Presentation','নিজের আঁকা ছবি নিয়ে বলি','ছবিটা সবাইকে দেখাও। কী এঁকেছ, কোন রং ব্যবহার করেছ আর ছবির কোন অংশটি তোমার সবচেয়ে ভালো লাগে, তিনটি বাক্যে বলো।',
       'Let me tell you about my picture.', 'I drew a house. I used red for the roof. My favourite part is the big green tree.',
       'একজন শিক্ষার্থী নিজের আঁকা বাড়ি ও গাছের ছবি দেখাচ্ছে')]
    panels=[]; tabs=[]
    for i,((symbol,label,title,heading,task,example,answer,alt),(k,v)) in enumerate(zip(ideas,groups(home[12]))):
        tabs.append(f'<button aria-controls="outcome-{i}" lang="en"><span>{ico(symbol)}</span>{label}</button>')
        skills=listHtml([t[2:] for t in v if t.startswith('- ')])
        extra='<small class="j-soon" lang="en">Kids Mathematics · Coming Soon</small>' if i==1 else ''
        panels.append(f'''<article data-panel="{i}" class="method-page" id="outcome-{i}">
          <div class="method-text"><h3 lang="en">{title}</h3><h4>{heading}</h4>
            <p>{task}</p><blockquote><strong lang="en">{example}</strong></blockquote>
            <button class="text-link" data-example>{'সমাধান' if i==1 else 'নমুনা উত্তর'} দেখুন {ico('right')}</button>{extra}
            <template><h2 id="dialog-title" lang="en">{example}</h2>
              <p class="j-answer" lang="{'bn' if i==1 else 'en'}">{answer}</p><h3 lang="en">{esc(k)}</h3>{skills}{extra}
            </template>
          </div><div class="method-print" role="img" aria-label="{alt}"></div>
        </article>''')
    return f'''<section id="outcomes" class="workshop fixed-paper" aria-labelledby="outcomes-title">
      <div class="wrap"><div class="center"><h2 lang="bn" id="outcomes-title">দক্ষতা বাড়ুক ধাপে ধাপে</h2>
        <p>ক্লাসে শেখা বিষয়গুলো ঘরে চর্চা করতে এই তিনটি ছোট কাজ করে দেখুন।</p></div>
        <div class="flow-track"><div class="flow-pin">
          <div class="method-line" role="group" aria-label="দক্ষতা বেছে নিন" data-select hidden>{''.join(tabs)}</div>
          <div class="method-stack">{''.join(panels)}</div>
        </div></div>
      </div>
    </section>'''

def voices():
    return f'''<section id="voices" class="j-section" aria-labelledby="voices-title">
      <div class="wrap j-width j-pair" data-float>
        <div class="j-copy">
          <h2 lang="bn" id="voices-title">শিক্ষার্থী ও অভিভাবকদের অভিজ্ঞতা</h2>
          <p>প্রথমবার ইংরেজিতে প্রশ্ন করা কিংবা নিজের মতো করে গল্প বলা, কোন মুহূর্তটি আপনার মনে আছে?</p>
          <div class="j-switch" role="group" aria-label="কার অভিজ্ঞতা জানাবেন">
            <button aria-pressed="true" aria-controls="prompt-0">শিক্ষার্থী</button>
            <button aria-pressed="false" aria-controls="prompt-1">অভিভাবক</button>
          </div>
          <div class="j-prompts" aria-live="polite">
            <p id="prompt-0">ক্লাসের কোন কাজটি করে সবচেয়ে মজা পেয়েছ? আগে কঠিন লাগত, এখন নিজে করতে পারো এমন একটি কাজের কথা বলো।</p>
            <p id="prompt-1" hidden>বাসায় কখন আপনার সন্তান নিজে থেকে ইংরেজি বলে? একটি উদাহরণ দিন। আর কোথায় শিক্ষকের সহায়তা দরকার?</p>
          </div>
          <button class="button primary" data-feedback>{ico("pencil")} মতামত লিখুন</button>
        </div>
        <div class="j-art">
          <div class="j-frame"><div class="j-image" role="img" aria-label="মা ও ছেলে একসঙ্গে ট্যাবলেটে পাঠ দেখছেন"></div></div>
          <span class="j-badge" aria-hidden="true">{ico('chat')}</span>
        </div>
      </div>
    </section>'''

def admissionPath():
    steps=[
      ('বয়স, শেখার লক্ষ্য ও সময় মিলিয়ে দেখুন। একই সঙ্গে কয়েকটি কোর্সের মেয়াদ আর ফি তুলনা করতে পারেন।','কোর্স তুলনা করুন','data-compare'),
      ('শিক্ষার্থী এখন কী কী পারে আর কোথায় সাহায্য দরকার, আমাদের জানান। পরের ব্যাচের সময় জেনে নিন।','প্রশ্ন করুন','data-admission="contact"'),
      ('Kids Spoken English, IELTS Speaking বা IELTS Writing বেছে নিয়ে ফ্রি ডেমোর সময় জানতে অনুরোধ পাঠান।','ফ্রি ডেমোর অনুরোধ করুন','data-admission="demo"'),
      ('পছন্দের ব্যাচে আসন আছে কি না জেনে নিন। কোর্স ফি ও পরিশোধের নিয়ম বুঝে টিমের সহায়তায় ভর্তি সম্পন্ন করুন।','ভর্তি নিয়ে কথা বলুন','data-admission="join"'),
      ('প্রথম ক্লাসের সময় লিখে রাখুন। এর মধ্যেই ছবির সাহায্যে একটি নতুন ইংরেজি শব্দ শিখে নিন।','অনুশীলন শুরু করুন','data-lesson="0"')]
    route=[];nav=[]
    for i,((k,v),(body,action,attr)) in enumerate(zip(groups(home[14]),steps),1):
        name=k.split('— ')[-1]
        route.append(f'''<li id="admission-{i}"><span class="j-node" aria-hidden="true">0{i}</span>
          <div class="j-step"><h3 lang="en">{name}</h3><p>{body}</p>
          <button class="text-link" {attr}>{action} {ico("right")}</button></div></li>''')
        nav.append(f'<a href="index.html#admission-{i}" aria-label="{name}"></a>')
    return f'''<section id="admission" class="fixed-paper j-section" aria-labelledby="admit-title">
       <div class="wrap j-width j-road">
         <div class="j-guide"><h2 lang="bn" id="admit-title">সহজ কয়েকটি ধাপে শুরু করুন</h2>
           <div class="j-art" aria-hidden="true"><div class="j-frame"><div class="j-image"></div></div></div>
           <div role="navigation" class="j-waypoints" aria-label="ভর্তির পাঁচটি ধাপ"><strong aria-hidden="true"><b>01</b> / 05</strong>{''.join(nav)}</div>
         </div>
         <ol>{''.join(route)}</ol>
       </div>
    </section>'''

def process():
    return '''<section class="how"><div class="wrap"><div class="center"><h2 lang="bn">সহজ কয়েকটি ধাপে শুরু করুন</h2></div><div class="steps admission-steps">'''+''.join(f'<div><span>{ico(ic)}</span><h3>{k.split("— ")[-1]}</h3><p>{v[0]}</p></div>' for (k,v),ic in zip(groups(home[14]),['pages','phone','play','check','cap']))+'''</div></div></section>'''
def questions():
    return '''<section id="faq" class="wrap faq"><div><h2 lang="bn">আপনার প্রশ্ন, আমাদের উত্তর</h2><p>আরও কিছু জানতে চান?</p><a class="text-link" href="https://wa.me/8801786558855" target="_blank" rel="noopener">'''+ico('whatsapp')+'''Ask Us on WhatsApp</a></div><div><div class="faq-tabs" role="group" aria-label="FAQ categories">'''+''.join(f'<button aria-pressed="{str(i==0).lower()}" data-faq="{i}">{n}</button>' for i,n in enumerate(['Kids','Intensive Care','IELTS','Admission']))+'''</div><div id="faq-list"></div></div></section>'''
def banner():
    return '''<section id="contact" class="wrap contact"><div class="banner-picture"><img alt="" src="assets/banner.webp" loading="lazy" width="1254" height="564"></div><div class="banner-copy"><h2 lang="bn">শেখার যাত্রা শুরু হোক আজই</h2><p lang="bn">কোন কোর্সটি মানাবে বুঝতে পারছেন না? শেখার লক্ষ্য নিয়ে কথা বলুন অথবা ফ্রি ডেমোর সময় জেনে নিন।</p><div class="banner-actions"><button data-admission="demo" class="button ivory">Book a Free Demo</button><a class="button ghost" href="tel:+8801786558855">'''+ico('phone')+'''Talk to Our Team</a></div></div></section>'''
def community(expanded=False):
    networks=[('facebook','TPC Kids','https://www.facebook.com/groups/tpckids'),('facebook','TestPrep Center','https://www.facebook.com/TestPrepCenter.BD/'),('video','YouTube','https://www.youtube.com/results?search_query=TestPrep+Center'),('whatsapp','WhatsApp','https://wa.me/8801786558855')]
    title='<h2 lang="bn">শেখা চলুক, সংযুক্ত থাকুন</h2>'
    if not expanded:
        return '<section class="wrap community"><div>'+title+'</div><div class="socials">'+''.join(f'<a href="{link}" target="_blank" rel="noopener">{ico(symbol)}{label}</a>' for symbol,label,link in networks)+'</div></section>'
    labels=['শিশুদের ইংরেজি চর্চা ও ক্লাসের খবর','স্পোকেন ইংলিশ ও IELTS কোর্সের খবর','TestPrep Center-এর ভিডিও খুঁজুন','ব্যাচ ও ভর্তি নিয়ে সরাসরি কথা বলুন']
    tiles=''.join(f'<li><a href="{link}" target="_blank" rel="noopener">{ico(symbol)}<span><strong lang="en">{label}</strong>{hint}</span>{ico("right")}</a></li>' for (symbol,label,link),hint in zip(networks,labels))
    return f'<section class="j-section j-social wrap j-width"><div class="center">{title}</div><ul>{tiles}</ul></section>'
def shell(route,body,title,desc='',active=''):
    base='../'*len(route.split('/')) if route else './'
    preload='<link rel="preload" as="image" href="assets/courses/kids.webp"><link rel="preload" as="font" type="font/woff" href="assets/fonts/Nunito_700Bold.woff" crossorigin>' if not route else ''
    heroStyles='<link rel="stylesheet" href="hero.css"><link rel="stylesheet" href="deck.css"><link rel="stylesheet" href="teaching.css">' if not route else ''
    deckScript='<script defer src="deck.js"></script><script defer src="teaching.js"></script>' if not route else ''
    if route in ('','teachers'):
        heroStyles+='<link rel="stylesheet" href="journey.css">'
        deckScript+='<script defer src="journey.js"></script>'
    target=root/route/'index.html'
    file(target,f'''<!doctype html>
<html lang="bn"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<base href="{base}"><title>{esc(title)}</title>
<meta name="theme-color" content="#fff5f2"><meta name="description" content="{esc(desc or title)}">
<link rel="icon" href="assets/mark.svg">{preload}
<link rel="preload" as="font" type="font/woff" href="assets/fonts/BengaliDisplay.woff" crossorigin>
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="brand.css">{heroStyles}
<script defer src="content.js"></script><script defer src="main.js"></script>{deckScript}<script defer src="smooth.js"></script>
</head><body id="home" class="{'interior' if route else 'front'}" data-route="{route}">
<a class="skip" href="{route+'/' if route else ''}index.html#main">Skip to content</a>
<main id="main">{body}</main>
<dialog id="detail" aria-labelledby="dialog-title"><button class="round close" aria-label="Close dialog">{ico('x')}</button><div class="dialog-content"></div></dialog></body></html>''')
def seo_meta(i):
    return tuple(re.search(k+r':\s*([^\n]+)',seo[i]).group(1) for k in ('SEO Title','Meta Description'))
def begin(title,sub=''):
    return f'<div class="page-head fixed-paper"><div class="wrap"><h1 lang="{"bn" if re.search("[অ-৯]",title) else "en"}">{title}</h1>'+('<p>'+sub+'</p>' if sub else '')+'</div></div>'
def coursePage(c,idx):
    part=c['part'];sectionsRaw=sections(part)
    choose={3:[2,3,4,5,6,7],4:[2,3,4,5,6,7],5:[2,3,4,5,6,7,8,9],6:[2,3,4],7:[2,3,4],8:[2,3,4]}[part]
    records=[]
    titles=re.findall('(?m)^## SECTION [0-9]+: (.*)$',parts[part])
    for s in choose:
        chunk=sectionsRaw[s]
        heading=titles[s-1].title().replace('Ielts','IELTS')
        groupsIn=groups(chunk)
        if (part==3 and s==4) or (part in (4,5,6,7,8) and s==3):
            for q,body in groupsIn:
                records.append((re.sub('^(MODULE [0-9]+: |[0-9]+[.] )','',q),paragraphs(body)))
            continue
        block=paragraphs(entries(chunk.split('### ')[0]))
        for k,body in groupsIn:block+='<h4>'+esc(k)+'</h4>'+paragraphs(body)
        if block:records.append((heading,block))
    fee='৳'+c['fee'] if c['fee'] else 'ফি জানতে যোগাযোগ করুন'
    facts=(f'<span>{ico("clock")}{c["months"]} মাস</span><span>{ico("pages")}{c["count"]}</span>' if c['months'] else '')+f'<strong>{fee}</strong>'
    top=f'''<section class="course-top fixed-paper"><div class="wrap"><div><a class="course-back" href="courses/index.html">Our Courses {ico('right')}</a><h1 lang="en">{c['title']}</h1><h3>{c['subtitle']}</h3><p>{c['intro']}</p><div class="chapter-actions">{buttons(c)}<a class="button secondary" href="{url(c)}#curriculum">View Curriculum</a></div></div><div class="top-portrait tilt"><img src="assets/{c['id']}.webp" alt=""><img src="assets/{c['id']}-icon.webp" alt=""></div></div></section>'''
    heading='Course Curriculum' if c['fee'] else 'Proposed Curriculum'
    middle=f'''<section class="wrap course-main" id="curriculum"><div><h2>{heading}</h2>{accordion(records)}</div>
     <aside><img alt="" src="assets/{c['id']}-icon.webp"><h3>Course Information</h3><div class="facts">{facts}</div><p class="schedule">{ico('calendar')}{c["schedule"]}</p>{listHtml(c['topics'])}{buttons(c)}<a class="text-link" href="tel:+8801786558855">{ico('phone')}01786 558855</a></aside></section>'''
    shell('courses/'+c['slug'],top+middle+community(),*seo_meta(idx+2),active='courses')
for idx,c in enumerate(courses):coursePage(c,idx)
def heroSection():
    template=(src/'hero.html').read_text(encoding='utf8')
    info=json.loads((src/'hero-data.json').read_text(encoding='utf8'))
    symbols=(src/'hero-icons.svg').read_text(encoding='utf8').split('>',1)[1].rsplit('</svg>',1)[0].strip()
    template=template.replace('{{symbols}}',symbols)
    layers={k:[] for k in ['categories','names','descriptions','pictures','orbit','facts','skills']}
    stroke='<svg viewBox="0 0 310 21" aria-hidden="true"><path d="M4 12Q132 -10 305 14Q313 16 306 18Q152 2 5 20C-1 21-1 14 4 12Z" fill="url(#sunny)"/></svg>'
    def glyph(name):
        assert f'id="spot-{name}"' in symbols
        return f'<svg class="spot-glyph" aria-hidden="true" viewBox="0 0 32 32"><use href="#spot-{name}"/></svg>'
    def fact(symbol,label,value):
        return f'<div>{glyph(symbol)}<div><dt>{label}</dt><dd>{esc(value)}</dd></div></div>'
    for i,c in enumerate(courses):
        key=c['id']
        entry=info[key]
        top,accent=map(esc,entry['lines'])
        assert top+' '+accent==esc(c['title'])
        flag=f' data-feature="{key}" aria-hidden="{"true" if i else "false"}"'
        layers['categories'].append(f'<span{flag}>{ico("cap")}{esc(entry["category"])}</span>')
        layers['names'].append(f'<span{flag}><span>{top}</span> <em>{accent}{stroke}</em></span>')
        layers['descriptions'].append(f'<p{flag}>{esc(entry["description"])}</p>')
        art=f'assets/courses/{key}.webp'
        assert (root/art).is_file()
        priority=' fetchpriority="high"' if not i else ' decoding="async"'
        layers['pictures'].append(f'<div data-slide="{key}" class="spot-art{" on" if not i else ""}" aria-hidden="{"true" if i else "false"}"><img src="{art}" width="885" height="887" alt="{esc(c["title"])}"{priority}></div>')
        position={0:"current",1:"next",len(courses)-1:"previous"}.get(i,'out')
        layers['orbit'].append(f'<button type="button" data-thumb="{key}" data-place="{position}" tabindex="-1" aria-label="{esc(c["title"])}" aria-controls="headline"><span><img alt="" src="{art}" width="885" height="887"></span><i aria-hidden="true"></i></button>')
        if c['fee']:
            middle=('মোট ক্লাস',c['count'].split(' · ')[0])
            if key=='care': middle=('প্রতি ব্যাচে','সর্বোচ্চ ১০ জন')
            if key=='writing': middle=('প্রতি সপ্তাহে','৩–৪টি ক্লাস')
            details=fact('cal','কোর্সের মেয়াদ',c['months']+' মাস')+fact('group',*middle)+fact('fee','কোর্স ফি','৳'+c['fee'])
            layers['facts'].append(f'<dl{flag}>{details}</dl>')
        elif key=='math':
            layers['facts'].append(f'<div{flag} class="spot-enquiry" lang="en">{glyph("cal")}<strong style="font:700 1.25em/1.2 var(--spot-face);color:var(--red)">Coming Soon</strong></div>')
        else:
            layers['facts'].append(f'<div{flag} class="spot-enquiry">{glyph("cal")}<span>কোর্সের মেয়াদ, ক্লাস সংখ্যা ও ফি</span><button type="button" data-id="{key}" data-admission="enroll">জেনে নিন {ico("right")}</button></div>')
        topics=[]
        for n,(symbol,words) in enumerate(entry['skills']):
            label=esc(words).replace('|','<br>')
            topics.append(f'<li style="--n:{n}">{glyph(symbol)}<span>{label}</span></li>')
        skillTitle='প্রস্তাবিত পাঠ্যসূচি' if key in ['general','math'] else 'কোর্সে যা শিখবেন'
        if key=='kids': skillTitle='কোর্সে যা শিখবে'
        if key=='care': skillTitle='কোর্সে যা থাকছে'
        layers['skills'].append(f'<div{flag}><p>{skillTitle}</p><ul lang="en">{"".join(topics)}</ul></div>')
    for name,blocks in layers.items():
        template=template.replace('{{'+name+'}}',''.join(blocks))
    return template
shell('',heroSection()+programSection(stack=True)+teaching(animated=True)+story()+teacher()+outcomes()+voices()+admissionPath()+questions()+banner()+community(True),*seo_meta(1))
shell('courses',programSection()+story()+questions()+banner()+community(),'Our Courses | TestPrep Center',active='courses')
abu=sections(9)
about=begin('Empowering Learners.<br>Building Confidence.',entries(abu[1])[2])+'<section class="wrap mission"><div><h2 lang="bn">শেখার উদ্দেশ্য</h2>'+paragraphs(entries(abu[2]))+'</div><div><h2 lang="bn">আমাদের স্বপ্ন</h2>'+paragraphs(entries(abu[3]))+'</div></section><section class="wrap values"><div><h2>Our Core Values</h2>'+accordion([(k,paragraphs(v)) for k,v in groups(abu[4])])+'</div><div><h2>Why TestPrep?</h2>'+accordion([(k.split(". ",1)[-1],paragraphs(v)) for k,v in why])+'</div></section>'
shell('about-us',about+teaching()+banner()+community(),*seo_meta(8),active='about-us')
shell('teachers',begin('Guiding Learners Towards Better Skills')+teacher()+teaching()+community(),'Our Teachers | TestPrep Center',active='teachers')
shell('faq',questions()+process()+banner()+community(),'FAQ | TestPrep Center',active='faq')
for key,label,title in [('contact','Contact TestPrep Center','আমরা আপনার প্রশ্নের উত্তর দিতে প্রস্তুত'),('demo-class','Book Your Free Demo Class','ভর্তির আগে ক্লাস করে দেখুন')]:
    body=begin(title)+f'<section class="wrap standalone-form"><div><h2>{"Book a Free Demo" if key=="demo-class" else "Send Us a Message"}</h2><div id="form-host" data-type="{"demo" if key=="demo-class" else "contact"}"></div></div><aside><img alt="" src="assets/{"kids" if key=="demo-class" else "general"}-icon.webp"><h3>TestPrep Center</h3><a href="tel:+8801786558855">{ico("phone")} 01786 558855</a><a href="https://wa.me/8801786558855">{ico("whatsapp")} Chat on WhatsApp</a></aside></section>'
    shell(key,body+community(),*(seo_meta(9) if key=='contact' else [label+' | TestPrep Center']),active=key)
