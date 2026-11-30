const API_URL = 'https://www.dnd5eapi.co/api/2014';
const STORAGE_KEY = 'arcaneSpellbookFavorites';
let searchRequest, detailsRequest;

// Original vector symbols for the eight schools of magic.
const magicSchools = {
    abjuration: '<path d="M50 23 L72 32 V50 Q70 66 50 77 Q30 66 28 50 V32 Z M50 35 V63 M39 49 H61"/>',
    conjuration: '<path d="M50 21 L57 42 L78 50 L57 58 L50 79 L43 58 L22 50 L43 42 Z M25 25 L34 34 M66 66 L75 75 M75 25 L66 34 M34 66 L25 75"/>',
    divination: '<path d="M19 50 Q50 13 81 50 Q50 87 19 50 Z"/><circle cx="50" cy="50" r="13"/><circle cx="50" cy="50" r="5" fill="currentColor"/>',
    enchantment: '<path d="M50 75 L25 50 C8 26 39 16 50 37 C61 16 92 26 75 50 Z M50 43 V60"/>',
    evocation: '<path d="M50 18 Q75 43 74 57 Q74 78 50 80 Q24 77 25 56 Q25 44 38 33 Q34 52 47 53 Q58 40 50 18 Z M50 55 Q65 70 50 76 Q37 70 50 55"/>',
    illusion: '<path d="M22 30 Q50 43 78 30 L74 58 Q63 76 50 61 Q37 76 26 58 Z M31 45 Q40 38 45 49 Q36 55 31 45 M69 45 Q60 38 55 49 Q64 55 69 45"/>',
    necromancy: '<path d="M50 22 C18 22 18 61 34 64 L37 77 H63 L66 64 C82 61 82 22 50 22 Z M43 77 V66 M57 77 V66 M47 61 L50 54 L53 61 Z"/><circle cx="37" cy="46" r="7" fill="currentColor"/><circle cx="63" cy="46" r="7" fill="currentColor"/>',
    transmutation: '<path d="M25 46 A26 26 0 0 1 73 36 L78 22 M73 36 L59 32 M75 54 A26 26 0 0 1 27 64 L22 78 M27 64 L41 68 M50 36 L64 50 L50 64 L36 50 Z"/>'
};

function schoolKey(name) {
    const key = String(name || '').toLowerCase();
    return Object.hasOwn(magicSchools, key) ? key : 'unknown';
}

function getSchoolIcon(name) {
    const symbol = magicSchools[schoolKey(name)] || '<path d="M50 25 L75 50 L50 75 L25 50 Z"/>';
    return `<svg class="school-icon" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke="currentColor">
        <circle cx="50" cy="50" r="46" stroke-width="1.5"/>
        <circle cx="50" cy="50" r="39" stroke-dasharray="2 5"/>
        <g stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${symbol}</g>
    </svg>`;
}

let favoriteSpells = loadFavorites();

// Register events once the document is ready.
$(document).ready(function () {
    Object.keys(magicSchools).forEach(function (key) {
        $('#schoolLegend').append($('<div>').addClass('school-badge ' + key)
            .append($(getSchoolIcon(key)), $('<span>').text(key[0].toUpperCase() + key.slice(1))));
    });
    displayFavorites();
    $('#searchForm').on('submit', function (event) {
        event.preventDefault();
        const term = $('#searchInput').val().trim();
        if (!term) { $('#searchMessage').text('Please enter a spell name.'); return; }
        searchSpells(term);
    });
    $('#spellResults').on('click', '.spell-item', function () {
        $('.spell-item').removeClass('active').attr('aria-pressed', 'false');
        $(this).addClass('active').attr('aria-pressed', 'true');
        getSpellDetails($(this).data('index'));
    });
    $('#favoriteSpells').on('click', '.favorite-name', function () {
        $('.spell-item').removeClass('active').attr('aria-pressed', 'false');
        getSpellDetails($(this).data('index'));
    });
    $('#favoriteSpells').on('click', '.remove-favorite', function () {
        removeFavorite($(this).data('index'));
    });
});

// AJAX CALL #1: Search by name.
function searchSpells(term) {
    if (searchRequest) searchRequest.abort();
    if (detailsRequest) detailsRequest.abort();
    $('#spellResults, #resultCount').empty();
    $('#spellDetails').stop(true, true).show().attr('class', '').empty()
        .append($('<p>').addClass('placeholder').text('Select a spell to view its details.'));
    $('#searchMessage').text('Searching the spellbook...');
    $('#searchButton').prop('disabled', true);
    searchRequest = $.ajax({
        url: API_URL + '/spells',
        method: 'GET',
        dataType: 'json',
        data: { name: term },
        timeout: 15000,
        success: function (data) {
            // Also enforce the partial-name match if the API ignores the filter.
            const spells = (data.results || []).filter(function (spell) {
                return spell.name.toLowerCase().includes(term.toLowerCase());
            });
            displaySearchResults(spells);
        },
        error: function (xhr, status) {
            if (status !== 'abort') $('#searchMessage').text('Unable to retrieve spells. Please try again.');
        },
        complete: function () { $('#searchButton').prop('disabled', false); }
    });
}

function displaySearchResults(spells) {
    $('#searchMessage').empty();
    $('#resultCount').text(spells.length + ' spell(s) found');
    const list = $('#spellResults').empty();
    if (!spells.length) $('#searchMessage').text('No matching spells were found.');
    $.each(spells, function (i, spell) {
        const button = $('<button>').attr({ type: 'button', 'aria-pressed': 'false' })
            .addClass('spell-item').text(spell.name).data('index', spell.index);
        list.append($('<li>').append(button));
    });
}

