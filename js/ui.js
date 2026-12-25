import {applyQueryParams, scenarioURL} from './share.js'
import {scorp, solo, quarterly, rental, w2vs1099, mortgageRefi, debtPayoff, scheduleC, strProfit, renovation} from './calculators.js'

const form = document.querySelector('form')
const calculate = {scorp,solo,quarterly,rental,w2vs1099,mortgageRefi,debtPayoff,scheduleC,strProfit,renovation}[form.dataset.model]
const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const compact = new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1})
const chart = document.querySelector('#chart')
const percentage = n => n.toFixed(2)+'%'

function format(key,n,result) {
  if (calculate===renovation) {
    if (key.startsWith('lowest')) return 'Contractor '+n
    if (/^(adjusted|comparable)[ABC]$/.test(key)) {
      const bid = result.bids[key.at(-1)]
      if (!bid) return '—'
      return money.format(key.startsWith('adjusted') ? bid.adjustedBid : bid.applesToApples)
    }
    if (key==='note') {
      const notes = []
      for (const [id,bid] of Object.entries(result.bids)) {
        if (bid.taxWarning) notes.push('Contractor '+id+' — '+bid.taxWarning+'.')
      }
      if (result.remainingVsTarget < 0) notes.push('Over budget by '+money.format(-result.remainingVsTarget)+'.')
      else if (result.reserveUsed > 0) notes.push('Contingency used: '+money.format(result.reserveUsed)+'.')
      return notes.join(' ')
    }
  }
  if (key==='note') return n
  if (key==='dscr') return n===null ? '— (no debt)' : n.toFixed(2)
  if (key==='breakEvenOccupancy' && n===null) return 'Cannot break even'
  if (key==='breakEvenOccupancy' && n>1) return 'Above 100%'
  if (n===null) return '—'
  if (['netMargin','capRate','cashOnCash','breakEvenOccupancy'].includes(key)) return percentage(n*100)
  if (key==='bookedNights' || key==='stays') return n.toFixed(2)
  if ((key==='reserve' && calculate===quarterly) || key==='recycled') return percentage(n)
  if (key==='breakEvenHourly') return money.format(n)+'/hr'
  if (key==='breakEvenMonths' && n<0) return 'No break-even'
  if (key.endsWith('FirstPaid')) return ['None','Credit Card A','Credit Card B','Auto Loan','Student Loan'][n]
  if (key.endsWith('Months') || key==='extraMonthsSaved') {
    if (calculate===debtPayoff && result[key.replace(/Months$/,'Unpaid')]) return '600+ months'
    return n+(n===1?' month':' months')
  }
  return money.format(n)
}

function bars(results, groups, names) {
  // Independent scales keep monthly amounts readable beside invested capital.
  return groups.map(([title,...keys])=>{
    const values = keys.map(key=>results[key])
    const max = Math.max(0,...values)
    const min = Math.min(0,...values)
    const scale = 100/(max-min || 1)
    return '<h3>'+title+'</h3>'+values.map((value,i)=>{
      const name = names[i]
      const start = (Math.min(0,value)-min)*scale
      return `<div class="legend">${name}<strong>${money.format(value)}</strong></div>
        <svg aria-hidden="true" width="100%" height="13">
        <rect width="100%" height="13" rx="4" fill="#edf2f4"/>
        <rect x="${start}%" width="${Math.abs(value)*scale}%" height="13" rx="4" fill="${['#078771','#5269be','#a9600c'][i]}"/>
        </svg>`
    }).join('')
  }).join('')
}

function curve(input) {
  if (!input.profit) return '<p>Enter positive profit to model a salary ratio.</p>'
  const ratio = input.salary/input.profit
  const values = Array.from({length:241},(_,i)=>{
    const profit = 60000+i*1000
    return scorp({...input,profit,salary:profit*ratio}).savings
  })
  const peak = Math.max(...values)
  const high = Math.max(0,peak)
  const low = Math.min(0,...values)
  const x = i => 56+i*1.45
  const y = n => 18+145*(high-n)/(high-low || 1)
  const point = i => x(i)+','+y(values[i])
  const best = values.indexOf(peak)
  const loss = values.findIndex((v,i)=>i>best && v<0 && values[i-1]>=0)
  return `<h3>Annual savings by business profit</h3>
    <p>Salary held at ${percentage(ratio*100)} of profit. Red indicates a loss.</p>
    <svg viewBox="0 0 425 194" role="img" aria-label="S-Corp savings from sixty to three hundred thousand dollars of profit">
    ${[high,(high+low)/2,low].map(n=>`<path d="M56 ${y(n)}h348" stroke="#dfe8e9"/><text x="49" y="${y(n)+4}" text-anchor="end">$${compact.format(n)}</text>`).join('')}
    <path d="M56 ${y(0)}h348" stroke="#607789" stroke-dasharray="4 4"/>
    <defs><clipPath id="loss"><rect y="${y(0)}" width="425" height="180"/></clipPath></defs>
    ${['#068570','#c14a40'].map((color,i)=>`<polyline fill="none" stroke="${color}" stroke-width="3" ${i?'clip-path="url(#loss)"':''} points="${values.map((_,j)=>point(j)).join(' ')}"/>`).join('')}
    <circle cx="${x(best)}" cy="${y(peak)}" r="5" fill="#078771"/>
    ${loss<0?'':`<circle cx="${x(loss)}" cy="${y(values[loss])}" r="5" fill="#c14a40"/>`}
    ${[0,60,120,180,240].map(i=>`<text x="${x(i)}" y="186" text-anchor="middle">$${60+i}k</text>`).join('')}</svg>
    <p>Peak of ${money.format(peak)} at $${60+best}k.${loss<0?'':' Savings turn negative at $'+(60+loss)+'k.'}</p>
    <label>Explore profit <input aria-label="Scenario profit in thousands" type="range" min="0" max="240" value="${best}"></label><p id="scenario"></p>`
}

