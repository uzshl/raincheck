function summarize(rain, area, capacity, demand) {
  const results = simulate(rain, area, capacity, demand);
  
  let totalUsed = 0;
  let totalSpill = 0;
  let shortDays = 0;
  
  for (const day of results) {
    totalUsed += day.used;
    totalSpill += day.spill;
    
    if (day.used + 1e-9 < demand) {
      shortDays++;
    }
  }
  
  const coverage = demand * rain.length > 0 ? totalUsed / (demand * rain.length) : 1;
  
  return { used: totalUsed, spill: totalSpill, coverage, shortDays };
}

function minimumTank(rain, area, demand, target) {
  for (let cap = 50; cap <= 3000; cap += 50) {
    const summary = summarize(rain, area, cap, demand);
    
    if (summary.coverage + 1e-12 >= target) {
      return cap;
    }
  }
  
  return null;
}
