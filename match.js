const india=/\b(india|ind|hyderabad|bengaluru|bangalore|gurugram|gurgaon|noida|delhi|mumbai|pune|chennai|kochi|ahmedabad|kolkata|jaipur|indore|trivandrum|coimbatore|mysore|chandigarh|visakhapatnam)\b/i
export function match(j,f){
 if(f.kind==='drive'&&!/\b(off[ -]?campus|(?:hiring|recruitment|virtual|campus|placement|career|graduate) drive|walk[ -]?in)\b/i.test(j.role))return false
 if(f.kind==='reports'&&!j.source?.startsWith('reports:'))return false
 const remote=/\bremote\b/i.test(j.location+' '+j.role)
 const loc=j.location.toLowerCase().replaceAll('bangalore','bengaluru')
 if(f.location==='India'&&!india.test(loc))return false
 if(f.location==='India or remote'&&!india.test(loc)&&!remote)return false
 if(f.location==='Remote'&&!remote)return false
 if(!['Worldwide','India','India or remote','Remote'].includes(f.location)&&!loc.includes(f.location.toLowerCase().replaceAll('bangalore','bengaluru')))return false
 if(f.company&&f.company!==j.company)return false
 const hay=(j.role+' '+j.company+' '+j.skills.join(' ')).toLowerCase()
 if(f.query&&!f.query.toLowerCase().split(',').some(q=>q.trim()&&q.trim().split(/\s+/).every(s=>hay.includes(s))))return false
 if(f.level==='all')return true
 if(j.years.length){
   if(f.level==='5+')return j.years[0]>=5
   return j.years[0]<=Number(f.level)&&j.years[1]>=Number(f.level)
 }
 if(f.strict||j.estimate==null)return false
 return j.estimate===(f.level==='0'?0:f.level==='5+'?2:1)
}
