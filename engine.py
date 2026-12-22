import hashlib,json,datetime,collections,concurrent.futures as cf,re,math
from pathlib import Path
from functools import lru_cache
skills='Python Java JavaScript React TypeScript Angular Node.js Go C++ C# PHP Ruby SQL Scala Rust AWS Azure GCP Docker Kubernetes Spark Kafka Snowflake Tableau Excel PowerBI Salesforce SAP Linux Android iOS Swift Kotlin Django Spring Selenium Cypress Figma UX Design Marketing Finance Accounting Recruiting Sales Support Operations Security Analytics AI NLP ML LLM DevOps'.split()
rx=re.compile(r'(?<![\w+#])('+'|'.join(map(re.escape,skills))+r'|Golang|ReactJS|Power BI|Machine Learning|K8s)(?![\w+#])',re.I)
exp=re.compile(r'(?<![\d.])(\d{1,2})(?:\s*(?:to|[-–—])\s*(\d{1,2}))?\s*(\+)?\s*(?:years?|yrs?)\b(?:\s+of)?(?:\s+[\w-]+){0,5}\s+(?:experience|expertise)\b',re.I)
junior=re.compile(r'\b(intern(ship)?s?|graduate trainee|new grad(uate)?|fresher[s]?|entry.level|apprentice|campus hire|university grad(uate)?|early career)\b',re.I)
def years(t,d):
    if junior.search(t):return [0,1]
    x=exp.search(t+' '+d)
    if x:return [int(x[1]),int(x[2] or 99)]
    if re.search(r'\b(no (prior )?experience (required|necessary)|freshers (can apply|welcome))\b',d,re.I):return [0,1]
    return []
def tokens(t):
    return set(re.findall('[a-z][a-z+#]{1,}',t.lower()))
def classify(data):
    # Multinomial Naive Bayes trained on titles with explicit experience requirements.
    counts=[collections.Counter() for i in range(3)]
    train=[0]*3
    for j in data:
        if j['years']:
            n=j['years'][0]
            c=0 if n==0 else 1 if n<5 else 2
            counts[c].update(tokens(j['role']));train[c]+=1
    size=len(set().union(*counts))
    totals=[c.total()+size for c in counts]
    for j in data:
        j.pop('estimate',None)
        if j['years'] or min(train)<20:continue
        known=[w for w in tokens(j['role']) if sum(c[w] for c in counts)>=5]
        if not known:continue
        scores=[sum(math.log((c[w]+1)/total) for w in known) for c,total in zip(counts,totals)]
        best=max(scores)
        if 1/sum(math.exp(x-best) for x in scores)>=.72:j['estimate']=scores.index(best)
    return train
def normalize(pair,item,now):
    name,t,l,url,d,date=item
    if not t or not url.startswith('https://'):return
    k,s=pair
    if name==s:name={'openai':'OpenAI','cred':'CRED','paytm':'Paytm','razorpaysoftwareprivatelimited':'Razorpay','posthog':'PostHog','elevenlabs':'ElevenLabs'}.get(s,name.capitalize())
    keywords=list(dict.fromkeys(w.lower() for w in rx.findall(t+' '+d)))[:20]
    return dict(id=hashlib.sha256(url.encode()).hexdigest()[:22],company=name,role=t[:180],location=l[:140],url=url,skills=keywords,years=years(t,d),date=date,seen=now,source=k+':'+s)
def update(sources,download):
    file=Path('jobs.json')
    old=json.loads(file.read_text()) if file.exists() else {}
    cache=collections.defaultdict(list)
    for j in old.get('jobs',[]):cache[j['source']].append(j)
    now=int(datetime.datetime.now(datetime.timezone.utc).timestamp())
    jobs={};errors=[];ok=[]
    with cf.ThreadPoolExecutor(6) as pool:
        tasks={pool.submit(download,p):p for p in sources}
        for task in cf.as_completed(tasks):
            p=tasks[task];key=':'.join(p)
            prior={j['id']:j for j in cache[key]}
            try:
                batch=[normalize(p,x,now) for x in task.result()]
                batch=[j for j in batch if j]
                if p[0]=='reports':
                    fresh={j['id'] for j in batch}
                    cutoff=(datetime.datetime.now(datetime.timezone.utc).date()-datetime.timedelta(days=13)).isoformat()
                    batch.extend(j for j in prior.values() if j['id'] not in fresh and j['date']>=cutoff)
                elif not batch and prior:raise ValueError('Empty response')
                ok.append(key)
            except Exception as e:
                print('Unavailable',key,type(e).__name__)
                errors.append(key)
                batch=prior.values()
            for j in batch:
                if p[0]=='reports' and j['id'] in prior and j['date']>prior[j['id']]['date'] and j['role']!=prior[j['id']]['role']:j['seen']=now
                elif j['id'] in prior:j['seen']=prior[j['id']]['seen']
                elif not prior and old and key not in old.get('ok',[]):j['seen']=min(x['seen'] for x in old['jobs']) if old['jobs'] else now
                jobs[j['id']]=j
    if not ok or not jobs:raise RuntimeError('No listings fetched')
    rows=sorted(jobs.values(),key=lambda j:(-j['seen'],j['company'],j['id']))
    train=classify(rows)
    print('Sources',len(ok),'Jobs',len(rows),'Training',train,'Estimates',sum('estimate' in j for j in rows))
    file.write_text(json.dumps(dict(time=now,ok=sorted(ok),errors=sorted(errors),training=train,jobs=rows),ensure_ascii=False,separators=(',',':')))
