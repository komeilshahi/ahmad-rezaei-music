```javascript
"use strict";

/* =========================================
   1. Navigation Menu
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const overlay = document.querySelector(".overlay");
    const openButton = document.querySelector(".menu-open");
    const closeButton = document.querySelector(".menu-close");

    // Stop if required elements do not exist
    if (!overlay || !openButton || !closeButton) {
        return;
    }


    /* =====================================
       2. Menu State
    ===================================== */

    let isMenuOpen = false;

    const menuLinks = overlay.querySelectorAll("nav a");


    /* =====================================
       3. Open Menu
    ===================================== */

    const openMenu = () => {

        if (isMenuOpen) return;

        isMenuOpen = true;

        overlay.classList.add("open");

        overlay.setAttribute("aria-hidden", "false");

        overlay.removeAttribute("inert");

        openButton.setAttribute("aria-expanded", "true");

        document.body.classList.add("menu-visible");

        // Move keyboard focus to close button
        closeButton.focus();

    };


    /* =====================================
       4. Close Menu
    ===================================== */

    const closeMenu = () => {

        if (!isMenuOpen) return;

        isMenuOpen = false;

        overlay.classList.remove("open");

        overlay.setAttribute("aria-hidden", "true");

        overlay.setAttribute("inert", "");

        openButton.setAttribute("aria-expanded", "false");

        document.body.classList.remove("menu-visible");

        // Return focus to menu button
        openButton.focus();

    };


    /* =====================================
       5. Event Listeners
    ===================================== */

    // Open menu
    openButton.addEventListener("click", openMenu);


    // Close menu
    closeButton.addEventListener("click", closeMenu);


    // Close with Escape key
    document.addEventListener("keydown", (event) => {

        if (!isMenuOpen) return;

        if (event.key === "Escape") {

            event.preventDefault();

            closeMenu();

        }

    });


    // Close after clicking a navigation link
    menuLinks.forEach((link) => {

        link.addEventListener("click", closeMenu);

    });


    /* =====================================
       6. Keyboard Focus Management
    ===================================== */

    overlay.addEventListener("keydown", (event) => {

        if (event.key !== "Tab" || !isMenuOpen) return;

        const focusableElements = overlay.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

        const firstElement = focusableElements[0];

        const lastElement = focusableElements[focusableElements.length - 1];

        if (!firstElement || !lastElement) return;

        // Shift + Tab
        if (event.shiftKey && document.activeElement === firstElement) {

            event.preventDefault();

            lastElement.focus();

        }

        // Tab
        else if (!event.shiftKey && document.activeElement === lastElement) {

            event.preventDefault();

            firstElement.focus();

        }

    });

});
```