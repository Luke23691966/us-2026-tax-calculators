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

export function w2vs1099({w2Salary=135000,w2Bonus=0,matchRate=4,employerHealth=8400,ptoDays=20,
  hourlyRate=85,hoursPerWeek=40,billableWeeks=46,bizExpenses=6000,selfHealth=8400,
  status='single',stateRate=5}={}) {
  const filing = status==='mfj' ? 'joint' : 'single'
  const incomeTax = adjusted => federal(positive(adjusted-deduction(filing)),filing) + positive(adjusted)*stateRate/100
  const additional = pay => positive(pay-threshold(filing))*0.009
  const wages = w2Salary+w2Bonus
  const match = w2Salary*matchRate/100
  const ptoValue = w2Salary*ptoDays/260
  const w2TotalComp = wages+match+employerHealth
  const fica = (Math.min(wages,wageBase)*social+wages*medicareRate)/2 + additional(wages)
  const w2NetTakeHome = wages-fica-incomeTax(wages)
  const hours = hoursPerWeek*billableWeeks
  const contractGross = hourlyRate*hours
  const contractProfit = contractGross-bizExpenses
  function takeHome(profit) {
    const payroll = selfEmployment(profit,0,400)
    return profit-selfHealth-payroll.se-additional(payroll.earnings)-incomeTax(profit-payroll.half-selfHealth)
  }
  const contractNetTakeHome = takeHome(contractProfit)
  const target = w2NetTakeHome+match
  // Search annual gross so the initial bound works even with very few billable hours.
  let low = 0
  let high = 4*(positive(target)+bizExpenses+selfHealth+1)
  for (let i=0;i<64;i++) {
    const mid = (low+high)/2
    if (takeHome(mid-bizExpenses)<target) low = mid
    else high = mid
  }
  const breakEvenHourly = hours>0 ? Math.round(high/hours*100)/100 : 0
  return {w2TotalComp,ptoValue,match,w2NetTakeHome,contractGross,contractProfit,contractNetTakeHome,
    netDiff:contractNetTakeHome-w2NetTakeHome,breakEvenHourly}
}

export function mortgageRefi({balance=380000,homeValue=440000,currentRate=6.875,remainingYears=27,
  monthlyPmi=190,newRate=5.75,newTermYears=30,closingCosts=6500,extraMonthly=300,holdYears=7}={}) {
  const currentPI = mortgage(balance,currentRate,remainingYears)
  const newPI = mortgage(balance,newRate,newTermYears)
  const monthlyPiSavings = currentPI-newPI
  const breakEvenMonths = monthlyPiSavings>0 ? Math.ceil(closingCosts/monthlyPiSavings) : -1
  function schedule(rate,years,payment) {
    let principal = balance
    let months = 0
    let interest = 0
    let holdInterest = 0
    let drop = balance <= homeValue*0.8 ? 0 : null
    while (principal>0 && months<years*12) {
      months++
      const charge = principal*rate/1200
      interest += charge
      if (months<=holdYears*12) holdInterest += charge
      principal = months===years*12 ? 0 : positive(principal-(payment-charge))
      if (drop===null && principal<=homeValue*0.8) drop = months
    }
    return {months,interest,holdInterest,drop}
  }
  const baseline = schedule(currentRate,remainingYears,currentPI)
  const extra = schedule(currentRate,remainingYears,currentPI+extraMonthly)
  const refi = schedule(newRate,newTermYears,newPI)
  // Paid principal plus remaining balance equals the original balance on both loans.
  return {currentPI,newPI,monthlyPiSavings,breakEvenMonths,
    refiNetHoldSavings:baseline.holdInterest-refi.holdInterest-closingCosts,
    extraInterestSaved:baseline.interest-extra.interest,extraMonthsSaved:baseline.months-extra.months,
    pmiDropBaselineMonths:baseline.drop,pmiDropExtraMonths:extra.drop,
    pmiSaved:(baseline.drop-extra.drop)*monthlyPmi}
}

export function debtPayoff({d1Bal=4500,d1Apr=24.99,d1Min=135,d2Bal=9200,d2Apr=19.99,d2Min=230,
  d3Bal=14800,d3Apr=6.9,d3Min=310,d4Bal=10000,d4Apr=5.5,d4Min=120,extraMonthly=300}={}) {
  const slots = [[d1Bal,d1Apr,d1Min],[d2Bal,d2Apr,d2Min],[d3Bal,d3Apr,d3Min],[d4Bal,d4Apr,d4Min]]
  function payoff(order) {
    let debts = slots.map(([balance,apr,min],i)=>({balance,apr,min,id:i+1})).filter(d=>d.balance>0)
    const budget = debts.reduce((sum,d)=>sum+d.min,extraMonthly)
    let months = 0
    let interest = 0
    let first = 0
    function pay(debt,amount) {
      const paid = Math.min(amount,debt.balance)
      debt.balance -= paid
      if (!debt.balance && !first) first = debt.id
      return paid
    }
    while (debts.length && months<600) {
      months++
      let left = budget
      for (const debt of debts) {
        const charge = debt.balance*debt.apr/1200
        interest += charge
        debt.balance += charge
        left -= pay(debt,debt.min)
      }
      if (order) {
        for (const debt of debts.sort(order)) {
          if (left<=0) break
          left -= pay(debt,left)
        }
      }
      debts = debts.filter(d=>d.balance>0)
    }
    return {months,interest,first,unpaid:debts.length>0}
  }
  const min = payoff()
  const snowball = payoff((a,b)=>a.balance-b.balance)
  const avalanche = payoff((a,b)=>b.apr-a.apr)
  return {minMonths:min.months,minInterest:min.interest,snowballMonths:snowball.months,
    snowballInterest:snowball.interest,avalancheMonths:avalanche.months,avalancheInterest:avalanche.interest,
    avalancheVsSnowballSaved:snowball.interest-avalanche.interest,avalancheVsMinSaved:min.interest-avalanche.interest,
    snowballFirstPaid:snowball.first,avalancheFirstPaid:avalanche.first,
    minUnpaid:min.unpaid,snowballUnpaid:snowball.unpaid,avalancheUnpaid:avalanche.unpaid}
}

