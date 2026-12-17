(() => {
  const st = document.createElement('style'); st.textContent = '.np-b::before{content:none!important}.np-a::after{content:none!important}'; document.head.appendChild(st);
  const all = [...document.body.querySelectorAll('*')]; let n = 0;
  for (const el of all) {
    for (const pse of ['::before', '::after']) {
      const cs = getComputedStyle(el, pse);
      if (!cs.content || cs.content === 'none' || cs.content === 'normal' || cs.display === 'none') continue;
      const sp = document.createElement('span');
      for (const p of cs) { try { sp.style.setProperty(p, cs.getPropertyValue(p)); } catch (e) {} }
      let txt = cs.content; const m = txt.match(/^"(.*)"$/s); txt = m ? m[1].replace(/\\(.)/g, '$1') : '';
      if (/^\\[0-9a-f]+/i.test(txt)) txt = '';
      sp.textContent = txt;
      sp.dataset.pseudo = pse;
      if (pse === '::before') { el.insertBefore(sp, el.firstChild); el.classList.add('np-b'); } else { el.appendChild(sp); el.classList.add('np-a'); }
      n++;
    }
  }
  return n;
})()
