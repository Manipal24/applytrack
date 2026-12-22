"""Monitor public career boards. Never import user files or credentials."""
import urllib.request, json, re, html, hashlib, datetime as dt, concurrent.futures as cf
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
def clean(s):
    return re.sub(r'\s+',' ',re.sub('<[^>]*>',' ',html.unescape(str(s or '')))).strip()
def fetch(url):
    req=urllib.request.Request(url,headers={'User-Agent':'ApplyTrack/1.0 public job board reader','Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=14) as res:
        return json.loads(res.read(45000000))
def sources():
    return list(dict.fromkeys((k,s) for line in Path('boards.txt').read_text().splitlines() if line.strip() and not line.startswith('#') for k,*rest in [line.split()] for s in rest))
def download(pair):
    k,s=pair
    if k=="reports":
        from india import reports
        return list(reports(s))
    assert re.fullmatch('[a-zA-Z0-9_-]+',s)
    out=[]
    def add(role,loc,url,desc='',date='',name=''):
        if not url or urlsplit(url).scheme!='https' or not role:return
        out.append((clean(name or s),clean(role),clean(loc),url,clean(desc),str(date or '')[:10]))
    if k=='greenhouse':
        for x in fetch(f'https://boards-api.greenhouse.io/v1/boards/{s}/jobs?content=true')['jobs']:
            add(x['title'],x['location']['name'],x['absolute_url'],x.get('content'),x.get('first_published'),x.get('company_name'))
    elif k=='lever':
        for x in fetch(f'https://api.lever.co/v0/postings/{s}?mode=json'):
            add(x['text'],x['categories'].get('location'),x['hostedUrl'],x.get('descriptionPlain','')+' '.join(t['content'] for t in x.get('lists',[])))
    elif k=='ashby':
        for x in fetch(f'https://api.ashbyhq.com/posting-api/job-board/{s}')['jobs']:
            if x.get('isListed',True):add(x['title'],x.get('location'),x['jobUrl'],x.get('descriptionPlain'),x.get('publishedAt'))
    elif k=='amazon' and s=='india':
        for offset in range(0,300,100):
            data=fetch(f'https://www.amazon.jobs/en/search.json?base_query=&loc_query=India&country=IND&offset={offset}&result_limit=100&sort=recent')
            for x in data['jobs']:
                if x.get('country_code')!='IND':continue
                try:posted=dt.datetime.strptime(x['posted_date'],'%B %d, %Y').date().isoformat()
                except (ValueError,KeyError,TypeError):posted=''
                add(x['title'],x['location']+', India','https://www.amazon.jobs'+x['job_path'],str(x.get('basic_qualifications') or '')+' '+str(x.get('description') or ''),posted,'Amazon')
            if len(data['jobs'])<100:break
    elif k=='smart':
        data=fetch(f'https://api.smartrecruiters.com/v1/companies/{s}/postings?limit=100')
        for x in data['content']:
            add(x['name'],x['location'].get('fullLocation'),'https://jobs.smartrecruiters.com/'+s+'/'+x['id'],date=x.get('releasedDate'),name=x['company']['name'])
    else:raise ValueError(k)
    return out
if __name__=='__main__':
    from engine import update
    update(sources(),download)
