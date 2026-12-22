const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const api = (...args) => JSON.parse(execFileSync('gh', ['api', ...args], {maxBuffer: 16777216}))
const repos = api('--paginate','--slurp','users/Rnggadhrmp/repos?type=owner&per_page=100').flat().filter(r => !r.private)
const query = '{user(login:"Rnggadhrmp"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}'
const cal = api('graphql','-f','query='+query).data.user.contributionsCollection.contributionCalendar
const today = new Date().toISOString().slice(0,10)
const days = cal.weeks.flatMap(w=>w.contributionDays).filter(d=>d.date<=today).reverse()
if (days[0]?.date===today && !days[0].contributionCount) days.shift()
let streak = 0
for (const day of days) {
  if (!day.contributionCount) break
  streak++
}
const counts = new Map()
for (const r of repos) if (!r.fork && r.language) counts.set(r.language,(counts.get(r.language)||0)+1)
const languages = [...counts].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([name])=>name).join('  ·  ').replaceAll('&','&amp;').replaceAll('<','&lt;')
const metrics = [[cal.totalContributions,'Contributions · year'],[repos.length,'Public repos'],[streak,'Day streak · UTC'],[languages,'Top languages by repo']]
for (const mobile of [false,true]) {
  const width = mobile ? 400 : 960, height = mobile ? 208 : 132
  const split = mobile && languages.length > 22
  const cells = metrics.map(([value,label],i)=>{
    const x = mobile ? 100+200*(i%2) : [124,334,540,800][i]
    if (split && i === 3) {
      const names = languages.split('  ·  ')
      const last = names.pop()
      value = '<tspan x="0" dy="-10">' + names.join(' · ') + '</tspan><tspan x="0" dy="19">' + last + '</tspan>'
    }
    const y = mobile ? 44+100*Math.floor(i/2) : 60
    return `<g transform="translate(${x} ${y})"><text font-size="${i===3?(mobile?15:21):mobile?30:38}" font-weight="bold" fill="${i%2?'#89e3de':'#c7bbff'}">${value}</text><text y="29" font-size="${mobile?15:18}" fill="#e2e5f3">${label}</text></g>`
  }).join('')
  fs.writeFileSync('dist/'+(mobile?'activity-mobile':'activity')+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="18" fill="#171a25"/><g font-family="Arial,sans-serif" text-anchor="middle">${cells}</g></svg>`)
}
