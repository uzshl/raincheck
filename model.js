function simulate(rain, area, capacity, demand) {
  const results = [];
  
  let stored = 0; // Cumulative water carried forward
  
  for (let i = 0; i < rain.length; i++) {
    const dailyInflow = rain[i] * area * 0.8; // mm × m² × 0.8 = litres
    
    results.push({
      inflow: dailyInflow,
      used: 0,
      spill: 0,
      stored: 0
    });
    
    // Add new inflow to existing stored
    stored += dailyInflow;
    
    // If above capacity, spill the excess first
    if (stored > capacity) {
      results[i].spill = stored - capacity;
      stored = capacity;
    } else {
      results[i].spill = 0;
    }
    
    // Meet daily demand from what's available
    const availableForDemand = stored;
    let used = Math.min(availableForDemand, demand);
    
    results[i].used = used;
    
    // Remaining goes back to stored for next day
    if (stored > 0) {
      stored -= used;
    } else if (stored < 0) {
      stored += used;
    }
    
    results[i].stored = stored;
  }
  
  return results;
}