function update() {
  const valid = form.checkValidity()
  const error = document.querySelector('#error')
  error.hidden = valid
  document.querySelector('#results').hidden = !valid
  if (!valid) {
    error.textContent = form.elements.namedItem('homeOffice')?.validity?.rangeOverflow
      ? 'The simplified home office cap is $1,500.'
      : 'Complete all fields using values within the allowed ranges.'
    return
  }
  const input = Object.fromEntries([...new FormData(form)].map(([key,v])=>
    [key,form.elements.namedItem(key).type==='number' ? Number(v) : v]))
  let result
  try {
    result = calculate(input)
  } catch (err) {
    if (!(err instanceof RangeError)) throw err
    error.textContent = err.message
    error.hidden = false
    document.querySelector('#results').hidden = true
    return
  }
  for (const field of document.querySelectorAll('output')) {
    field.value = format(field.id,result[field.id],result)
  }
  if (calculate===strProfit) chart.innerHTML = bars(result,
    [['Annual cash flow','cashFlow','ltrCashFlow']],['Short-term rental','Long-term lease'])
  if (calculate===solo) chart.innerHTML = bars(result,[['Annual contributions','total','sep'],['Tax savings','soloTax','sepTax']],['Solo 401(k)','SEP IRA'])
  if (calculate===rental) chart.innerHTML = bars(result,[['Monthly cash flow','buyFlow','refiFlow'],['Cash left in deal','buyCash','left']],['Buy & hold','Cash-out refi'])
  if (calculate===w2vs1099) chart.innerHTML = bars(result,
    [['Annual take-home','w2NetTakeHome','contractNetTakeHome']],['W-2','1099'])
  if (calculate===mortgageRefi) chart.innerHTML = bars(result,
    [['Monthly principal and interest','currentPI','newPI']],['Current loan','Refinance'])
  if (calculate===debtPayoff) chart.innerHTML = bars(result,
    [['Total interest','minInterest','snowballInterest','avalancheInterest']],['Minimums','Snowball','Avalanche'])
  if (calculate===scorp) {
    chart.innerHTML = curve(input)
    const slider = chart.querySelector('input')
    if (!slider) return
    slider.oninput = () => {
      const profit = 60000+1000*slider.value
      const amount = scorp({...input,profit,salary:profit*input.salary/input.profit}).savings
      chart.querySelector('#scenario').textContent = money.format(profit)+' profit → '+money.format(amount)+' savings'
    }
    slider.oninput()
  }
}
form.addEventListener('input',update)
form.addEventListener('submit',event=>event.preventDefault())

const copyButton = document.querySelector('#copy-link')
const status = document.querySelector('#share-status')
let noticeTimer

function replaceURL(href) {
  try {
    window.history?.replaceState?.(window.history.state,'',href)
  } catch {
    // Some embedded contexts prohibit history changes.
  }
}

async function copyLink(href) {
  try {
    await navigator.clipboard.writeText(href)
    return true
  } catch {
    const text = document.createElement('textarea')
    text.value = href
    text.readOnly = true
    text.style.position = 'fixed'
    text.style.opacity = '0'
    document.body.append(text)
    try {
      text.select()
      return document.execCommand?.('copy')
    } catch {
      return false
    } finally {
      text.remove()
      copyButton.focus()
    }
  }
}

copyButton.addEventListener('click',async () => {
  if (!form.reportValidity() || !document.querySelector('#error').hidden) return
  const href = scenarioURL(window.location.href,form.elements)
  replaceURL(href)
  clearTimeout(noticeTimer)
  if (await copyLink(href)) {
    status.textContent = 'Link copied'
    noticeTimer = setTimeout(() => { status.textContent = '' },2500)
  } else {
    status.textContent = 'Copy this link manually: ' + href
  }
})
form.addEventListener('reset',() => {
  clearTimeout(noticeTimer)
  status.textContent = ''
  replaceURL(scenarioURL(window.location.href,[]))
  // Chromium can run microtasks before the native reset restores defaults.
  setTimeout(update,0)
})
if (window.location.search) applyQueryParams(form.elements,window.location.search)
update()
