// Inputs and outputs use dollars and percentage points. Round only for display.
const wageBase = 184500
const social = 0.124
const medicareRate = 0.029
const positive = value => Math.max(0, value)
const deduction = filing => filing === 'joint' ? 32200 : 16100
const threshold = filing => filing === 'joint' ? 250000 : 200000
const remainingBase = wages => positive(wageBase - wages)

export function federal(income, filing) {
  const floors = filing === 'joint'
    ? [0,24800,100800,211400,403550,512450,768700]
    : [0,12400,50400,105700,201775,256225,640600]
  return [0.10,0.12,0.22,0.24,0.32,0.35,0.37].reduce((tax,rate,i) =>
    tax + rate * positive(Math.min(income, floors[i+1] ?? Infinity) - floors[i]), 0)
}

function selfEmployment(profit, wages, minimum = 0) {
  const earnings = positive(profit) * 0.9235
  const base = earnings < minimum ? 0 : earnings
  const oasdi = Math.min(base, remainingBase(wages)) * social
  const medicare = base * medicareRate
  const se = oasdi + medicare
  return {earnings, oasdi, medicare, se, half:se/2}
}

export function quarterly({gross,expenses,wages,filing,state,qbi,paid,buffer}) {
  const profit = gross - expenses
  const payroll = selfEmployment(profit, wages, 400)
  const additional = positive(wages + payroll.earnings - threshold(filing)) * 0.009
  const before = positive(profit + wages - payroll.half - deduction(filing))
  const qbiAmount = qbi === 'yes' ? positive(Math.min(profit - payroll.half, before)) * 0.2 : 0
  const taxable = before - qbiAmount
  const incomeTax = federal(taxable, filing)
  const stateTax = before * state / 100
  const annual = payroll.se + additional + incomeTax + stateTax
  return {profit,...payroll,additional,before,deduction:qbiAmount,taxable,federal:incomeTax,
    stateTax,annual,quarter:annual/4,remaining:positive(annual-paid),
    reserve:gross > 0 ? annual/gross*100 + buffer : 0}
}

export function scorp({profit,salary,wages,filing,state,fees,retirement}) {
  const payroll = selfEmployment(profit, wages)
  // Compare only incremental Medicare. Other employers do not reduce employer FICA.
  const extra = pay => positive(pay - positive(threshold(filing)-wages)) * 0.009
  const se = payroll.se + extra(payroll.earnings)
  const employer = (Math.min(salary,wageBase)*social + salary*medicareRate)/2
  const fica = employer + extra(salary) +
    (Math.min(salary,remainingBase(wages))*social + salary*medicareRate)/2
  function entity(business, pay, taxes, costs) {
    const adjusted = business + wages + pay
    const before = positive(adjusted - deduction(filing))
    const qbi = Math.min(positive(business),before)*0.2
    const tax = federal(before-qbi,filing)
    const stateTax = positive(adjusted)*state/100
    return {qbi,tax,stateTax,total:tax+stateTax+taxes+costs}
  }
  const llc = entity(profit-payroll.half-retirement,0,se,0)
  const corp = entity(profit-employer-salary-fees-retirement,salary,fica,fees)
  return {se,fica,qbiGap:llc.qbi-corp.qbi,llcFederal:llc.tax,corpFederal:corp.tax,
    llcState:llc.stateTax,corpState:corp.stateTax,llcTotal:llc.total,corpTotal:corp.total,
    savings:llc.total-corp.total}
}

export function solo({entity,age,income,wages,deferred,caught,other,state,filing}) {
  const sole = entity === 'sole'
  const half = sole ? selfEmployment(income,wages).half : 0
  const pay = positive(income-half)
  const employee = Math.min(pay,positive(24500-deferred))
  const sep = Math.min(72000,Math.min(pay,360000)*(sole ? 0.2 : 0.25))
  const employer = positive(Math.min(sep,72000-employee,pay-employee))
  const limit = age < 50 ? 0 : age >= 60 && age <= 63 ? 11250 : 8000
  const catchUp = Math.min(positive(limit-caught),positive(pay-employee-employer))
  const total = employee + employer + catchUp
  const baseline = positive(income-half+wages+other-deduction(filing))
  const savings = amount => federal(baseline,filing)-federal(positive(baseline-amount),filing)+amount*state/100
  const soloTax = savings(total)
  const sepTax = savings(sep)
  return {employee,employer,catchUp,total,sep,room:total-sep,soloTax,sepTax,extra:soloTax-sepTax}
}

function mortgage(principal, rate, years) {
  const monthly = rate/1200
  const periods = years*12
  if (!periods) return 0
  if (!monthly) return principal/periods
  return principal*monthly / -Math.expm1(-periods*Math.log1p(monthly))
}

export function rental({price,down,rate,years,closing,rehab,rent,fixed,vacancy,repairs,capex,
  management,months,holding,bridge,interest,points,arv,ltv,refiRate,term,costs}) {
  const noi = rent - fixed - rent*(vacancy+repairs+capex+management)/100
  const deposit = price*down/100
  const payment = mortgage(price-deposit,rate,years)
  const buyCash = deposit+closing+rehab
  const financing = price*bridge/100*(interest*months/12+points)/100
  const project = price+closing+rehab+months*holding+financing
  const loan = arv*ltv/100
  const proceeds = loan-costs
  const refiPayment = mortgage(loan,refiRate,term)
  return {noi,payment,buyCash,buyFlow:noi-payment,project,loan,proceeds,refiPayment,
    refiFlow:noi-refiPayment,left:positive(project-proceeds),excess:positive(proceeds-project),
    recycled:project ? proceeds/project*100 : 0}
}
