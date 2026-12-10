(() => {
  const config = window.BIRTHDAY_GAME_CONFIG;
  const STORE = 'birthday-hunt-progress-v1';
  const WORD = 'UNDER';
  const keys = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const defaultProgress = () => ({ clues: [false, false, false], mapRound: 0, mapMeters: 0, depth: 0, rarityRound: 0, wordGuesses: [], wordWon: false, wordLost: false });
  try { localStorage.removeItem(STORE); } catch { /* Storage is optional; game state is in memory. */ }
  let progress = defaultProgress();

  const $ = selector => document.querySelector(selector);
  const clueSlots = [...document.querySelectorAll('.clue-slot')];
  const statusLabels = [...document.querySelectorAll('.game-status')];
  const feedback = $('#word-feedback');
  let guess = '';
  let guesses = Array.isArray(progress.wordGuesses) ? [...progress.wordGuesses] : [];
  let mapGuess = null;
  let mapLocked = false;
  let mapInstance;
  let guessMarker;
  let targetMarker;
  let distanceLine;
  let revealTimeout;
  let revealTriggered = false;

  function save() {
    renderProgress();
  }

  function renderProgress() {
    clueSlots.forEach((slot, index) => {
      slot.textContent = progress.clues[index] ? config.clueWords[index] : '?';
      slot.classList.toggle('revealed', progress.clues[index]);
    });
    statusLabels.forEach((label, index) => {
      label.textContent = progress.clues[index] ? 'Clue found' : 'Not complete';
      label.classList.toggle('complete', progress.clues[index]);
    });
    const allFound = progress.clues.every(Boolean);
    $('#all-clues').hidden = !allFound;
    if (allFound && !revealTriggered) {
      revealTriggered = true;
      revealTimeout = window.setTimeout(() => {
        $('#all-clues').scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.dispatchEvent(new CustomEvent('birthday:final-reveal'));
      }, 450);
    } else if (!allFound) {
      revealTriggered = false;
    }
  }

  function unlock(index) {
    if (progress.clues[index]) return;
    progress.clues[index] = true;
    save();
  }

  function drawWordGrid() {
    const grid = $('#word-grid');
    grid.replaceChildren();
    for (let row = 0; row < 6; row++) {
      const word = guesses[row] || (row === guesses.length ? guess : '');
      for (let col = 0; col < 5; col++) {
        const cell = document.createElement('span');
        cell.className = 'letter-cell';
        cell.textContent = word[col] || '';
        cell.setAttribute('role', 'gridcell');
        if (guesses[row]) {
          const result = scoreGuess(word);
          const state = result[col];
          cell.classList.add(state);
          cell.setAttribute('aria-label', `${word[col]}: ${state === 'correct' ? 'correct position' : state === 'present' ? 'in word, different position' : 'not in word'}`);
        }
        grid.append(cell);
      }
    }
  }

  function scoreGuess(word) {
    const result = Array(WORD.length).fill('absent');
    const remaining = {};
    for (let i = 0; i < WORD.length; i++) {
      if (word[i] === WORD[i]) result[i] = 'correct';
      else remaining[WORD[i]] = (remaining[WORD[i]] || 0) + 1;
    }
    for (let i = 0; i < WORD.length; i++) {
      if (result[i] === 'correct') continue;
      if (remaining[word[i]] > 0) {
        result[i] = 'present';
        remaining[word[i]]--;
      }
    }
    return result;
  }

  function drawKeyboard() {
    const keyboard = $('#keyboard');
    keyboard.replaceChildren();
    keys.forEach((row, rowIndex) => {
      const line = document.createElement('div');
      line.className = 'key-row';
      if (rowIndex === 2) {
        const enter = makeKey('Enter', 'key-wide', submitGuess);
        line.append(enter);
      }
      [...row].forEach(letter => line.append(makeKey(letter, 'key', () => addLetter(letter))));
      if (rowIndex === 2) line.append(makeKey('⌫', 'key-wide', removeLetter));
      keyboard.append(line);
    });
  }

  function makeKey(label, className, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.setAttribute('aria-label', label === '⌫' ? 'Backspace' : label);
    button.addEventListener('click', action);
    return button;
  }

  function addLetter(letter) {
    if (progress.wordWon || progress.wordLost || guess.length >= 5) return;
    guess += letter;
    drawWordGrid();
  }

  function removeLetter() {
    if (progress.wordWon || progress.wordLost) return;
    guess = guess.slice(0, -1);
    drawWordGrid();
  }

  function submitGuess() {
    if (progress.wordWon || progress.wordLost) return;
    if (guess.length !== 5) { feedback.textContent = 'Your guess needs five letters.'; return; }
    guesses.push(guess);
    progress.wordGuesses = [...guesses];
    const correct = guess === WORD;
    guess = '';
    drawWordGrid();
    if (correct) {
      progress.wordWon = true;
      feedback.textContent = 'You found it! Your first clue is UNDER.';
      unlock(0);
    } else if (guesses.length === 6) {
      progress.wordLost = true;
      feedback.textContent = 'That was the last try. The word was UNDER. Refresh the page or use Reset all game progress below to try again.';
      save();
    } else {
      feedback.textContent = `${6 - guesses.length} ${6 - guesses.length === 1 ? 'try' : 'tries'} left. Keep going!`;
      save();
    }
  }

  function haversine(a, b) {
    const rad = degrees => degrees * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }

  function initializeMap() {
    if (!window.L) {
      $('#map-feedback').textContent = 'The map library did not load. Check your internet connection and refresh the page.';
      return;
    }
    mapInstance = L.map('map-plot', { scrollWheelZoom: true }).setView(config.mapStart.center, config.mapStart.zoom);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(mapInstance);
    tiles.on('tileerror', () => {
      $('#map-feedback').textContent = 'Map tiles could not load. Check your internet connection, then try again.';
    });
    mapInstance.on('click', event => {
      if (mapLocked || progress.clues[1]) return;
      mapGuess = { lat: event.latlng.lat, lon: event.latlng.lng };
      const guessIcon = L.divIcon({ className: 'map-div-icon', html: '<span class="map-result-pin map-result-pin--guess"></span>', iconSize: [28, 28], iconAnchor: [14, 26] });
      if (guessMarker) guessMarker.setLatLng(event.latlng);
      else guessMarker = L.marker(event.latlng, { icon: guessIcon, title: 'Your guess', keyboard: false }).addTo(mapInstance);
      $('#map-submit').disabled = false;
      $('#map-feedback').textContent = `Pin placed at ${mapGuess.lat.toFixed(1)}°, ${mapGuess.lon.toFixed(1)}°. Lock it in when ready.`;
    });
    $('#map-feedback').textContent = 'Pan and zoom the map, then click or tap to place your pin.';
  }

  function renderMapRound() {
    const idx = Math.min(progress.mapRound, config.locations.length - 1);
    const place = config.locations[idx];
    $('#map-round').textContent = String(idx + 1);
    $('#map-title').textContent = place.title;
    $('#map-caption').textContent = place.caption;
    const art = $('.memory-art');
    art.style.backgroundImage = place.photo ? `url("${place.photo}")` : '';
    art.classList.toggle('has-photo', Boolean(place.photo));
    $('#map-plot').classList.remove('locked');
    if (guessMarker && mapInstance) mapInstance.removeLayer(guessMarker);
    if (targetMarker && mapInstance) mapInstance.removeLayer(targetMarker);
    if (distanceLine && mapInstance) mapInstance.removeLayer(distanceLine);
    guessMarker = null;
    targetMarker = null;
    distanceLine = null;
    $('#map-submit').disabled = true;
    $('#map-next').hidden = true;
    $('#map-result').hidden = true;
    mapGuess = null;
    mapLocked = false;
    if (progress.clues[1]) $('#map-feedback').textContent = `Completed! You were ${Math.round(progress.mapMeters)} km away in total. Your clue is YOUR.`;
  }

  function submitMapGuess() {
    if (!mapGuess || mapLocked || progress.clues[1]) return;
    mapLocked = true;
    const place = config.locations[Math.min(progress.mapRound, config.locations.length - 1)];
    const exactKm = haversine(mapGuess, place);
    const roundedKm = Math.round(exactKm);
    progress.mapMeters += roundedKm;
    progress.mapRound++;
    $('#map-submit').disabled = true;
    $('#map-plot').classList.add('locked');
    const targetLatLng = [place.lat, place.lon];
    const targetIcon = L.divIcon({ className: 'map-div-icon', html: '<span class="map-result-pin map-result-pin--correct"></span>', iconSize: [28, 28], iconAnchor: [14, 26] });
    targetMarker = L.marker(targetLatLng, { icon: targetIcon, title: 'Correct location', keyboard: false }).addTo(mapInstance);
    distanceLine = L.polyline([[mapGuess.lat, mapGuess.lon], targetLatLng], { color: '#805a62', weight: 2, dashArray: '7 7', opacity: .8 }).addTo(mapInstance);
    $('#map-distance').textContent = exactKm < 1
      ? `${Math.round(exactKm * 1000).toLocaleString()} m away`
      : `${Math.round(exactKm).toLocaleString()} km away`;
    $('#map-correct-location').textContent = `Correct location: ${place.title}`;
    $('#map-result').hidden = false;
    if (exactKm < 1) mapInstance.setView(targetLatLng, Math.max(mapInstance.getZoom(), 7));
    else mapInstance.fitBounds(L.latLngBounds([mapGuess.lat, mapGuess.lon], targetLatLng), { padding: [40, 40], maxZoom: 7 });
    if (progress.mapRound >= config.locations.length) {
      unlock(1);
      $('#map-feedback').textContent = `All map rounds complete. Your clue is YOUR. Total distance: ${progress.mapMeters.toLocaleString()} km.`;
    } else {
      $('#map-next').hidden = false;
      $('#map-feedback').textContent = 'Compare the two pins and your distance, then continue when ready.';
      save();
    }
  }

  function renderRarity() {
    const idx = Math.min(progress.rarityRound, config.prompts.length - 1);
    $('#rarity-label').textContent = `Prompt ${idx + 1} of ${config.prompts.length}: ${config.prompts[idx]}`;
    $('#depth-total').textContent = progress.depth;
    $('#depth-bar').style.width = `${Math.min(100, progress.depth / config.rarityGoal * 100)}%`;
    $('#rarity-answer').disabled = progress.clues[2];
    $('#rarity-form button').disabled = progress.clues[2];
    if (progress.clues[2]) {
      $('#rarity-feedback').textContent = `Treasure found! Your clue is BED. You reached ${progress.depth} meters.`;
      $('#rarity-label').textContent = 'You found the treasure!';
    } else if (progress.rarityRound === 0) {
      $('#rarity-feedback').textContent = 'Every answer takes you a little deeper.';
    }
  }

  function renderBirthdayLetter() {
    const container = $('#birthday-letter-content');
    const lines = Array.isArray(config.birthdayLetter) ? config.birthdayLetter.filter(line => String(line).trim()) : [];
    container.replaceChildren();
    if (lines.length) {
      lines.forEach(line => {
        const paragraph = document.createElement('p');
        paragraph.textContent = line;
        container.append(paragraph);
      });
    } else {
      const placeholder = document.createElement('p');
      placeholder.className = 'letter-placeholder';
      placeholder.textContent = 'Your personal birthday letter will go here. Add it in game-config.js before sharing the page.';
      container.append(placeholder);
    }
    $('#letter-signoff').textContent = config.birthdaySignoff || '';
    $('#letter-signoff').hidden = !config.birthdaySignoff;
  }

  function dive(event) {
    event.preventDefault();
    if (progress.clues[2]) return;
    const answer = $('#rarity-answer').value.trim().toLowerCase();
    if (!answer) return;
    const normalized = answer.replace(/[.!?]/g, '').replace(/\s+/g, ' ');
    const meters = config.answerDepths[normalized] || 45;
    progress.depth += meters;
    progress.rarityRound++;
    $('#rarity-answer').value = '';
    $('#rarity-feedback').textContent = `That answer takes you ${meters} meters deeper. The water is getting darker…`;
    if (progress.depth >= config.rarityGoal || progress.rarityRound >= config.prompts.length) {
      progress.depth = Math.max(progress.depth, config.rarityGoal);
      unlock(2);
    }
    save();
    renderRarity();
  }

  function resetAll() {
    progress = defaultProgress();
    guesses = [];
    guess = '';
    if (revealTimeout) window.clearTimeout(revealTimeout);
    revealTimeout = undefined;
    revealTriggered = false;
    renderProgress();
    drawWordGrid();
    feedback.textContent = 'Type a five-letter word to begin.';
    $('#map-feedback').textContent = 'Choose a spot on the map.';
    mapLocked = false;
    mapGuess = null;
    if (guessMarker && mapInstance) mapInstance.removeLayer(guessMarker);
    guessMarker = null;
    if (mapInstance) mapInstance.setView(config.mapStart.center, config.mapStart.zoom);
    renderMapRound();
    drawKeyboard();
    $('#rarity-answer').value = '';
    $('#depth-total').textContent = '0';
    $('#depth-bar').style.width = '0%';
    renderRarity();
    $('#reset-progress').blur();
  }

  $('#map-reset-view').addEventListener('click', () => {
    if (mapInstance) mapInstance.setView(config.mapStart.center, config.mapStart.zoom);
  });
  $('#map-submit').addEventListener('click', submitMapGuess);
  $('#map-next').addEventListener('click', renderMapRound);
  $('#rarity-form').addEventListener('submit', dive);
  $('#reset-progress').addEventListener('click', resetAll);
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (/^[a-z]$/i.test(event.key)) {
      event.preventDefault();
      addLetter(event.key.toUpperCase());
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      removeLetter();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      submitGuess();
    }
  });

  renderProgress();
  drawWordGrid();
  drawKeyboard();
  initializeMap();
  renderMapRound();
  renderRarity();
  renderBirthdayLetter();
  if (progress.wordWon) feedback.textContent = 'You already found UNDER. Your clue is saved.';
})();