// AJAX CALL #2: Fetch individual spell details using its unique index.
function getSpellDetails(index) {
    if (detailsRequest) detailsRequest.abort();
    $('#spellDetails').stop(true, true).show().attr('class', '').empty()
        .append($('<p>').addClass('placeholder').text('Retrieving spell information...'));
    detailsRequest = $.ajax({
        url: API_URL + '/spells/' + encodeURIComponent(index),
        method: 'GET',
        dataType: 'json',
        timeout: 15000,
        success: displaySpellDetails,
        error: function (xhr, status) {
            if (status !== 'abort') $('#spellDetails').empty()
                .append($('<p>').addClass('error').text('Unable to retrieve spell details. Please try again.'));
        }
    });
}

function displaySpellDetails(spell) {
    const school = spell.school?.name || 'Unknown';
    const key = schoolKey(school);
    const details = $('#spellDetails').stop(true, true).empty().attr('class', key);
    const level = spell.level === 0 ? 'Cantrip' : 'Level ' + spell.level;
    details.append($('<h3>').addClass('spell-title').text(spell.name));
    details.append($('<div>').addClass('school-badge').append($(getSchoolIcon(key)), $('<span>').text(level + ' | ' + school)));
    const button = $('<button>').attr({ type: 'button', id: 'favoriteButton' })
        .addClass('favorite-button').data('index', spell.index)
        .on('click', function () { toggleFavorite(spell); });
    details.append($('<div>').append(button));
    updateFavoriteButton(spell.index);
    const grid = $('<div>').addClass('spell-info');
    addInfoBox(grid, 'Casting Time', spell.casting_time);
    addInfoBox(grid, 'Range', spell.range);
    addInfoBox(grid, 'Duration', spell.duration);
    addInfoBox(grid, 'Components', (spell.components || []).join(', '));
    addInfoBox(grid, 'Concentration', spell.concentration ? 'Yes' : 'No');
    addInfoBox(grid, 'Ritual', spell.ritual ? 'Yes' : 'No');
    details.append(grid);
    if (spell.material) details.append($('<h4>').text('Material Components'), $('<p>').text(spell.material));
    const description = $('<div>').addClass('spell-description');
    appendParagraphs(description, 'Description', spell.desc);
    details.append(description);
    appendParagraphs(details, 'At Higher Levels', spell.higher_level);
    if (spell.damage) {
        details.append($('<h3>').text('Damage Information'));
        if (spell.damage.damage_type) details.append($('<p>').text('Damage Type: ' + spell.damage.damage_type.name));
        const levels = spell.damage.damage_at_slot_level || spell.damage.damage_at_character_level;
        if (levels) $.each(levels, function (n, damage) {
            details.append($('<p>').text('Level ' + n + ': ' + damage));
        });
    }
    const classes = (spell.classes || []).map(c => c.name);
    details.append($('<h3>').text('Available Classes'), $('<p>').text(classes.join(', ') || 'Not specified'));
    details.hide().fadeIn(400);
}

function appendParagraphs(container, heading, paragraphs) {
    if (!paragraphs || !paragraphs.length) return;
    container.append($('<h3>').text(heading));
    $.each(paragraphs, function (i, paragraph) { container.append($('<p>').text(paragraph)); });
}

function addInfoBox(container, label, value) {
    container.append($('<div>').addClass('info-box').append($('<strong>').text(label), $('<span>').text(value || 'Not specified')));
}

// Favorites: browser storage, no database required.
function loadFavorites() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(saved) ? saved.filter(s => s && typeof s.index === 'string' && typeof s.name === 'string') : [];
    } catch (error) { return []; }
}

function saveFavorites(next) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        favoriteSpells = next;
        return true;
    } catch (error) {
        $('#favoriteMessage').text('Browser storage is unavailable. Your change was not saved.');
        return false;
    }
}

function isFavorite(index) {
    return favoriteSpells.some(spell => spell.index === index);
}

function toggleFavorite(spell) {
    if (isFavorite(spell.index)) { removeFavorite(spell.index); return; }
    const next = [...favoriteSpells, { index: spell.index, name: spell.name, level: spell.level, school: spell.school?.name || 'Unknown' }];
    if (saveFavorites(next)) {
        displayFavorites();
        updateFavoriteButton(spell.index);
        $('#favoriteMessage').text(spell.name + ' added to your spellbook.');
    }
}

function removeFavorite(index) {
    if (saveFavorites(favoriteSpells.filter(spell => spell.index !== index))) {
        displayFavorites();
        updateFavoriteButton(index);
        $('#favoriteMessage').text('Spell removed from your spellbook.');
    }
}

function updateFavoriteButton(index) {
    const button = $('#favoriteButton');
    if (button.data('index') !== index) return;
    const saved = isFavorite(index);
    button.toggleClass('saved', saved).attr('aria-pressed', String(saved))
        .text(saved ? '★ Remove from Spellbook' : '☆ Add to Spellbook');
}

function displayFavorites() {
    const list = $('#favoriteSpells').empty();
    $('#favoriteCount').text(favoriteSpells.length + ' saved spell(s)');
    if (!favoriteSpells.length) list.append($('<li>').addClass('muted').text('Your personal spellbook is empty.'));
    $.each(favoriteSpells, function (i, spell) {
        const key = schoolKey(spell.school);
        const open = $('<button>').attr('type', 'button').addClass('favorite-name').text(spell.name).data('index', spell.index);
        const remove = $('<button>').attr({ type: 'button', 'aria-label': 'Remove ' + spell.name }).addClass('remove-favorite').text('×').data('index', spell.index);
        list.append($('<li>').addClass('favorite-card ' + key).append($(getSchoolIcon(key)), open, remove));
    });
}
