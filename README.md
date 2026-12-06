# Third Rail Talent — website concept

Live preview: https://stevenjeans.github.io/third-rail-talent/

One-page pitch site for Third Rail Talent, built by Automative. Plain HTML, CSS and JavaScript. No build step.

## Preview locally

    python3 -m http.server 8080

Then open http://localhost:8080/

## Edit content

- People (roster and agents): `js/data.js`
- All other wording: `index.html`
- Photos: `img/` (3:4 portrait JPGs; keep the same file names)

## Forms

Forms send through Web3Forms. Until a key is added in `js/config.js` they run in demo mode
(they show the success message but send nothing).

## Before this becomes the real site

1. Put the Web3Forms key in `js/config.js`.
2. In `index.html`, delete the line `<meta name="robots" content="noindex">`.
3. In `index.html`, delete the line `<p class="hero__concept">Website concept by Automative</p>`
   and change `Website concept · Site by` to `Site by` in the footer.
4. Replace the photos in `img/` with originals from the client.
