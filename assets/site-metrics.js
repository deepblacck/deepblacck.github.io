'use strict';
document.addEventListener('click', event => {
  const link = event.target.closest('a');
  const metric = link?.dataset.openStudio === 'releases' ? 'announcement' : link?.dataset.openStudio === 'roadmap' ? 'roadmap' : link?.getAttribute('href') === '/download' ? 'download' : null;
  if (metric) void fetch('/api/metric',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:metric}),keepalive:true}).catch(()=>{});
});
