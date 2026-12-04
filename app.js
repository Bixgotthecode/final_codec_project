(() => {
  const data = window.CODEC_DATA;
  if (!data) return;

  const excerptSelect = document.querySelector('#excerpt-select');
  const conditionList = document.querySelector('#condition-list');
  const audio = document.querySelector('#audio-player');
  const playingLabel = document.querySelector('#playing-label');
  const playingMeta = document.querySelector('#playing-meta');
  const rates = data.meta.targetRatesKbps;

  let trackIndex = 0;
  let rate = 64;
  let build = 'windowSwitching';
  let selectedModel = 'pamA';

  const currentTrack = () => data.tracks[trackIndex];
  const bytes = (number) => `${Number(number).toLocaleString('en-US')} B`;
  const rateLabel = (number) => `${Number(number).toLocaleString('en-US', { maximumFractionDigits: 1 })} kb/s`;
  const modelNames = {
    source: 'Original source',
    pamA: 'Baseline PAM · A',
    pamB: 'Tonal/noise PAM · B',
    aac: 'AAC-LC reference',
  };

  function entryFor(model, track = currentTrack()) {
    if (model === 'pamA' || model === 'pamB') {
      return track.builds[build][model]?.[String(rate)] || null;
    }
    if (model === 'aac') return track.models.aac?.[String(rate)] || null;
    return null;
  }

  function sourceLabel(track) {
    return `${track.title} · ${track.subtitle}`;
  }

  function renderExcerptOptions() {
    excerptSelect.innerHTML = data.tracks.map((track, index) =>
      `<option value="${index}">${track.title} — ${track.subtitle}</option>`).join('');
    excerptSelect.value = String(trackIndex);
  }

  function renderCondition(model) {
    const track = currentTrack();
    const active = selectedModel === model;
    const selected = model === 'source' ? null : entryFor(model, track);
    const isAvailable = model !== 'aac' || track.models.aacAvailable;

    if (model === 'source') {
      return `<article class="condition-card source-card ${active ? 'is-active' : ''}">
        <div class="card-top"><span class="model-chip source-chip">S</span><div><h3>Original source</h3><p>${sourceLabel(track)}</p></div></div>
        <div class="card-meta"><span>48 kHz mono</span><span>10 seconds</span><span>Prepared input</span></div>
        <div class="card-actions"><button type="button" class="listen-button" data-play="source">${active ? 'Selected' : 'Listen to source'}</button><a class="download-link" href="${track.source}" download>Download WAV</a></div>
      </article>`;
    }

    if (model === 'aac' && !isAvailable) {
      return `<article class="condition-card unavailable-card" aria-disabled="true">
        <div class="card-top"><span class="model-chip ref-chip">REF</span><div><h3>AAC-LC reference</h3><p>Standard AAC comparison encode</p></div></div>
        <div class="card-meta"><span>Not available for this excerpt</span></div>
        <div class="card-actions"><button type="button" class="listen-button" disabled>Unavailable</button></div>
      </article>`;
    }

    const isAac = model === 'aac';
    const title = modelNames[model];
    const subtitle = model === 'pamA'
      ? 'Generic masker · custom MCA codec'
      : model === 'pamB'
        ? 'Tonal/noise maskers · custom MCA codec'
        : 'Standard AAC-LC · reference encode';
    const format = isAac ? 'M4A' : 'MCA';
    const actual = rateLabel(selected.actualKbps);
    const size = bytes(selected.encodedBytes);
    const windowText = isAac ? 'Reference encode' : data.meta.builds.find((item) => item.id === build).label;
    const encodedHref = selected.encoded;
    const decodedHref = selected.decoded;

    return `<article class="condition-card ${model === 'pamA' ? 'pam-a' : ''} ${model === 'pamB' ? 'pam-b' : ''} ${isAac ? 'aac-card' : ''} ${active ? 'is-active' : ''}">
      <div class="card-top"><span class="model-chip ${model === 'pamA' ? 'a-chip' : model === 'pamB' ? 'b-chip' : 'ref-chip'}">${model === 'pamA' ? 'A' : model === 'pamB' ? 'B' : 'REF'}</span><div><h3>${title}</h3><p>${subtitle}</p></div><span class="selected-mark">${active ? 'SELECTED' : ''}</span></div>
      <div class="card-meta"><span>${rate} kb/s target</span><span>${actual} actual</span><span>${size} ${format}</span><span>${windowText}</span></div>
      <div class="card-actions"><button type="button" class="listen-button" data-play="${model}">${active ? 'Selected' : `Listen to ${isAac ? 'reference' : model === 'pamA' ? 'A' : 'B'}`}</button><a class="download-link" href="${encodedHref}" download>Download .${isAac ? 'm4a' : 'mca'}</a><a class="download-link" href="${decodedHref}" download>Download WAV</a></div>
    </article>`;
  }

  function updatePlayer() {
    const track = currentTrack();
    const item = entryFor(selectedModel, track);
    playingLabel.textContent = `${modelNames[selectedModel]} · ${track.title}`;
    if (selectedModel === 'source') {
      playingMeta.textContent = '48 kHz mono · 10 seconds';
    } else if (item) {
      playingMeta.textContent = selectedModel === 'aac'
        ? `${rate} kb/s requested · ${rateLabel(item.actualKbps)} actual · ${bytes(item.encodedBytes)} M4A`
        : `${rate} kb/s target · ${rateLabel(item.actualKbps)} actual · ${bytes(item.encodedBytes)} MCA`;
    } else {
      playingMeta.textContent = '';
    }
  }

  function render() {
    renderExcerptOptions();
    conditionList.innerHTML = ['source', 'pamA', 'pamB', 'aac'].map(renderCondition).join('');
    document.querySelectorAll('[data-build]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.build === build));
    });
    document.querySelectorAll('[data-rate]').forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.rate) === rate));
    });
    updatePlayer();
  }

  function fileFor(model) {
    if (model === 'source') return currentTrack().playback || currentTrack().source;
    const entry = entryFor(model);
    return entry?.playback || entry?.decoded || null;
  }

  function loadModel(model, { autoplay = false, reset = false } = {}) {
    const path = fileFor(model);
    if (!path) return;

    const previousTime = reset || audio.ended ? 0 : (Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    const resume = autoplay || (!audio.paused && !audio.ended);
    selectedModel = model;
    render();

    audio.pause();
    audio.src = path;
    audio.load();
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : data.meta.durationSeconds;
      audio.currentTime = Math.min(previousTime, duration);
      if (resume) audio.play().catch(() => {});
    };
  }

  excerptSelect.addEventListener('change', () => {
    const wasPlaying = !audio.paused && !audio.ended;
    trackIndex = Number(excerptSelect.value);
    if (selectedModel === 'aac' && !currentTrack().models.aacAvailable) selectedModel = 'pamA';
    loadModel(selectedModel, { autoplay: wasPlaying, reset: true });
  });

  document.querySelector('#build-selector').addEventListener('click', (event) => {
    const button = event.target.closest('[data-build]');
    if (!button || button.dataset.build === build) return;
    build = button.dataset.build;
    if (selectedModel === 'pamA' || selectedModel === 'pamB') loadModel(selectedModel);
    else render();
  });

  document.querySelector('#rate-selector').addEventListener('click', (event) => {
    const button = event.target.closest('[data-rate]');
    if (!button || Number(button.dataset.rate) === rate) return;
    rate = Number(button.dataset.rate);
    if (selectedModel !== 'source') loadModel(selectedModel);
    else render();
  });

  conditionList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-play]');
    if (button && !button.disabled) loadModel(button.dataset.play, { autoplay: true });
  });

  render();
  audio.src = fileFor(selectedModel);
})();
