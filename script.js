// Base URL for the D&D 5e API
const API_URL = "https://www.dnd5eapi.co/api/2014";


// ========================================
// Schools of Magic
// ========================================

const magicSchools = {

    abjuration: {
        color: "#60A5FA",
        symbol: `
            <path d="M50 23 L72 32 V50
            Q70 66 50 77 Q30 66 28 50 V32 Z"/>
            <path d="M50 35 V63 M39 49 H61"/>
        `
    },

    conjuration: {
        color: "#C084FC",
        symbol: `
            <path d="M50 21 L57 42 L78 50
            L57 58 L50 79 L43 58 L22 50
            L43 42 Z"/>
            <path d="M25 25 L34 34
            M66 66 L75 75 M75 25 L66 34
            M34 66 L25 75"/>
        `
    },

    divination: {
        color: "#EABF58",
        symbol: `
            <path d="M19 50 Q50 13 81 50
            Q50 87 19 50 Z"/>
            <circle cx="50" cy="50" r="13"/>
            <circle cx="50" cy="50" r="5"
                fill="currentColor"/>
        `
    },

    enchantment: {
        color: "#F472B6",
        symbol: `
            <path d="M50 75 L25 50
            C8 26 39 16 50 37
            C61 16 92 26 75 50 Z"/>
            <path d="M50 43 V60"/>
        `
    },

    evocation: {
        color: "#F97348",
        symbol: `
            <path d="M50 18 Q75 43 74 57
            Q74 78 50 80 Q24 77 25 56
            Q25 44 38 33 Q34 52 47 53
            Q58 40 50 18 Z"/>
            <path d="M50 55 Q65 70 50 76
            Q37 70 50 55"/>
        `
    },

    illusion: {
        color: "#A78BFA",
        symbol: `
            <path d="M22 30 Q50 43 78 30
            L74 58 Q63 76 50 61
            Q37 76 26 58 Z"/>
            <path d="M31 45 Q40 38 45 49
            Q36 55 31 45"/>
            <path d="M69 45 Q60 38 55 49
            Q64 55 69 45"/>
        `
    },

    necromancy: {
        color: "#4ADE80",
        symbol: `
            <path d="M50 22 C18 22 18 61 34 64
            L37 77 H63 L66 64
            C82 61 82 22 50 22 Z"/>
            <circle cx="37" cy="46" r="7"
                fill="currentColor"/>
            <circle cx="63" cy="46" r="7"
                fill="currentColor"/>
            <path d="M43 77 V66 M57 77 V66
            M47 61 L50 54 L53 61 Z"/>
        `
    },

    transmutation: {
        color: "#2DD4BF",
        symbol: `
            <path d="M25 46 A26 26 0 0 1 73 36
            L78 22 M73 36 L59 32"/>
            <path d="M75 54 A26 26 0 0 1 27 64
            L22 78 M27 64 L41 68"/>
            <path d="M50 36 L64 50
            L50 64 L36 50 Z"/>
        `
    }

};


// Generate a school of magic SVG icon

function getSchoolIcon(schoolName) {

    const key = String(schoolName || "").toLowerCase();

    const school = Object.hasOwn(magicSchools, key)
        ? magicSchools[key]
        : {
            color: "#C8A66A",
            symbol: '<path d="M50 25 L75 50 L50 75 L25 50 Z"/>'
        };

    return `
        <svg
            class="school-icon"
            viewBox="0 0 100 100"
            xmlns="http://www.w3.org/2000/svg"
            style="color: ${school.color}"
            aria-hidden="true">

            <circle
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"/>

            <circle
                cx="50"
                cy="50"
                r="39"
                fill="none"
                stroke="currentColor"
                stroke-dasharray="2 5"/>

            <g
                stroke="currentColor"
                stroke-width="2.5"
                fill="none"
                stroke-linecap="round"
                stroke-linejoin="round">

                ${school.symbol}

            </g>

        </svg>
    `;
}


// Track requests to prevent outdated results
let searchRequest;
let detailsRequest;

// jQuery Document Ready
$(document).ready(function () {

    // Register the search form event
    $("#searchForm").on("submit", function (event) {

        event.preventDefault();

        const searchTerm = $("#searchInput").val().trim();

        if (searchTerm === "") {
            $("#searchMessage").text("Please enter a spell name.");
            return;
        }

        searchSpells(searchTerm);

        
// Load saved favorites when the page opens

displayFavorites();


// Open a saved spell

$("#favoriteSpells").on(
    "click",
    ".favorite-name",
    function () {

        const spellIndex = $(this).data("index");

        $(".spell-item").removeClass("active");

        getSpellDetails(spellIndex);

    }
);


// Remove a saved spell

$("#favoriteSpells").on(
    "click",
    ".remove-favorite",
    function () {

        const spellIndex = $(this).data("index");

        removeFavorite(spellIndex);

    }
);

    });

    // Register click events for dynamically created spells
    $("#spellResults").on("click", ".spell-item", function () {

        const spellIndex = $(this).data("index");

        $(".spell-item").removeClass("active");
        $(this).addClass("active");

        getSpellDetails(spellIndex);
    });

});


