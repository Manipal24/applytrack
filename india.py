"""Recent public India hiring reports. Never mirror article bodies."""
import re,html,datetime as dt,urllib.request,xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit
sites={'foc':'www.fresheroffcampus.com','hunt':'freshershunt.in','jobs4u':'www.offcampusjobs4u.com','j4f':'job4freshers.co.in'}
def reports(key):
    host=sites[key]
    with urllib.request.urlopen(urllib.request.Request('https://'+host+'/feed/',headers={'User-Agent':'ApplyTrack RSS reader/1.0'}),timeout=15) as r:
        items=ET.fromstring(r.read(4000000)).findall('./channel/item')
    if not items:raise ValueError('Missing RSS')
    today=dt.datetime.now(dt.timezone.utc).date()
    for it in items:
        title=html.unescape(it.findtext('title','')).strip()
        url=it.findtext('link','')
        if urlsplit(url).netloc not in (host,host.removeprefix('www.')) or not url.startswith('https://'):continue
        try:date=parsedate_to_datetime(it.findtext('pubDate')).date()
        except (ValueError,TypeError):continue
        if not 0<=(today-date).days<14:continue
        m=re.match(r'^(.{2,42}?)\s+(?:off[- ]campus|virtual drive|walk[- ]?in|hiring|recruitment|internship|campus drive|careers|graduate trainee|job openings)\b',title,re.I)
        if not m:continue
        name=m[1].strip()
        if re.search(r'\b(?:exam|admit card|result|syllabus|previous paper|govt|police)\b',title,re.I):continue
        for company in 'TCS Infosys Wipro Accenture Cognizant Capgemini HCLTech'.split():
            if re.match(company+r'\b',name,re.I):name=company
        cities=re.findall(r'\b(?:Hyderabad|Bangalore|Bengaluru|Noida|Pune|Mumbai|Chennai|Kolkata|Gurgaon|Gurugram|Delhi|Coimbatore|Kochi|Remote|Jaipur|Indore|Ahmedabad)\b',title,re.I)
        yield name,title,', '.join(dict.fromkeys(cities+['India'])),url,'',date.isoformat()
