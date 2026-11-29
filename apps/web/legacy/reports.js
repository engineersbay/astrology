/* Report rendering helpers */
window.AstroReports = {
  northChartSVG() {
    return `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-label="North Indian chart">
      <rect x="2" y="2" width="196" height="196" fill="#fffdf8" stroke="#7a1f2b" stroke-width="2"/>
      <line x1="2" y1="2" x2="198" y2="198" stroke="#7a1f2b" stroke-width="1.2"/>
      <line x1="198" y1="2" x2="2" y2="198" stroke="#7a1f2b" stroke-width="1.2"/>
      <line x1="100" y1="2" x2="2" y2="100" stroke="#7a1f2b" stroke-width="1"/>
      <line x1="100" y1="2" x2="198" y2="100" stroke="#7a1f2b" stroke-width="1"/>
      <line x1="100" y1="198" x2="2" y2="100" stroke="#7a1f2b" stroke-width="1"/>
      <line x1="100" y1="198" x2="198" y2="100" stroke="#7a1f2b" stroke-width="1"/>
      <text x="100" y="28" text-anchor="middle" font-size="9" fill="#7a1f2b">1 Ra</text>
      <text x="155" y="45" text-anchor="middle" font-size="8" fill="#3d3229">12 Ve</text>
      <text x="175" y="100" text-anchor="middle" font-size="8" fill="#3d3229">11 Su Ju</text>
      <text x="155" y="155" text-anchor="middle" font-size="8" fill="#3d3229">10 Me</text>
      <text x="100" y="178" text-anchor="middle" font-size="8" fill="#3d3229">7 Sa Ke</text>
      <text x="45" y="155" text-anchor="middle" font-size="8" fill="#3d3229">6 Mo</text>
      <text x="28" y="100" text-anchor="middle" font-size="8" fill="#3d3229">5 Ma</text>
      <text x="100" y="105" text-anchor="middle" font-size="10" fill="#e8a317" font-weight="700">Aq</text>
    </svg>`;
  },

  zodiacWheelSVG() {
    const signs = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
    const labels = signs
      .map((s, i) => {
        const a = ((i * 30 - 90) * Math.PI) / 180;
        const x = 100 + Math.cos(a) * 78;
        const y = 100 + Math.sin(a) * 78;
        return `<text x="${x}" y="${y}" text-anchor="middle" font-size="9" fill="#5c1520">${s}</text>`;
      })
      .join("");
    return `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="g" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#f0c14b"/>
          <stop offset="55%" stop-color="#e8a317"/>
          <stop offset="100%" stop-color="#7a1f2b"/>
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill="url(#g)" opacity="0.9"/>
      <circle cx="100" cy="100" r="70" fill="#fff8e8" stroke="#5c1520" stroke-width="1.5"/>
      <circle cx="100" cy="100" r="36" fill="#1a2744"/>
      <circle cx="100" cy="100" r="4" fill="#f0c14b"/>
      ${labels}
    </svg>`;
  },

  allPagesHtml(mock) {
    return mock.reportPages
      .map((p) => {
        const c = mock.reportContent[p.id];
        return `<section style="margin-bottom:28px;padding-bottom:16px;border-bottom:1px dashed #d4c4a8">
          <div class="muted">Pages ${p.pages}</div>
          ${c ? c.html : `<p>${p.title}</p>`}
        </section>`;
      })
      .join("");
  },
};