// ========================================
// AJAX CALL #1: Search for matching spells
// ========================================

function searchSpells(searchTerm) {

    // Cancel previous requests
    if (searchRequest) {
        searchRequest.abort();
    }

    if (detailsRequest) {
        detailsRequest.abort();
    }

    $("#spellResults").empty();
    $("#resultCount").empty();

    $("#spellDetails").html(
        '<p class="placeholder">Select a spell to view its details.</p>'
    );

    $("#searchMessage").text("Searching the spellbook...");
    $("#searchButton").prop("disabled", true);

    searchRequest = $.ajax({

        url: API_URL + "/spells",

        method: "GET",

        dataType: "json",

        data: {
            name: searchTerm
        },

        success: function (data) {

            displaySearchResults(data.results);

        },

        error: function (xhr, status) {

            if (status !== "abort") {
                $("#searchMessage").text(
                    "Unable to retrieve spells. Please try again."
                );
            }

        },

        complete: function () {

            $("#searchButton").prop("disabled", false);

        }

    });

}


// ========================================
// Display search results
// ========================================

function displaySearchResults(spells) {

    $("#spellResults").empty();
    $("#searchMessage").empty();

    $("#resultCount").text(
        spells.length + " spell(s) found"
    );

    if (spells.length === 0) {

        $("#searchMessage").text(
            "No matching spells were found."
        );

        return;
    }

    $.each(spells, function (index, spell) {

        const button = $("<button>")
            .attr("type", "button")
            .addClass("spell-item")
            .text(spell.name)
            .data("index", spell.index);

        const listItem = $("<li>").append(button);

        $("#spellResults").append(listItem);

    });

}


// ========================================
// AJAX CALL #2: Retrieve individual details
// ========================================

function getSpellDetails(spellIndex) {

    if (detailsRequest) {
        detailsRequest.abort();
    }

    $("#spellDetails").html(
        '<p class="placeholder">Retrieving spell information...</p>'
    );

    detailsRequest = $.ajax({

        url: API_URL + "/spells/" +
            encodeURIComponent(spellIndex),

        method: "GET",

        dataType: "json",

        success: function (spell) {

            displaySpellDetails(spell);

        },

        error: function (xhr, status) {

            if (status !== "abort") {

                $("#spellDetails").html(
                    '<p class="error">Unable to retrieve spell details.</p>'
                );

            }

        }

    });

}


// ========================================
// Display detailed spell information
// ========================================

function displaySpellDetails(spell) {

   
    const details = $("#spellDetails");

    details.empty();

// Determine the school of magic

const school = spell.school?.name || "Unknown";

const schoolKey = school.toLowerCase();

const schoolColor = Object.hasOwn(magicSchools, schoolKey)
    ? magicSchools[schoolKey].color
    : "#C8A66A";

details.css("--school-color", schoolColor);


// Display spell name

    details.append(

    $("<h3>")
        .addClass("spell-title")
        .text(spell.name)

    );


// Determine spell level

    const level = spell.level === 0
        ? "Cantrip"
        : "Level " + spell.level;


// Create school of magic badge

const schoolBadge = $("<div>")
    .addClass("school-badge")
    .addClass(schoolKey);

schoolBadge.append(

    $(getSchoolIcon(schoolKey)),

    $("<span>").text(level + " | " + school)

);

details.append(schoolBadge);


// Create favorite spell button

const favoriteButton = $("<button>")

    .attr("type", "button")

    .attr("id", "favoriteButton")

    .addClass("favorite-button")

    .data("index", spell.index)

    .on("click", function () {

        toggleFavorite(spell);

    });

    details.append(
    $("<div>").append(favoriteButton)
    );

updateFavoriteButton(spell.index);

    );

    // Information Grid
    const infoGrid = $("<div>").addClass("spell-info");

    addInfoBox(infoGrid, "Casting Time", spell.casting_time);
    addInfoBox(infoGrid, "Range", spell.range);
    addInfoBox(infoGrid, "Duration", spell.duration);

    addInfoBox(
        infoGrid,
        "Components",
        (spell.components || []).join(", ")
    );

    addInfoBox(
        infoGrid,
        "Concentration",
        spell.concentration ? "Yes" : "No"
    );

    addInfoBox(
        infoGrid,
        "Ritual",
        spell.ritual ? "Yes" : "No"
    );

    details.append(infoGrid);

    // Material Components
    if (spell.material) {

        details.append(
            $("<h4>").text("Material Components"),
            $("<p>").text(spell.material)
        );

    }

    // Spell Description
    const description = $("<div>")
        .addClass("spell-description");

    description.append(
        $("<h3>").text("Description")
    );

    $.each(spell.desc || [], function (index, paragraph) {

        description.append(
            $("<p>").text(paragraph)
        );

    });

    details.append(description);

    // Higher Level Information
    if (spell.higher_level && spell.higher_level.length > 0) {

        details.append(
            $("<h3>").text("At Higher Levels")
        );

        $.each(spell.higher_level, function (index, paragraph) {

            details.append(
                $("<p>").text(paragraph)
            );

        });

    }

    // Damage Information
    if (spell.damage) {

        details.append(
            $("<h3>").text("Damage Information")
        );

        if (spell.damage.damage_type) {

            details.append(
                $("<p>").text(
                    "Damage Type: " + spell.damage.damage_type.name
                )
            );

        }

        const damageLevels =
            spell.damage.damage_at_slot_level ||
            spell.damage.damage_at_character_level;

        if (damageLevels) {

            $.each(damageLevels, function (level, damage) {

                details.append(
                    $("<p>").text(
                        "Level " + level + ": " + damage
                    )
                );

            });

        }

    }

    // Character Classes
    const classes = (spell.classes || []).map(function (characterClass) {

        return characterClass.name;

    });

    details.append(
        $("<h3>").text("Available Classes"),
        $("<p>").text(
            classes.length > 0
                ? classes.join(", ")
                : "Not specified"
        )
    );

    // Fade-in effect
    details.hide().fadeIn(400);

}