function validateAmounts(input, percentages) {
  for (const value of Object.values(input)) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError('Enter nonnegative amounts.')
  }
  for (const key of percentages) {
    if (input[key] > 100) throw new RangeError('Enter percentages between 0 and 100.')
  }
}

export function scheduleC(input) {
  validateAmounts(input,['reserveRate'])
  const {gross,returns,cogs,expenses,homeOffice,miles,mileageRate,reserveRate,draws}=input
  if (homeOffice > 1500) throw new RangeError('The simplified home office cap is $1,500.')
  const grossProfit = gross - returns - cogs
  const mileage = miles * mileageRate
  const netProfit = grossProfit - expenses - homeOffice - mileage
  const suggestedReserve = positive(netProfit) * (reserveRate / 100)
  const afterReserve = netProfit - suggestedReserve
  const drawsAfterReserve = afterReserve - draws
  const notes = []
  if (netProfit <= 0) notes.push('No profit to reserve from.')
  if (drawsAfterReserve < 0) notes.push('Draws exceed profit after reserve.')
  return {grossProfit,mileage,netProfit,suggestedReserve,afterReserve,drawsAfterReserve,
    netMargin:gross > 0 ? netProfit / gross : null,note:notes.join(' ')}
}

export function strProfit(input) {
  validateAmounts(input,['down','rate','occ','platform','mgmt','reserve','ltrVac','ltrMgmt','ltrMaint'])
  const {price,down,rate,years,closing,setup,occ,adr,stay,platform,mgmt,reserve,
    cleaner,cleanFee,supplies,fixed,ltrRent,ltrVac,ltrMgmt,ltrMaint,ltrIns,ltrSharedFixed}=input
  if (!price || !stay) throw new RangeError('Price and average stay must be greater than zero.')
  if (years < 1 || years > 30) throw new RangeError('Enter a loan term of 1 to 30 years.')

  const bookedNights = 365 * (occ / 100)
  const revenue = bookedNights * adr
  const stays = bookedNights / stay
  const netCleaningPerStay = positive(cleaner - cleanFee)
  const perStay = netCleaningPerStay + supplies
  const feeRate = (platform + mgmt + reserve) / 100
  const variableCosts = revenue * feeRate + stays * perStay
  const fixedAnnual = fixed * 12
  const noi = revenue - variableCosts - fixedAnnual
  const loan = price * (1 - down / 100)
  const monthlyPI = mortgage(loan,rate,years)
  const debtService = monthlyPI * 12
  const cashFlow = noi - debtService
  const startupCash = price * (down / 100) + closing + setup
  const contribPerNight = adr * (1 - feeRate) - perStay / stay
  const breakEvenOccupancy = contribPerNight > 0 ? (fixedAnnual + debtService) / (365 * contribPerNight) : null

  const ltrEgi = ltrRent * 12 * (1 - ltrVac / 100)
  const ltrOpex = ltrEgi * ((ltrMgmt + ltrMaint) / 100) + 12 * (ltrIns + ltrSharedFixed)
  const ltrNoi = ltrEgi - ltrOpex
  const ltrCashFlow = ltrNoi - debtService
  return {bookedNights,revenue,stays,netCleaningPerStay,variableCosts,fixedAnnual,noi,loan,
    monthlyPI,debtService,cashFlow,startupCash,cashOnCash:startupCash > 0 ? cashFlow/startupCash : null,
    capRate:noi/price,dscr:debtService > 0 ? noi/debtService : null,contribPerNight,breakEvenOccupancy,
    ltrEgi,ltrOpex,ltrNoi,ltrCashFlow,strAdvantage:cashFlow-ltrCashFlow}
}

export function renovation(input) {
  validateAmounts(input,['reservePct'])
  const {target,reservePct,changes}=input
  const reserve = target * (reservePct / 100)
  const bids = {}
  for (const id of ['A','B','C']) {
    const sub = input['sub'+id]
    if (!sub) continue
    const tax = input['tax'+id]
    const adjustedBid = sub * (1 + tax/100 + input['ohp'+id]/100) + input['permit'+id]
    bids[id] = {adjustedBid,applesToApples:adjustedBid + input['miss'+id],
      taxWarning:tax === 0 ? 'Confirm whether tax is included' : null}
  }
  const active = Object.keys(bids)
  if (!active.length) throw new RangeError('Enter at least one contractor subtotal greater than zero.')
  const lowest = key => active.reduce((a,b)=>bids[b][key] < bids[a][key] ? b : a)
  const lowestComparable = lowest('applesToApples')
  const remainingVsTarget = target - (bids[lowestComparable].applesToApples + changes)
  return {reserve,baseBudget:target-reserve,bids,lowestAdjusted:lowest('adjustedBid'),
    lowestComparable,remainingVsTarget,reserveUsed:positive(reserve-remainingVsTarget)}
}
