// Base URL for the D&D 5e API
const API_URL = "https://www.dnd5eapi.co/api/2014";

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

    // Spell Name
    details.append(
        $("<h3>").text(spell.name)
    );

    // Spell Level and School
    const level = spell.level === 0
        ? "Cantrip"
        : "Level " + spell.level;

    const school = spell.school?.name || "Unknown";

    details.append(
        $("<p>")
            .addClass("spell-subtitle")
            .text(level + " | " + school)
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
