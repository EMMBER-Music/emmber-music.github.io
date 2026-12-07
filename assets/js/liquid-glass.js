/* Rectangular SVG refraction adapted from the user-supplied GlassSurface source.
   Eleventy enhancement: no React runtime; readable translucent fallback. */
(() => {
  const panels = document.querySelectorAll('.press-popover, .release-dialog:not(.mix-dialog)');
  if (!panels.length) return;
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;overflow:hidden';
  const defs = document.createElementNS(svgNS, 'defs');
  svg.append(defs);
  document.body.append(svg);
  // Match the supplied component's Chromium SVG path. Other engines use CSS.
  const refractive = /Chrome|Chromium|Edg\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#glass-test)');
  if (!refractive) return;
  panels.forEach((panel, index) => {
    const id = `emmber-glass-${index}`;
    const filter = document.createElementNS(svgNS, 'filter');
    filter.setAttribute('id', id);
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    for (const [key, value] of Object.entries({x:'0%', y:'0%', width:'100%', height:'100%'})) filter.setAttribute(key, value);
    filter.innerHTML = `<feImage x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="-200" xChannelSelector="R" yChannelSelector="G" result="dispRed"/>
      <feColorMatrix in="dispRed" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="-190" xChannelSelector="R" yChannelSelector="G" result="dispGreen"/>
      <feColorMatrix in="dispGreen" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="-202" xChannelSelector="R" yChannelSelector="G" result="dispBlue"/>
      <feColorMatrix in="dispBlue" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue"/>
      <feBlend in="red" in2="green" mode="screen" result="rg"/>
      <feBlend in="rg" in2="blue" mode="screen" result="output"/>
      <feGaussianBlur in="output" stdDeviation="2.2"/>`;
    defs.append(filter);
    let lastSize = '';
    const update = () => {
      const width = panel.clientWidth, height = panel.clientHeight;
      if (!width || !height) return;
      const radius = parseFloat(getComputedStyle(panel).borderRadius) || 24;
      const signature = `${width}/${height}/${radius}`;
      if (signature === lastSize) return;
      lastSize = signature;
      const edge = Math.min(width, height) * .07 * .5;
      const map = `<svg width="${width}" height="${height}" xmlns="${svgNS}"><defs>
        <linearGradient id="r" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient>
        <linearGradient id="b" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient>
        <filter id="s" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="11"/></filter></defs>
        <rect width="${width}" height="${height}" fill="black"/>
        <rect width="${width}" height="${height}" rx="${radius}" fill="url(#r)"/>
        <rect width="${width}" height="${height}" rx="${radius}" fill="url(#b)" style="mix-blend-mode:difference"/>
        <rect x="${edge}" y="${edge}" width="${width-edge*2}" height="${height-edge*2}" rx="${radius}" fill="hsl(0 0% 50% / .99)" filter="url(#s)"/></svg>`;
      filter.querySelector('feImage').setAttribute('href', `data:image/svg+xml,${encodeURIComponent(map)}`);
      panel.style.setProperty('--glass-filter', `url(#${id})`);
      panel.classList.add('glass-refractive');
    };
    new ResizeObserver(update).observe(panel);
    update();
  });
})();