// ========================================
// Helper Function: Create information boxes
// ========================================

function addInfoBox(container, label, value) {

    const box = $("<div>").addClass("info-box");

    box.append(
        $("<strong>").text(label),
        $("<span>").text(value || "Not specified")
    );

    container.append(box);

}

                
// ========================================
// Favorite Spells - Local Storage
// ========================================

const STORAGE_KEY = "arcaneSpellbookFavorites";

let favoriteSpells = loadFavorites();


// Load previously saved spells

function loadFavorites() {

    try {

        const saved = localStorage.getItem(STORAGE_KEY);

        const spells = saved ? JSON.parse(saved) : [];

        return Array.isArray(spells) ? spells : [];

    } catch (error) {

        console.error("Unable to load favorites:", error);

        return [];

    }

}


// Save favorites to localStorage

function saveFavorites() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(favoriteSpells)
        );

        return true;

    } catch (error) {

        $("#favoriteMessage").text(
            "Browser storage is unavailable."
        );

        return false;

    }

}


// Check if a spell is already saved

function isFavorite(spellIndex) {

    return favoriteSpells.some(function (spell) {

        return spell.index === spellIndex;

    });

}


// Add or remove a favorite spell

function toggleFavorite(spell) {

    const previousFavorites = [...favoriteSpells];

    const alreadySaved = isFavorite(spell.index);

    if (alreadySaved) {

        favoriteSpells = favoriteSpells.filter(
            function (favorite) {

                return favorite.index !== spell.index;

            }
        );

    } else {

        favoriteSpells.push({

            index: spell.index,
            name: spell.name,
            level: spell.level,
            school: spell.school?.name || "Unknown"

        });

    }

    if (!saveFavorites()) {

        favoriteSpells = previousFavorites;

        return;

    }

    $("#favoriteMessage").text(
        alreadySaved
            ? spell.name + " removed from your spellbook."
            : spell.name + " added to your spellbook."
    );

    displayFavorites();

    updateFavoriteButton(spell.index);

}


// Display saved spells

function displayFavorites() {

    const list = $("#favoriteSpells");

    list.empty();

    $("#favoriteCount").text(
        favoriteSpells.length + " saved spell(s)"
    );

    if (favoriteSpells.length === 0) {

        list.append(
            $("<li>")
                .addClass("favorite-empty")
                .text("Your personal spellbook is empty.")
        );

        return;

    }

    $.each(favoriteSpells, function (index, spell) {

        const school = String(
            spell.school || ""
        ).toLowerCase();

        const card = $("<li>")
            .addClass("favorite-card")
            .addClass(school);

        const icon = $(getSchoolIcon(school));

        const spellButton = $("<button>")
            .attr("type", "button")
            .addClass("favorite-name")
            .text(spell.name)
            .data("index", spell.index);

        const removeButton = $("<button>")
            .attr("type", "button")
            .attr("aria-label", "Remove " + spell.name)
            .addClass("remove-favorite")
            .text("×")
            .data("index", spell.index);

        card.append(
            icon,
            spellButton,
            removeButton
        );

        list.append(card);

    });

}


// Update the favorite button appearance

function updateFavoriteButton(spellIndex) {

    const button = $("#favoriteButton");

    if (button.data("index") !== spellIndex) {
        return;
    }

    const saved = isFavorite(spellIndex);

    button.toggleClass("saved", saved);

    button.attr("aria-pressed", String(saved));

    button.text(
        saved
            ? "★ Remove from Spellbook"
            : "☆ Add to Spellbook"
    );

}


// Remove a saved spell

function removeFavorite(spellIndex) {

    const previousFavorites = [...favoriteSpells];

    favoriteSpells = favoriteSpells.filter(
        function (spell) {

            return spell.index !== spellIndex;

        }
    );

    if (!saveFavorites()) {

        favoriteSpells = previousFavorites;

        return;

    }

    displayFavorites();

    updateFavoriteButton(spellIndex);

    $("#favoriteMessage").text(
        "Spell removed from your spellbook."
    );

}
