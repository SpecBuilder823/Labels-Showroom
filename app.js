// SHARED HELPERS

const by = (id) => document.getElementById(id);

const uid = () => crypto.randomUUID();



// ==========================================
// EMCO WAREHOUSE CONFIGURATION
// ==========================================

const warehouse = Object.freeze({

    id: '823',

    city: 'Victoria, BC',

    storageKey: 'ensuite.labels.v1'

});


// PRESERVE EXISTING QR FILE NAMES

const room = '';


// DISABLE SHOWROOM SWITCHING BY URL

if (

    new URLSearchParams(
        location.search
    ).has('showroom')

) {

    const link = document.createElement('a');

    link.href = location.pathname;

    link.textContent =
        'Open Victoria · Warehouse 823';

    document.body.replaceChildren(link);

    throw new Error(
        'Showroom links are disabled.'
    );

}


// ==========================================
// WAREHOUSE HEADER
// ==========================================

const badge = document.createElement('strong');

badge.textContent =

    warehouse.city +

    ' · ' +

    warehouse.id;

badge.style.cssText = `

    color: #E4C58A;

    font-size: 13px;

`;

document.querySelector(
    'header .brand'
).after(badge);


// ==========================================
// WAREHOUSE SETTINGS
// ==========================================

const info = document.createElement('button');

info.textContent = 'Warehouse settings';

info.onclick = () => {

    closeSettings();

    popup(

        'Warehouse settings',

        `

        <b>The Ensuite · ${warehouse.city}</b>

        <p>
            Warehouse code: ${warehouse.id}
        </p>

        <p>
            Pricing source: M3 Excel import
        </p>

        <p>
            Storage: This browser only
        </p>

        <p>
            Team sync: Not connected
        </p>

        `

    );

};

by('settingsMenu')
    .firstElementChild
    .after(info);


// ==========================================
// WAREHOUSE DATA STORAGE
// ==========================================

const workspace = {

    load() {

        const raw = localStorage.getItem(

            warehouse.storageKey

        );

        const data = raw

            ? JSON.parse(raw)

            : structuredClone(initial);


        // VALIDATE WAREHOUSE

        if (

            'warehouseId' in data &&

            data.warehouseId !== warehouse.id

        ) {

            document.body.textContent =

                'Warehouse mismatch. Data unchanged.';

            throw new Error(
                'Warehouse mismatch'
            );

        }


        // IDENTIFY CURRENT WAREHOUSE

        data.warehouseId = warehouse.id;

        return data;

    },


    // SAVE WAREHOUSE DATA

    save(data) {

        localStorage.setItem(

            warehouse.storageKey,

            JSON.stringify(data)

        );

    }

};


const esc = (x) =>
    String(x ?? '').replace(
        /[&<>"']/g,
        (c) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[c]
    );

const money = (x) =>
    x === ''
        ? ''
        : Number(x).toLocaleString('en-CA', {
            style: 'currency',
            currency: 'CAD'
        });


// DEFAULT SECTIONS AND SAMPLE PRODUCT

const initial = {

    sections: [
        {
            id: 'bath',
            name: 'Bathroom faucets'
        },
        {
            id: 'kitchen',
            name: 'Kitchen sinks'
        },
        {
            id: 'shower',
            name: 'Shower systems'
        }
    ],

    items: [
        {
            id: '01',
            section: 'bath',
            brand: 'Demo',
            name: 'Single-hole bathroom faucet',
            model: 'DEMO-01',
            spec: '',
            guide: '',
            video: '',

            variants: [
                'Brushed Brass',
                'Matte Black',
                'Chrome',
                'Brushed Nickel'
            ].map((finish, i) => ({

                finish,

                sku: 'DEMO-01-' + [
                    'BB',
                    'MB',
                    'CH',
                    'BN'
                ][i],

                price: [
                    '495',
                    '455',
                    '365',
                    '475'
                ][i],

                eta: [
                    '2–3 weeks',
                    '1–2 weeks',
                    '3–5 business days',
                    '4–6 weeks'
                ][i],

                image: 'f' + i + '.webp'

            }))
        }
    ],

    url: '',
    size: '90',
    price: false

};


// WORKSPACE STATE

let db = workspace.load();

let filter = '';

let selected = db.items[0]?.id;

let checked = new Set();

let shown = [];

// ==========================================
// COLLAPSIBLE SECTIONS
// ==========================================

const sectionState = new Map();

function toggleSection(id) {

    const isOpen =
        sectionState.get(id) ?? Boolean(filter);

    sectionState.set(id, !isOpen);

    render();

}

const modal = by('modal');

const item = (id) =>
    db.items.find((p) => p.id === id);

const sec = (id) =>
    db.sections.find((s) => s.id === id);


// LOCAL STORAGE

function save() {

    try {

        workspace.save(db);

    } catch {

        alert(
            'Storage unavailable. Export a backup before leaving.'
        );

    }

    render();

}


// DIALOGS AND FORM FIELDS

function popup(title, body, cb) {

    modal.innerHTML =
        '<form>' +
            '<div class="row">' +
                '<h2>' + esc(title) + '</h2>' +
                '<button type="button" ' +
                    'aria-label="Close" ' +
                    'onclick="modal.close()">✕</button>' +
            '</div>' +
            body +
        '</form>';

    modal.querySelector('form').onsubmit = (e) => {

        e.preventDefault();

        if (cb && cb(new FormData(e.target)) !== false) {

            modal.close();

        }

    };

    modal.showModal();

}


// INPUT FIELD CONFIGURATION

function field(
    n,
    l,
    v = '',
    req = false,
    len = 80,
    t = 'text'
) {

    return (
        '<label>' +
            l +
            '<input name="' + n +
            '" value="' + esc(v) +
            '" maxlength="' + len +
            '" type="' + t + '" ' +

            (req
                ? 'required pattern=".*\\S.*" '
                : '') +

            (t === 'url'
                ? 'pattern="https://.+" placeholder="https://"'
                : '') +

            '>' +
        '</label>'
    );

}


// SECTION MANAGEMENT

function sectionForm(id) {

    const s = sec(id);

    popup(

        s ? 'Edit section' : 'New section',

        field(
            'title',
            'Section name',
            s?.name,
            true,
            48
        ) +

        '<div class="controls">' +

            (s
                ? '<button type="button" ' +
                  'class="danger" ' +
                  'onclick="removeSection()">' +
                  'Delete section</button>'
                : '') +

            '<button class="dark end">' +
                'Save section' +
            '</button>' +

        '</div>',

        (f) => {

            const name = f.get('title').trim();

            // Prevent duplicate section names

            if (
                db.sections.some(
                    (v) =>
                        v.id !== id &&
                        v.name.toLowerCase() === name.toLowerCase()
                )
            ) {

                alert('That section already exists.');

                return false;

            }

            // Update existing section

            if (s) {

                s.name = name;

            } else {

                // Create new section

                filter = uid();

                db.sections.push({
                    name,
                    id: filter
                });

                by('search').value = '';

            }

            save();

        }

    );

    // DELETE FROM THE EDIT WINDOW

    window.removeSection = () => deleteSection(id);

}


// ==========================================
// DELETE SECTION AND ASSOCIATED LABELS
// ==========================================

function deleteSection(id) {

    const section = sec(id);

    if (!id || !section) return;


    // COUNT PRODUCTS IN SELECTED SECTION

    const count = db.items.filter(

        p => p.section === id

    ).length;


    // CONFIRMATION MESSAGE

    const message = count

        ? `Delete "${section.name}" and all ${count} product records in it?`

        : `Delete the empty section "${section.name}"?`;


    // REQUEST CONFIRMATION

    if (

        !confirm(

            message +

            '\n\nThis cannot be undone.'

        )

    ) {

        return;

    }


    // REMOVE PRODUCTS FROM SELECTED SECTION

    db.items = db.items.filter(

        p => p.section !== id

    );


    // REMOVE SECTION

    db.sections = db.sections.filter(

        s => s.id !== id

    );


    // CLOSE ACTIVE WINDOW

    if (modal.open) {

        modal.close();

    }


    // RESET WORKSPACE

    filter = '';

    selected = db.items[0]?.id;

    checked.clear();

    by('search').value = '';

    by('paper').replaceChildren();


    // SAVE CHANGES

    save();

}

// PRODUCT MANAGEMENT
// FINISHES AND VARIANTS

function variant(v = {}) {

    return (

        '<div class="variant">' +

            '<div class="row">' +

                '<b>Finish</b>' +

                '<button type="button" ' +
                    'class="plain danger" ' +

                    "onclick=\"if(document.querySelectorAll('.variant').length>1)" +
                    "this.closest('.variant').remove();" +
                    "else alert('Keep at least one finish.')\">" +

                    'Remove' +

                '</button>' +

            '</div>' +

            '<div class="grid">' +

        // CUSTOM FINISH COLOUR
  
                field(
    'finish',
    'Finish name (auto-detect if empty)',
    v.finish,
    false,
    32
) +
// CUSTOM FINISH COLOUR

field(
    'colour',
    'Swatch HEX (optional)',
    v.colour,
    false,
    7
) +
        
                field(
                    'sku',
                    'Finish SKU',
                    v.sku,
                    false,
                    42
                ) +

                '<label>Price (CAD)' +

                    '<input type="number" ' +
                    'name="price" ' +
                    'min="0" ' +
                    'max="9999999" ' +
                    'step=".01" ' +
                    'value="' + esc(v.price) + '">' +

                '</label>' +

                field(
                    'eta',
                    'Availability / ETA',
                    v.eta
                ) +

            '</div>' +

            field(
                'image',
                'Photo URL',
                v.image?.startsWith('https:')
                    ? v.image
                    : '',
                false,
                2000,
                'url'
            ) +

            '<input type="hidden" ' +
            'name="sample" value="' +

            (/^f[0-3]\.webp$/.test(v.image)
                ? v.image
                : '') +

            '">' +

        '</div>'

    );

}


// CREATE AND EDIT LABELS

function edit(id, section) {

    if (!db.sections.length) {

        return sectionForm();

    }

    const p = item(id) || {};

    const s = p.section || section || filter;

    popup(

        id ? 'Edit label' : 'New label',


        // SECTION SELECTION

        '<label>Section' +

            '<select name="section">' +

                db.sections
                    .map(
                        (v) =>
                            '<option value="' +
                            v.id +
                            '" ' +

                            (v.id === s
                                ? 'selected'
                                : '') +

                            '>' +

                            esc(v.name) +

                            '</option>'
                    )
                    .join('') +

            '</select>' +

        '</label>' +


        // PRODUCT INFORMATION

        '<div class="grid">' +

            field(
                'brand',
                'Brand',
                p.brand,
                true,
                30
            ) +

            field(
                'model',
                'Display model',
                p.model,
                true,
                35
            ) +

        '</div>' +

        field(
            'name',
            'Product name',
            p.name,
            true,
            60
        ) +


        // PRODUCT FINISHES

        '<div id="variants">' +

            (p.variants || [{}])
                .map(variant)
                .join('') +

        '</div>' +

        '<button type="button" ' +

            "onclick=\"by('variants').insertAdjacentHTML(" +
            "'beforeend',variant())\">" +

            '＋ Add finish' +

        '</button>' +


        // DOCUMENTS AND VIDEOS

        '<details>' +

            '<summary>Documents & video</summary>' +

            ['spec', 'guide', 'video']

                .map((k, i) =>

                    field(

                        k,

                        [
                            'Specification sheet',
                            'Installation guide',
                            'Video'
                        ][i] + ' URL',

                        p[k],
                        false,
                        2000,
                        'url'

                    )

                )

                .join('') +

        '</details>' +


        // SAVE AND DELETE BUTTONS

        '<div class="controls">' +

            (id

                ? '<button type="button" ' +
                  'class="danger" ' +
                  'onclick="removeLabel()">' +
                  'Delete label</button>'

                : '') +

            '<button class="dark end">' +

                'Save label' +

            '</button>' +

        '</div>',


        // SAVE PRODUCT INFORMATION

        (f) => {

            const obj = (keys, i = 0) =>

                Object.fromEntries(

                    keys.split(' ').map(

                        (k) => [
                            k,
                            f.getAll(k)[i].trim()
                        ]

                    )

                );

            const next = {

                id: id || uid(),

                ...obj(
                    'section brand model name spec guide video'
                ),

                variants: f
                    .getAll('finish')
                    .map((_, i) => {

                        const v = obj(
                            'finish colour sku price eta image',
                            i
                        );

                        v.image ||= f.getAll('sample')[i];

                        return v;

                    })

            };


            // PREVENT DUPLICATE PRODUCTS

            if (

                db.items.some(

                    (v) =>

                        v.section === next.section &&

                        v.id !== id &&

                        v.model.toLowerCase() ===
                        next.model.toLowerCase() &&

                        v.brand.toLowerCase() ===
                        next.brand.toLowerCase()

                )

            ) {

                alert(
                    'This brand and model already exist in the section.'
                );

                return false;

            }


            // UPDATE OR CREATE PRODUCT

            if (id) {

                Object.assign(p, next);

            } else {

                db.items.push(next);

            }

            selected = next.id;

            if (filter) {

                filter = next.section;

            }

            by('search').value = '';

            save();

        }

    );


    // DELETE LABEL

    window.removeLabel = () => {

        if (
            confirm(
                'Delete this label and all its finishes?'
            )
        ) {

            db.items = db.items.filter(
                (v) => v.id !== id
            );

            checked.delete(id);

            modal.close();

            save();

        }

    };

}


// SECTION FILTERS

function choose(id) {

    filter = id;

    by('search').value = '';

    checked.clear();

    // RESET SECTION VISIBILITY

    sectionState.clear();

    render();

}


// MAIN DISPLAY AND LABEL LIST

function render() {


    // SIDEBAR NAVIGATION

    by('nav').innerHTML = [

        {
            name: 'All labels',
            id: ''
        },

        ...db.sections

    ]

        .map(

            (s) =>

                `<button class="${
                    filter === s.id ? 'active' : ''
                }"` +

                ` onclick="choose('${s.id}')">` +

                `${esc(s.name)} ` +

                `<b>${
                    db.items.filter(
                        (p) => !s.id || p.section === s.id
                    ).length
                }</b>` +

                `</button>`

        )

        .join('');

        // ==========================================
    // DELETE SECTION BUTTON
    // ==========================================

    if (filter && sec(filter)) {

        const btn = document.createElement('button');

        btn.type = 'button';

        btn.textContent = 'Delete section';


        // BUTTON APPEARANCE

        btn.style.color = '#E9A595';

        btn.style.fontSize = '13px';


        // DELETE SELECTED SECTION

        btn.onclick = () => deleteSection(filter);


        // POSITION BELOW ACTIVE SECTION

        by('nav')
            .querySelector('.active')
            .after(btn);

    }

    // SEARCH PRODUCTS

    const q = by('search')
        .value
        .toLowerCase()
        .trim();

    shown = db.items.map(withCatalogue).filter(

        (p) =>

            (!filter || p.section === filter) &&

            [
                p.name,
                p.model,
                p.brand,

                ...p.variants.flatMap(
                    (v) => [v.sku, v.finish]
                )

            ]

                .join(' ')
                .toLowerCase()
                .includes(q)

    );


    // SELECT AVAILABLE PRODUCT

    if (
        !shown.some((p) => p.id === selected)
    ) {

        selected = shown[0]?.id;

    }


    // DISPLAY SECTIONS AND PRODUCTS

    by('list').innerHTML =

        db.sections

            .filter(
                (s) => !filter || s.id === filter
            )

            .map((s) => {

                let rows = shown.filter(
                    (p) => p.section === s.id
                );

                if (!rows.length && q) {

                    return '';

                }

                // SECTION VISIBILITY

const expanded =
    Boolean(q) ||
    (
        sectionState.get(s.id) ??
        Boolean(filter)
    );

                return (

                    `<div class="group">` +

                        `<div class="row">` +

                            `<button
    type="button"
    class="plain"
    aria-expanded="${expanded}"
    ${q ? 'disabled' : ''}
    onclick="toggleSection('${s.id}')"
    style="
        display:flex;
        align-items:center;
        gap:12px;
        flex:1;
        min-width:0;
        text-align:left;
        background:transparent;
        border:none;
        padding:8px 0;
        opacity:1;
    "
>
    <span style="
        color:#b18b49;
        font-size:18px;
        width:14px;
        flex-shrink:0;
    ">
        ${expanded ? '▾' : '▸'}
    </span>

    <b style="
        color:#171717;
        font-size:15px;
    ">
        ${esc(s.name)}
    </b>

    <span style="
        background:#eee9df;
        color:#80632d;
        padding:4px 9px;
        border-radius:20px;
        font-size:12px;
        font-weight:600;
    ">
        ${rows.length}
    </span>

</button>` +

                            `<div style="display:flex">` +

                                `<button class="plain"` +

                                    ` onclick="sectionForm('${s.id}')">` +

                                    `Edit` +

                                `</button>` +

                                `<button class="plain"` +

                                    ` onclick="edit(null,'${s.id}')">` +

                                    `＋ Label` +

                                `</button>` +

                            `</div>` +

                        `</div>` +


                       // PRODUCT ROWS

(
    !expanded ? '' :

    rows
        .map(

                                    (p) =>

                                        `<div class="item ${
                                            selected === p.id
                                                ? 'on'
                                                : ''
                                        }">` +


                                            // PRINT CHECKBOX

                                            `<input type="checkbox"` +

                                            ` aria-label="Select ${
                                                esc(p.model)
                                            } for printing" ` +

                                            `${
                                                checked.has(p.id)
                                                    ? 'checked'
                                                    : ''
                                            }` +

                                            ` onchange="toggleLabel('${p.id}', this.checked)">` +

                                            // PRODUCT SELECTION

                                            `<button class="pick"` +

                                            ` onclick="selected='${p.id}';render()">` +


                                                // PRODUCT IMAGE

                                                (

                                                    p.variants[0].image

                                                        ? '<img alt="" src="' +
                                                          esc(p.variants[0].image) +
                                                          '">'

                                                        : '<span class="tile">' +
                                                          esc(p.brand[0]) +
                                                          '</span>'

                                                ) +


                                                // PRODUCT DESCRIPTION

                                                `<span>` +

                                                    `<small>${
                                                        esc(
                                                            p.brand.toUpperCase()
                                                        )
                                                    }</small>` +

                                                    `<b>${esc(p.name)}</b>` +

                                                    `<span class="dim">` +

                                                        `${esc(p.model)} · ` +

                                                        `${p.variants.length} finish${
                                                            p.variants.length > 1
                                                                ? 'es'
                                                                : ''
                                                        }` +

                                                    `</span>` +

                                                `</span>` +

                                            `</button>` +


                                            // EDIT PRODUCT BUTTON

                                            `<button class="plain"` +

                                            ` onclick="edit('${p.id}')">` +

                                                `Edit` +

                                            `</button>` +

                                        `</div>`

                                )

                                .join('') ||

                            '<div class="empty dim">No labels yet</div>'

                        ) +

                    '</div>'

                );

            })

            .join('') ||

        '<p>No labels found.</p>';


    // LABEL PREVIEW

    const p = item(selected);

    by('preview').innerHTML = p

        ? card(p) +

            '<div class="controls">' +

                '<button class="dark" ' +
                    'onclick="customer()">' +
                    'Customer view ↗' +
                '</button>' +

                '<button onclick="printSet(true)">' +
                    'Print one' +
                '</button>' +

            '</div>'

        : '<p>Select or create a label to preview it.</p>';


    // CURRENT PRINT SETTINGS

     

    by('price').checked = db.price;

    by('hint').textContent = !p

        ? ''

        : productLink(p)

            ? 'Publish or update ' +
              fileName(p) +
              ' before printing.'

            : 'No verified product page. No QR.';


// CHECK FOR PRICE UPDATES

priceAlerts();


// UPDATE PRINT COUNTER

printCount();

}

// PRINT SELECTION
// ==========================================
// INDIVIDUAL LABEL SELECTION
// ==========================================

function toggleLabel(id, on) {

    if (on) {

        checked.add(id);

    } else {

        checked.delete(id);

    }

    printCount();

}

function printCount() {

    const rows = checked.size

        ? db.items.filter(
            p => checked.has(p.id)
        )

        : shown;


    // COUNT ALL PRINT COPIES

    const n = rows.reduce(

        (sum, p) => sum + copies(p),

        0

    );


    // UPDATE PRINT BUTTON

    by('print').disabled = !n;

    by('print').textContent =

        'Print ' +

        (checked.size ? 'selected' : 'labels') +

        ' (' + n + ')';

}


// QR CODE GENERATION


function qr(id) {

    const link = productLink(
        item(id)
    );

    if (!link) return '';


const q = new QR(0, 0);

    q.addData(link);

    q.make();

    let n = q.getModuleCount();

    let path = '';

    for (let y = 0; y < n; y++) {

        for (let x = 0; x < n; x++) {

            if (q.isDark(y, x)) {

                path += 'M' + x + ' ' + y + 'h1v1h-1z';

            }

        }

    }

    return (

        '<svg viewBox="-4 -4 ' +

        (n + 8) +

        ' ' +

        (n + 8) +

        '" shape-rendering="crispEdges">' +

            '<path d="' + path + '"/>' +

        '</svg>'

    );

}

// ==========================================
// LABEL CONFIGURATION
// ==========================================


// FINISH COLOUR DATABASE

const finishColours = {

        // BLANCO FINISHES

    'satin dark steel': '#55585A',

    'satin platinum': '#B8B5AE',

    'café': '#59483B',

    'volcano gray': '#85827E',

    'matte black': '#252525',
    'black': '#181818',

    'chrome': '#C5C9CB',
    'polished chrome': '#D5D8DA',

    'brushed nickel': '#AAA69E',
    'polished nickel': '#C6BFB2',

    'stainless steel': '#989D9E',
    'brushed stainless steel': '#A6A8A5',

    'satin gold': '#CAA45F',
    'brushed gold': '#CBA664',
    'brushed brass': '#C5A36B',
    'polished brass': '#D6AF58',

    'champagne bronze': '#BCA17B',
    'brushed bronze': '#947451',
    'oil rubbed bronze': '#45362F',

    'gunmetal': '#555759',

    'white': '#FFFFFF',
    'soft white': '#F2EFE8',
    'matte white': '#F6F6F4',

    'anthracite': '#383838',
    'cinder': '#66635F',
    'truffle': '#A39889',
    'cafe brown': '#59483B',
    'coal black': '#202020',
    'volcano grey': '#85827E',
    'concrete grey': '#A9A8A4',
        // BLANCO METALLIC FINISHES

    'pvd steel': '#999E9F',

    // BLANCO DUAL FINISHES

    'pvd steel/white':
        'linear-gradient(135deg, #999E9F 50%, #FFFFFF 50%)',

    'pvd steel/coal black':
        'linear-gradient(135deg, #999E9F 50%, #202020 50%)',

    'chrome/white':
        'linear-gradient(135deg, #C5C9CB 50%, #FFFFFF 50%)',

    'chrome/coal black':
        'linear-gradient(135deg, #C5C9CB 50%, #202020 50%)',

};


// ==========================================
// PRINTED LABEL LAYOUT
// ==========================================

function card(p) {

        // AUTOMATIC PRODUCT IDENTIFICATION

    p = withCatalogue(p);

    // DISPLAY PRODUCT VARIANT

    const v = p.variants[0];


    // IDENTIFY AVAILABLE FINISHES

    const finishes = new Map();

    for (const x of p.variants) {

        const name = x.finish
            .trim()
            .toLowerCase();

        if (!name) continue;


        // CUSTOM OR AUTOMATIC COLOUR

        const colour =

            /^#[0-9a-f]{6}$/i.test(x.colour)

                ? x.colour

                : finishColours[name];

        finishes.set(name, colour);

    }


    // COUNT UNIQUE FINISHES

    const n = finishes.size;


    // FINISH OR COLOUR DESCRIPTION

    const finishType =

        p.sink || /sink|precis/i.test(p.name)

            ? 'colours'

            : 'finishes';


    // GENERATE COLOUR SWATCHES

    const dots = n > 1

        ? [...finishes]

            .slice(0, 10)

            .map(([name, colour]) => `

                <i
                    title="${esc(name)}"
                    style="background:${colour || 'none'}"
                >
                    ${colour ? '' : '?'}
                </i>

            `)

            .join('')

        : '';


    // GENERATE LABEL

    return `

        <div class="wrap">

            <div class="card">


                <!-- LEFT PRODUCT INFORMATION -->

                <div class="info">


                    <!-- EMCO SKU -->

                    <span class="sku">

                        ${v.sku ? 'SKU ' + esc(v.sku) : ''}

                    </span>


                    <!-- MODEL NUMBER -->

                    <strong>

                        ${esc(p.model)}

                    </strong>


                    <!-- PRODUCT DESCRIPTION -->

                    <span class="desc">

                        ${esc(

                            [p.name, v.finish]

                                .filter(Boolean)

                                .join(' · ')

                        )}

                    </span>


                    <!-- AVAILABLE COLOURS -->

                    ${

                        dots

                            ? `

                                <div class="dots">

                                    ${dots}

                                    ${
                                        n > 10
                                            ? '+' + (n - 10)
                                            : ''
                                    }

                                </div>

                            `

                            : ''

                    }


                    <!-- SELLING PRICE -->

                    ${

                        db.price && v.price !== ''

                            ? `

                                <b>

                                    ${money(v.price)}

                                </b>

                            `

                            : ''

                    }

                </div>


                <!-- RIGHT QR CODE AREA -->

                <div class="code">


                    <!-- PRODUCT QR CODE -->

                    ${qr(p.id)}


                    <!-- AVAILABLE FINISH COUNT -->

                    ${

                        n > 1

                            ? `

                                <span>

                                    ${n} ${finishType}

                                </span>

                            `

                            : ''

                    }

                </div>

            </div>

        </div>

    `;

}

// PRINT SETTINGS

function printSet(one = false) {

    const rows = one

        ? [item(selected)]

        : checked.size

            ? db.items.filter(
                (p) => checked.has(p.id)
            )

            : shown;

    if (!rows.length) {

        return;

    }

    if (

        

        rows.some(
            p => !productLink(p)
        ) &&

        !confirm(
            'Some labels will print without a QR. Continue?'
        )

    ) return;


// GENERATE ALL REQUIRED LABEL COPIES

    const labels = rows.flatMap(

        p => Array(

            one ? 1 : copies(p)

        ).fill(card(p))

    );


    // PREPARE PRINT AREA

    const paper = by('paper');

    paper.replaceChildren();


    // CREATE AVERY 6498 SHEETS

    const labelsPerSheet = 30;

    for (

        let i = 0;

        i < labels.length;

        i += labelsPerSheet

    ) {

        const sheet = document.createElement('div');

        sheet.className = 'avery-sheet';


        // ADD 30 LABELS PER PAGE

        sheet.innerHTML = labels

            .slice(i, i + labelsPerSheet)

            .join('');


        // ADD SHEET TO PRINT AREA

        paper.append(sheet);

    }


    // OPEN PRINT WINDOW

    window.print();

}

// SHOW OR HIDE PRICE

by('price').onchange = (e) => {

    db.price = e.target.checked;

    save();

};


// SEARCH INPUT

by('search').oninput = () => {

    checked.clear();

    render();

};


// CUSTOMER CATALOGUE URL


function validURL(u) {

    try {

        return (

            /^https:\/\/[^#\s]{1,152}$/.test(u) &&

            new URL(u).href === u

        );

    } catch {

        return false;

    }

}


// FILE DOWNLOAD

function download(name, data, type) {

    const a = document.createElement('a');

    a.href = URL.createObjectURL(
        new Blob([data], { type })
    );

    a.download = name;

    a.click();

    setTimeout(
        () => URL.revokeObjectURL(a.href),
        30000
    );

}


// SETTINGS MENU

function toggleSettings() {

    const menu = by('settingsMenu');

    const button = by('settingsButton');

    menu.hidden = !menu.hidden;

    button.setAttribute(
        'aria-expanded',
        String(!menu.hidden)
    );

}


// CLOSE SETTINGS MENU

function closeSettings() {

    by('settingsMenu').hidden = true;

    by('settingsButton').setAttribute(
        'aria-expanded',
        'false'
    );

}


// CLOSE SETTINGS WHEN CLICKING OUTSIDE

document.addEventListener('click', (event) => {

    if (!event.target.closest('.settings-container')) {

        closeSettings();

    }

});


// CLOSE SETTINGS WITH ESCAPE KEY

document.addEventListener('keydown', (event) => {

    if (
        event.key === 'Escape' &&
        !by('settingsMenu').hidden
    ) {

        closeSettings();

        by('settingsButton').focus();

    }

});

// ==========================================
// M3 EXCEL IMPORT
// ==========================================

async function readM3(file) {

    const book = new ExcelJS.Workbook();

    await book.xlsx.load(
        await file.arrayBuffer()
    );


    // READ M3 WORKSHEET

    const sheet = book.getWorksheet('Sheet0');

    if (!sheet) {

        throw Error('Sheet0 not found.');

    }


    // IDENTIFY COLUMN HEADERS

    const headers = sheet
        .getRow(1)
        .values
        .map(
            x => String(x).trim().toLowerCase()
        );


    // REQUIRED M3 COLUMNS

    const cols = [

        'item no',
        'name',
        'net price'

    ].map(

        h => headers.indexOf(h)

    );

    if (cols.includes(-1)) {

        throw Error(
            'Required M3 columns were not found.'
        );

    }


    // CREATE PRODUCT LIST

    const products = new Map();


    // READ PRODUCT ROWS

    sheet.eachRow((row, n) => {

        if (n === 1) return;

        const [sku, name, price] = cols.map(

            c => row.getCell(c).text.trim()

        );

        if (!sku && !name && !price) return;


        // VALIDATE PRODUCT DATA

        if (

            !sku ||

            !name ||

            !/^\d+(\.\d+)?$/.test(price)

        ) {

            throw Error(
                'Check row ' + n
            );

        }


        // IDENTIFY DUPLICATE SKUS

        const old = products.get(sku);

        if (

            old &&

            (
                old.name !== name ||
                old.price !== price
            )

        ) {

            throw Error(
                'Conflicting data for SKU ' + sku
            );

        }


        // SAVE PRODUCT AND PRINT QUANTITY

        products.set(sku, {

            sku,
            name,
            price,

            count: (old?.count || 0) + 1

        });

    });


    // CHECK EMPTY FILE

    if (!products.size) {

        throw Error(
            'No products found.'
        );

    }

    return [...products.values()];

}


// ==========================================
// PRINT QUANTITY
// ==========================================

function copies(p) {

    return (

        Number.isSafeInteger(p.copies) &&

        p.copies > 0

    )

        ? p.copies

        : 1;

}


// ==========================================
// IMPORT M3 PRODUCTS
// ==========================================

async function importM3(file) {

    if (!file) return;

    try {

        const rows = await readM3(file);


        // CALCULATE TOTAL LABELS

        const total = rows.reduce(

            (sum, r) => sum + r.count,

            0

        );


        // IMPORT PREVIEW WINDOW

        popup(

            'Import M3 Quote',

            `

            <p>
                ${esc(file.name)}
            </p>

            <p>
                <strong>${rows.length}</strong> products
                ·
                <strong>${total}</strong> labels
            </p>


            <!-- SECTION SELECTION -->

            <label>

                Section

                <input
                    name="section"
                    list="sectionsM3"
                    required
                    maxlength="48"
                    placeholder="Select or create a section"
                    value="${esc(sec(filter)?.name)}"
                >

            </label>


            <!-- EXISTING SECTIONS -->

            <datalist id="sectionsM3">

                ${db.sections.map(

                    s => `
                        <option value="${esc(s.name)}">
                        </option>
                    `

                ).join('')}

            </datalist>


            <!-- OPTIONAL BRAND -->

            <label>

                Brand for new labels (optional)

                <input
                    name="brand"
                    maxlength="30"
                    placeholder="Enter manufacturer"
                >

            </label>


            <!-- IMPORT INFORMATION -->

            <p>
                Existing display SKUs in this section
                will receive the new price and copy count.
            </p>


            <!-- PRODUCT PREVIEW -->

            <div style="
                max-height: 32vh;
                overflow: auto;
            ">

                ${rows.map(r => `

                    <p>

                        <b>${esc(r.name)}</b>

                        <br>

                        SKU ${esc(r.sku)}

                        · ${money(r.price)}

                        · Qty: ${r.count}

                    </p>

                `).join('')}

            </div>


            <!-- IMPORT BUTTON -->

            <button class="dark">
                Import Labels
            </button>

            `,


            // PROCESS IMPORT

            form => {

                const title = form
                    .get('section')
                    .trim();

                if (!title) return false;

                const brand = form
                    .get('brand')
                    .trim();


                // FIND OR CREATE SECTION

                const section = db.sections.find(

                    s =>

                        s.name.toLowerCase() ===
                        title.toLowerCase()

                ) || {

                    id: uid(),

                    name: title

                };


                // PROCESS EACH PRODUCT

                for (const r of rows) {


                    // FIND EXISTING DISPLAY SKU

                    let p = db.items.find(

                        x =>

                            x.section === section.id &&

                            x.variants[0].sku === r.sku

                    );


                    // CREATE NEW PRODUCT

                    if (!p) {


                        // EXTRACT MODEL NUMBER

                        const [model, ...words] =

                            r.name.split(/\s+/);


                        // CREATE PRODUCT RECORD

                        p = {

                            id: uid(),

                            section: section.id,

                            brand,

                            model,

                            name: words.join(' ') || model,

                            spec: '',

                            guide: '',

                            video: '',


                            // DISPLAY VARIANT

                            variants: [

                                {

                                    sku: r.sku,

                                    finish: '',

                                    eta: '',

                                    image: ''

                                }

                            ]

                        };

                        db.items.push(p);

                    }


                    // UPDATE PRINT QUANTITY

                    p.copies = r.count;


                    // UPDATE SELLING PRICE

                    updateM3Price(p, r.price);

                }


                // SAVE NEW SECTION

                if (!sec(section.id)) {

                    db.sections.push(section);

                }


                // SELECT IMPORTED SECTION

                selected = db.items.find(

                    p => p.section === section.id

                )?.id;

                choose(section.id);

                save();

            }

        );

    } catch (error) {

        alert(

            'Import failed: ' + error.message

        );

    }

}

// ==========================================
// AUTOMATIC PRICE CHANGE DETECTION
// ==========================================

// ==========================================
// PRICE VARIATION CALCULATOR
// ==========================================

function priceDelta(a, b) {

    const from = Math.round(Number(a) * 100);

    const diff =
        Math.round(Number(b) * 100) - from;

    const sign = diff > 0 ? '+' : '';

    const pct = from
        ? sign + (100 * diff / from).toFixed(2) + '%'
        : 'N/A';

    return (
        sign +
        money(diff / 100) +
        ' (' + pct + ')'
    );

}


// ==========================================
// AUTOMATIC PRICE CHANGE DETECTION
// ==========================================

function updateM3Price(p, price) {

    const v = p.variants[0];

    const old = v.price;


    // DETECT PRICE CHANGES

    if (

        String(old ?? '').trim() &&

        Number(old) !== Number(price)

    ) {

        // KEEP LAST PRINTED PRICE

        p.previousPrice ??= old;


        // SAVE PRICE HISTORY

        (p.priceLog ??= []).push({

            date: new Date().toISOString(),

            sku: v.sku,

            old,

            price

        });

    }


    // UPDATE CURRENT SELLING PRICE

    v.price = price;


    // REMOVE ALERT IF ORIGINAL PRICE RETURNS

    if (

        Number(p.previousPrice) === Number(price)

    ) {

        delete p.previousPrice;

    }

}


// ==========================================
// PRICE CHANGE NOTIFICATIONS
// ==========================================

function priceAlerts() {

    const rows = shown.filter(

        p => p.previousPrice != null

    );


    // TOTAL LABELS TO REPRINT

    const qty = rows.reduce(

        (sum, p) => sum + copies(p),

        0

    );

        // ==========================================
    // SHOWROOM DASHBOARD
    // ==========================================

    let panel = by('labelStats');

    if (!panel) {

        panel = document.createElement('div');

        panel.id = 'labelStats';

        document
            .querySelector('main .filters')
            .before(panel);

    }


    // CHECK INCOMPLETE PRODUCTS

    const incomplete = [];

    for (const p of shown) {

        const v = p.variants[0];

        const missing = [];


        // VALIDATE SKU

        if (!String(v.sku ?? '').trim()) {

            missing.push('SKU');

        }


        // VALIDATE MODEL

        if (!p.model.trim()) {

            missing.push('Model');

        }


        // VALIDATE SELLING PRICE

        if (

            !String(v.price ?? '').trim() ||

            !Number.isFinite(Number(v.price)) ||

            Number(v.price) < 0

        ) {

            missing.push('Price');

        }


        // REGISTER INCOMPLETE PRODUCTS

        if (missing.length) {

            incomplete.push(`

                <p>

                    <b>${esc(p.model || p.name)}</b>

                    · ${esc(sec(p.section)?.name)}

                    <br>

                    Missing or invalid:

                    ${missing.join(', ')}

                    <br><br>

<button
    type="button"
    class="dark"
    value="${esc(p.id)}"
    onclick="fixLabel(this.value)"
>
    Fix label
</button>

                </p>

            `);

        }

    }


    // DISPLAY DASHBOARD

    panel.innerHTML = `

        <div>

            Products in view

            <b>${shown.length}</b>

        </div>

        <div>

            Price changes

            <b>${rows.length}</b>

        </div>

        <div>

            Labels to reprint

            <b>${qty}</b>

        </div>

        <button
            type="button"
            ${incomplete.length ? '' : 'disabled'}
        >

            Needs review

            <b>${incomplete.length}</b>

        </button>

    `;


    // OPEN INCOMPLETE PRODUCTS REPORT

    panel.querySelector('button').onclick = () =>

        popup(

            'Needs review',

            incomplete.join('')

        );
    
    const box = by('changes');

    box.hidden = !rows.length;


    // DISPLAY PRICE CHANGES

    box.innerHTML = `

        <b>Reprint required · ${qty} labels</b>

        ${rows.map(p => {

            const v = p.variants[0];

            return `

                <p>

                    <b>${esc(p.model)}</b>

                    · SKU ${esc(v.sku)}

                    · ${esc(sec(p.section)?.name)}

                    · Qty ${copies(p)}

                    <br>

                    ${money(p.previousPrice)}

                    →

                    ${money(v.price)}

                    <b>

                        · ${priceDelta(
                            p.previousPrice,
                            v.price
                        )}

                    </b>

                </p>

            `;

        }).join('')}


        <div class="controls">

            <button
                class="dark"
                onclick="printUpdated()"
            >
                Print all changes in view
            </button>

            <button onclick="selectChanges()">

                Select changes

            </button>

            <button onclick="markPrinted()">

                Mark selected as printed

            </button>

        </div>

    `;


    // PRICE HISTORY BUTTON

    let history = by('priceLogButton');

    if (!history) {

        history = document.createElement('button');

        history.id = 'priceLogButton';

        history.onclick = showPriceLog;

        box.after(history);

    }

    history.textContent = 'Price history';

    history.disabled = !db.items.some(

        p => p.priceLog?.length

    );

        // ==========================================
    // DUPLICATE SKU DETECTION
    // ==========================================

    const groups = new Map();

    const visible = new Set(

        shown.map(p => p.id)

    );


    // GROUP PRODUCTS BY SECTION AND SKU

    for (const p of db.items) {

        const sku = String(

            p.variants[0].sku ?? ''

        ).trim().toUpperCase();


        // IGNORE EMPTY SKUS

        if (!sku) continue;


        // KEEP SECTIONS INDEPENDENT

        const key = JSON.stringify([

            p.section,

            sku

        ]);


        if (!groups.has(key)) {

            groups.set(key, []);

        }

        groups.get(key).push(p);

    }


    // IDENTIFY DUPLICATE RECORDS

    const duplicates = [

        ...groups.values()

    ].filter(

        group =>

            group.length > 1 &&

            group.some(

                p => visible.has(p.id)

            )

    );


    // ==========================================
    // DUPLICATE DETECTION BUTTON
    // ==========================================

    let button = by('duplicateButton');

    if (!button) {

        button = document.createElement('button');

        button.id = 'duplicateButton';

        button.type = 'button';

        button.style.margin = '6px 0 6px 8px';

        history.after(button);

    }


    // UPDATE COUNTER

    button.textContent =

        'Duplicate SKUs (' +

        duplicates.length +

        ')';

    button.disabled = !duplicates.length;

    button.classList.toggle(

        'dark',

        duplicates.length > 0

    );


    // ==========================================
    // DUPLICATE REVIEW WINDOW
    // ==========================================

    button.onclick = () => {

        popup(

            'Duplicate SKUs',

            duplicates.map(group => `

                <details open>

                    <summary>

                        SKU ${esc(
                            group[0].variants[0].sku
                        )}

                        · ${esc(
                            sec(group[0].section)?.name
                        )}

                    </summary>


                    ${group.map(p => `

                        <div class="row">

                            <p>

                                <b>

                                    ${esc(p.brand)}

                                    ${esc(p.model)}

                                </b>

                                <br>

                                ${esc(p.name)}

                                · ${esc(
                                    p.variants[0].finish
                                )}

                                <br>

                                ${money(
                                    p.variants[0].price ?? ''
                                ) || 'No price'}

                                · Qty ${copies(p)}

                            </p>


                            <button

                                type="button"

                                class="dark"

                                value="${esc(p.id)}"

                                onclick="modal.close(); edit(this.value)"

                            >

                                Edit

                            </button>

                        </div>

                    `).join('')}

                </details>

            `).join('')

        );

    };
    
}


// ==========================================
// PRICE HISTORY
// ==========================================

function showPriceLog() {

    // ==========================================
    // READ PRICE HISTORY
    // ==========================================

    const entries = db.items.flatMap(

        p => (p.priceLog || []).map(e => {

            const date = new Date(e.date);

            const day = new Date(

                date.getTime() -

                date.getTimezoneOffset() * 60000

            ).toISOString().slice(0, 10);

            return {

                p,

                e,

                date,

                day,

                brand:
                    p.brand.trim().toUpperCase() ||
                    'UNSPECIFIED'

            };

        })

    ).sort(

        (a, b) => b.date - a.date

    );


    // ==========================================
    // PRICE HISTORY WINDOW
    // ==========================================

    popup(

        'Price history',

        `

        <div class="grid">

            <label>

                From

                <input
                    type="date"
                    id="logFrom"
                >

            </label>

            <label>

                To

                <input
                    type="date"
                    id="logTo"
                >

            </label>

            <label>

                Brand

                <select id="logBrand">

                    <option value="">
                        All brands
                    </option>

                </select>

            </label>

            <label>

                Section

                <select id="logSection">

                    <option value="">
                        All sections
                    </option>

                </select>

            </label>

        </div>


        <div class="row">

            <b
                id="logCount"
                aria-live="polite"
            ></b>

            <button
                type="button"
                id="logClear"
            >

                Clear filters

            </button>

        </div>


        <div id="logResults"></div>

        `

    );


    // ==========================================
    // FILTER ELEMENTS
    // ==========================================

    const from = by('logFrom');

    const to = by('logTo');

    const brand = by('logBrand');

    const section = by('logSection');


    // AVAILABLE BRANDS

    for (

        const name of [

            ...new Set(

                entries.map(x => x.brand)

            )

        ].sort()

    ) {

        brand.add(

            new Option(name, name)

        );

    }


    // AVAILABLE SECTIONS

    for (const s of db.sections) {

        section.add(

            new Option(s.name, s.id)

        );

    }


    // USE CURRENT SECTION

    section.value = filter || '';


    // ==========================================
    // REFRESH FILTERED RESULTS
    // ==========================================

    function refresh() {

        const count = by('logCount');

        const results = by('logResults');


        // VALIDATE DATE RANGE

        if (

            from.value &&

            to.value &&

            from.value > to.value

        ) {

            count.textContent =
                'Check the date range.';

            results.replaceChildren();

            return;

        }


        // APPLY FILTERS

        const matches = entries.filter(

            x =>

                (!from.value ||
                    x.day >= from.value) &&

                (!to.value ||
                    x.day <= to.value) &&

                (!brand.value ||
                    x.brand === brand.value) &&

                (!section.value ||
                    x.p.section === section.value)

        );


        // UPDATE RESULT COUNTER

        count.textContent =

            matches.length === 1

                ? '1 change'

                : matches.length + ' changes';


        // DISPLAY PRICE HISTORY

        results.innerHTML = matches.map(

            ({ p, e, date, brand }) => `

                <p>

                    <b>

                        ${esc(brand)}

                        · ${esc(p.model)}

                    </b>

                    · SKU ${esc(e.sku)}

                    <br>

                    ${esc(sec(p.section)?.name)}

                    · ${date.toLocaleString('en-CA')}

                    <br>

                    ${money(e.old)}

                    →

                    ${money(e.price)}

                    <b>

                        · ${priceDelta(
                            e.old,
                            e.price
                        )}

                    </b>

                </p>

            `

        ).join('') ||

        '<p>No changes match these filters.</p>';

    }


    // ==========================================
    // AUTOMATIC FILTER UPDATES
    // ==========================================

    for (

        const input of [

            from,

            to,

            brand,

            section

        ]

    ) {

        input.onchange = refresh;

    }


    // CLEAR ALL FILTERS

    by('logClear').onclick = () => {

        from.value = '';

        to.value = '';

        brand.value = '';

        section.value = '';

        refresh();

    };


    // INITIAL RESULTS

    refresh();

}


// ==========================================
// SELECT PRODUCTS WITH PRICE CHANGES
// ==========================================

function selectChanges() {

    checked = new Set(

        shown

            .filter(

                p => p.previousPrice != null

            )

            .map(

                p => p.id

            )

    );

    render();

}


// ==========================================
// CONFIRM LABEL REPLACEMENT
// ==========================================

function markPrinted() {

    const rows = db.items.filter(

        p =>

            checked.has(p.id) &&

            p.previousPrice != null

    );


    // VALIDATE SELECTION

    if (!rows.length) {

        return alert(

            'Select changed labels first.'

        );

    }


    // CONFIRM PRINTING

    if (

        !confirm(

            'Have you printed all copies for these ' +

            rows.length +

            ' products?'

        )

    ) {

        return;

    }


    // CLEAR COMPLETED NOTIFICATIONS

    for (const p of rows) {

        delete p.previousPrice;

    }

    checked.clear();

    save();

}

// BACKUP DATA

function backup() {

    download(

        'Ensuite-' + warehouse.id + '-labels.json',

        JSON.stringify(db, null, 2),

        'application/json'

    );

}


// BACKUP VALIDATION

function validDB(b) {

    const ok = (x) =>
        typeof x === 'string';

    const url = (x) =>

        ok(x) &&

        (!x || /^https:\/\//.test(x));

    const ids = (a) =>

        Array.isArray(a) &&

        a.every(

            (x) =>

                ok(x.id) &&

                /^[a-z0-9-]+$/i.test(x.id)

        ) &&

        new Set(
            a.map((x) => x.id)
        ).size === a.length;

    return (

        ids(b.sections) &&

        ids(b.items) &&

        ['90', '101.6'].includes(b.size) &&

        typeof b.price === 'boolean' &&

        (
            b.url === '' ||
            validURL(b.url)
        ) &&

        b.sections.every(
            (s) => ok(s.name)
        ) &&

        b.items.every(

            (p) =>

                b.sections.some(
                    (s) => s.id === p.section
                ) &&

                [
                    p.name,
                    p.brand,
                    p.model
                ].every(ok) &&

                [
                    p.spec,
                    p.guide,
                    p.video
                ].every(url) &&

                Array.isArray(p.variants) &&

                p.variants.length &&

                p.variants.every(

                    (v) =>

                        [
                            v.finish,
                            v.sku,
                            v.price,
                            v.eta
                        ].every(ok) &&

                        (
                            url(v.image) ||
                            /^f[0-3]\.webp$/.test(v.image)
                        )

                )

        )

    );

}


// RESTORE BACKUP

by('file').onchange = async (e) => {

    const f = e.target.files[0];

    if (!f) {

        return;

    }

    e.target.value = '';

    try {

        const b = JSON.parse(
            await f.text()
        );

        if (!validDB(b)) {

            throw Error();

        }
// VALIDATE BACKUP WAREHOUSE

if (

    'warehouseId' in b &&

    b.warehouseId !== warehouse.id

) {

    return alert(

        'This backup belongs to another warehouse.'

    );

}


// SUPPORT EXISTING BACKUPS

if (

    !('warehouseId' in b) &&

    !confirm(

        'No warehouse code. Is this a Victoria 823 backup?'

    )

) {

    return;

}


// ASSIGN CURRENT WAREHOUSE

b.warehouseId = warehouse.id;
        
        if (

            confirm(
                'Replace all current labels and sections with this backup?'
            )

        ) {

            db = b;

            choose('');

            save();

        }

    } catch {

        alert(
            'Invalid backup. Choose a Label Manager JSON file.'
        );

    }

};


// CUSTOMER VIEW
// PRODUCT INFORMATION AND FINISHES

function viewer(products, first) {

    function show() {

        const p = products.find(

            (x) =>

                x.id === (
                    first || location.hash.slice(9)
                )

        );

        document.body.replaceChildren();


        // CREATE CUSTOMER PAGE ELEMENTS

        function add(
            tag,
            txt,
            parent = document.body
        ) {

            const el = document.createElement(tag);

            el.textContent = txt;

            parent.append(el);

            return el;

        }


        

        const header = add(
            'header',
            ''
        );

        header.style.cssText = `
            background: black;
            text-align: center;
            border-bottom: 2px solid #bd9853;
            margin: -18px -18px 18px;
            padding: 10px;
        `;

        const logo = add(
            'img',
            '',
            header
        );

        logo.src =
            'TheEnsuiteLogo_WhiteOnBlack.jpg';

        logo.alt = 'The Ensuite';

        logo.style.cssText = `
            width: 180px;
            margin: 0;
        `;


// PRODUCT NOT FOUND

        if (!p) {

            add(
                'p',
                'Scan a current showroom label to view the product.'
            );

            return;

        }


        // PRODUCT IMAGE

        const image = add('img', '');

        image.onerror = () => (
            image.hidden = true
        );


        // PRODUCT TITLE AND BRAND

        add(
            'small',
            p.brand.toUpperCase()
        );

        add('h1', p.name);


        // PRODUCT INFORMATION

        const modelLabel = add('p', '');

        const price = add('h2', '');

        const finish = add('strong', '');

        const buttons = add('div', '');

        const eta = add('p', '');

        // OFFICIAL MANUFACTURER WEBSITE

const link = add(
    'a',
    'View on ' + p.brand.toUpperCase() + ' Canada ↗'
);

link.target = '_blank';

link.rel = 'noopener noreferrer';

link.style.cssText = `
    display: block;
    background: #151515;
    color: #dfbd7c;
    padding: 16px 20px;
    border-radius: 6px;
    text-decoration: none;
    text-align: center;
    font-size: 14px;
    font-weight: 600;
    margin: 22px 0;
`;

link.hidden = true;

link.style.display = 'none';


        // SELECT PRODUCT FINISH

        function pick(i) {

            const v = p.variants[i];

            // UPDATE MANUFACTURER PRODUCT LINK

if (

    v.productUrl?.startsWith(

        'https://www.kohler.ca/en/products/'

    ) ||
    v.productUrl?.startsWith(
        'https://www.blanco.com/can-en/faucets/') || v.productUrl?.startsWith(
        'https://www.blanco.com/can-en/sinks/'

        ) ||

        v.productUrl?.startsWith(

            'https://www.blanco.com/can-en/accessories/'

        ) ||

        v.productUrl?.startsWith(

            'https://www.blanco.com/can-en/soap-dispensers/'

) ||

v.productUrl?.startsWith(

    'https://www.blanco.com/can-en/waste-and-organization/waste-systems/'
        
    )
) {

    link.href = v.productUrl;

    link.hidden = false;

    link.style.display = 'block';

} else {

    link.hidden = true;

    link.style.display = 'none';

    link.removeAttribute('href');

}

            image.hidden = !v.image;

            if (v.image) {

                image.src = v.image;

            }

            image.alt = v.finish;

            

            modelLabel.textContent =
                'Model ' + v.model;

            price.textContent =

                v.price === null

                    ? 'Ask for pricing'

                    : '$' +
                      v.price.toFixed(2) +
                      ' CAD plus tax';


finish.textContent =
                'Finish · ' + v.finish;

            eta.textContent =

                v.eta

                    ? 'Availability · ' + v.eta

                    : '';

            Array.from(buttons.children)

                .forEach((b, j) =>

                    b.classList.toggle(
                        'active',
                        j === i
                    )

                );

        }


        // FINISH SELECTION BUTTONS

        p.variants.forEach((v, i) => {

            add(

                'button',

                v.finish,

                buttons

            ).onclick = () => pick(i);

        });

        pick(0);


        
    }

    show();

}


// CUSTOMER PAGE
// HTML AND STYLES

function page(products, id = '') {

    return (

        '<!doctype html>' +

        '<html lang="en">' +

        '<meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">' +

        '<meta name="viewport" ' +
        'content="width=device-width,initial-scale=1">' +

        '<title>The Ensuite | Victoria</title>' +

        '<style>' +


            // PAGE LAYOUT

            'body{' +
                'max-width:560px;' +
                'margin:auto;' +
                'padding:18px;' +
                'color:#151515;' +
                'font:15px Arial;' +
                'background:#fcfbf8' +
            '}' +


            // HEADER

            'header{' +
                'font:24px Georgia;' +
                'border-bottom:1px solid #ddd;' +
                'padding-bottom:16px;' +
                'margin-bottom:20px' +
            '}' +


            // PRODUCT IMAGE

            'img{' +
                'width:100%;' +
                'max-height:45vh;' +
                'object-fit:contain;' +
                'margin-bottom:18px' +
            '}' +


            // BRAND NAME

            'small{' +
                'color:#866125;' +
                'letter-spacing:2px' +
            '}' +


            // PRODUCT TITLE

            'h1,h2{' +
                'font:32px Georgia;' +
                'margin:10px 0' +
            '}' +


            // PRODUCT PRICE

            'h2{' +
                'font-size:23px;' +
                'margin-bottom:20px' +
            '}' +


            // TEXT AND SPACING

            'p{' +
                'color:#595959' +
            '}' +

            'div{' +
                'margin:10px 0' +
            '}' +


            // BUTTONS AND LINKS

            'button,a{' +
                'color:inherit;' +
                'cursor:pointer;' +
                'padding:11px;' +
                'background:white;' +
                'border:1px solid #ddd;' +
                'border-radius:6px;' +
                'margin:3px' +
            '}' +

            'a{' +
                'display:block' +
            '}' +


            // SELECTED FINISH

            '.active{' +
                'color:white;' +
                'background:#151515' +
            '}' +

        '</style>' +

        '<body>' +

        '<script>(' +

            viewer.toString() +

        ')(' +

            JSON.stringify(products)
.replace(/</g, '\\u003c') +

            ',' +

            JSON.stringify(id) +

        ')</script>' +

        '</body>' +

        '</html>'

    );

}


// CUSTOMER PREVIEW



function fileName(p) {

    return 'p-' + (room ? room + '-' : '') + p.id + '.html';

}


// INDIVIDUAL PRODUCT ADDRESS

function productLink(p) {

    if (
        !p ||
        !/^[a-z0-9-]+$/i.test(p.id)
    ) {
        return '';
    }

    const v =
        withCatalogue(p).variants[0];

    if (
        !v.productUrl ||
        !v.model
    ) {
        return '';
    }

    return new URL(
        fileName(p),
        location.href
    ).href;

}


// CUSTOMER PRODUCT INFORMATION

function productPage(p) {

    const product = withCatalogue(p);

    const prices = new Map();


    // READ REGISTERED SELLING PRICES

    for (const row of db.items) {

        if (row.section !== p.section) {
            continue;
        }

        for (
            const v of withCatalogue(row).variants
        ) {

            if (
                !v.productUrl ||
                !String(v.price ?? '').trim()
            ) {
                continue;
            }

            const n = Number(v.price);

            if (
                !Number.isFinite(n) ||
                n < 0
            ) {
                continue;
            }

            if (!prices.has(v.model)) {

                prices.set(
                    v.model,
                    new Set()
                );

            }

            prices.get(v.model).add(n);

        }

    }


    // PREPARE PUBLIC FINISHES

    const variants = product.variants

        .filter(
            v => v.productUrl
        )

        .map(v => {

            const values = [
                ...(prices.get(v.model) || [])
            ];

            return {

                model: v.model,

                finish: v.finish,

                price:
                    values.length === 1
                        ? values[0]
                        : null,

                image:
                    v.catalogueImage || window.blancoPhotos[v.model],

                productUrl:
                    v.productUrl

            };

        });


    // EXPORT ONE PRODUCT ONLY

    return page(

        [
            {

                id: 'product',
                brand: product.brand,

                name: product.name,

                variants

            }
        ],

        'product'

    );

}


// CUSTOMER PREVIEW

function customer() {

    const p = item(selected);

    if (!productLink(p)) {

        return alert(
            'No verified product page yet.'
        );

    }

    popup(

        'Customer view',

        '<iframe title="Product"></iframe>'

    );

    modal.querySelector('iframe').srcdoc =
        productPage(p);

}


// COPY INDIVIDUAL PRODUCT PAGE

function publishFile() {

    const p = item(selected);

    if (!productLink(p)) {

        return alert(
            'Select a recognized product.'
        );

    }

    popup(

        'Public product page',

        '<p>Public prices included. Save as:</p>' +

        '<b>' + fileName(p) + '</b>' +

        '<textarea readonly style="width:100%;height:180px" onclick="this.select()"></textarea>' +

        '<button type="button" class="dark" id="copyPage">Copy HTML</button>'

    );

    const box =
        modal.querySelector('textarea');

    box.value = productPage(p);

    by('copyPage').onclick = async () => {

        box.select();

        try {

            await navigator.clipboard.writeText(
                box.value
            );

            by('copyPage').textContent =
                'Copied';

        } catch {

            alert(
                'Press Ctrl+C to copy the selected HTML.'
            );

        }

    };

}


// APPLICATION STARTUP

function start() {

    if (
        location.hash.startsWith('#product=')
    ) {

        document.body.textContent =
            'Please scan an updated showroom label.';

        return;

    }

    render();

}


// MANUFACTURER PRODUCT DATABASE
// ==========================================


// BLANCO PRODUCT CATALOGUE

const blanco = [

    {

        name: 'EMPRESSA High Arc',

        finishes: {

            442980: 'Satin Gold',

            443262: 'Satin Dark Steel',

            443245: 'Satin Platinum',

            443023: 'Matte Black'

        }

    },

    {

        name: 'PRECIS U Bar',

        finishes: {

            400827: 'Anthracite',

            400882: 'Café',

            401180: 'Truffle',

            401416: 'Cinder',

            401703: 'White',

            402657: 'Coal Black',

            402881: 'Soft White',

            402926: 'Volcano Gray'

        }

    }

];


// ==========================================
// AUTOMATIC BLANCO PRODUCT IDENTIFICATION
// ==========================================


// BLANCO CANADA SINK CATALOGUE

blanco.unshift(
    ...(window.sinkGroups || [])
);


// ADDITIONAL SINK COLOURS

Object.assign(finishColours, {

    'ceramic white': '#FAFAF8',

    'mystic black': '#252525',

    'cloud white': '#F7F7F5'

});




// BLANCO ACCESSORIES AND SOAP DISPENSERS

blanco.unshift(
    ...(window.blancoExtras || [])
);

// ==========================================
// BLANCO CANADA - WASTE & ORGANIZATION
// ==========================================

const wasteBase =
    'https://www.blanco.com/can-en/waste-and-organization/waste-systems/';

const wasteImages =
    'https://cdn.blanco.com/assets/derivateOPK/blanco_410x280/hlr-system/png/';


blanco.unshift(

    {
        name: 'BOTTON II',

        finishes: {
            526376: 'Standard'
        },

        links: {
            526376: wasteBase +
                'bottonii/bottonii_176.760/526376'
        }
    },

    {
        name: 'SOLON',

        finishes: {
            512471: 'Stainless Steel'
        },

        links: {
            512471: wasteBase +
                'solon/solon_58.902/512471'
        }
    }

);


// OFFICIAL PRODUCT PHOTOS

Object.assign(window.blancoPhotos, {

    526376: wasteImages + '524/90524.png',

    512471: wasteImages + '607/96607.png'

});


// RIVANA FINISH CORRECTION

const rivana = blanco.find(
    g => g.finishes?.['442679'] === 'Finish unconfirmed'
);

if (rivana) {
    rivana.finishes['442679'] = 'Chrome';
}

// UNCONFIRMED FINISH INDICATOR

finishColours['finish unconfirmed'] =
    'repeating-linear-gradient(135deg,white 0 2px,gray 2px 3px)';


function withBlanco(p) {

    const model = p.model.trim();


    // SEARCH MANUFACTURER DATABASE

    const family = blanco.find(

        f => Object.hasOwn(

            f.finishes,

            model

        )

    );


    // VALIDATE PRODUCT MATCH

    if (

        !family ||

        (

            p.brand.trim() &&

            p.brand.trim().toUpperCase() !== 'BLANCO'

        )

    ) {

        return p;

    }


    // IDENTIFY DISPLAY FINISH

    const display = family.finishes[model];

    const keyOf = s =>

        s.trim().toLowerCase();


    // PRESERVE EXISTING PRODUCT INFORMATION

    const variants = p.variants.map(

        v => ({ ...v })

    );


    // PREVENT CONFLICTING FINISHES

    if (

        variants[0].finish &&

        keyOf(variants[0].finish) !== keyOf(display)

    ) {

        return p;

    }

    variants[0].finish = display;


    // ADD AVAILABLE FINISHES

    for (

        const [number, finish]

        of Object.entries(family.finishes)

    ) {

        let v = variants.find(

            x => keyOf(x.finish) === keyOf(finish)

        );


        // CREATE MISSING FINISH

        if (!v) {

            v = {

                finish,

                sku: '',

                price: '',

                eta: '',

                image: ''

            };

            variants.push(v);

        }


        // SAVE MANUFACTURER MODEL NUMBER

        v.model = number;
        
// OFFICIAL MANUFACTURER PRODUCT URL



        v.productUrl =
            family.links?.[number];

        v.image ||=
            window.blancoPhotos?.[number] || '';

    
        
    }


    // RETURN ENRICHED PRODUCT

    return {

        ...p,

        brand: 'BLANCO',

        name: family.name, sink: family.sink,

        variants

    };

}

// =====================================================
// MANUFACTURER PRODUCT CATALOGUE
// =====================================================


// KOHLER FINISHES


const kohlerCA = {

    // COMPONENTS

    'K-77958-4A-': [

        'components-single-handle-bathroom-sink-faucet-77958-4a',

        {

            BL: '36326',
            CP: '36369',
            SN: '36359',
            TT: '36345',
            AF: '36339',
            '2MB': '36389',
            BN: '36396',
            BV: '36379'

        }

    ],


    // ARTIFACTS

    'K-72762-9M-': [

        'artifacts-single-handle-bathroom-sink-faucet-72762-9m',

        {

            BL: '29987',
            CP: '29944',
            SN: '30014',
            TT: '30004',
            AF: '29997',
            '2MB': '29964',
            BN: '29974',
            BV: '29954'

        }

    ],


    // PURIST

    'K-14406-4-': [

        'purist-widespread-bathroom-sink-faucet-with-low-lever-handles-and-low-gooseneck-spout-14406-4',

        {

            BL: '09156',
            CP: '09166',
            SN: '09146',
            TT: '09126',
            AF: '09176',
            '2MB': '09116',
            BN: '09136',
            BV: '09106'

        }

    ]

};


const kohlerFinishes = {

    TT: 'Vibrant Titanium',
    CP: 'Polished Chrome',
    SN: 'Vibrant Polished Nickel',
    AF: 'Vibrant French Gold',
    BN: 'Vibrant Brushed Nickel',
    BV: 'Vibrant Brushed Bronze',
    BL: 'Matte Black',
    '2MB': 'Vibrant Brushed Moderne Brass'
};


// RIOBEL EQUINOX FINISHES

const equinoxFinishes = {
    C: 'Chrome',
    BN: 'Brushed Nickel',
    BK: 'Black',
    US4: 'Satin Brass'
};


// =====================================================
// PRODUCT FAMILIES
// =====================================================

const families = [

    [
        'Kohler',
        'K-14406-4-',
        'Purist Faucet',
        kohlerFinishes
    ],

    // RIOBEL

    [
        'Riobel',
        'TRU360KN',
        'Riu 360° Wall Trim',
        {
            C: 'Chrome',
            BN: 'Brushed Nickel',
            BK: 'Black',
            BG: 'Brushed Gold',
            PN: 'Polished Nickel'
        }
    ],

    [
        'Riobel',
        'TPX360L',
        'Paradox 360° Wall Trim',
        {
            C: 'Chrome',
            BK: 'Black',
            BG: 'Brushed Gold'
        }
    ],

    [
        'Riobel',
        'TEQ360',
        'Equinox 360° Wall Trim',
        equinoxFinishes
    ],

    [
        'Riobel',
        'EQL01',
        'Equinox Tall Faucet',
        equinoxFinishes
    ],


    // KOHLER

    [
        'Kohler',
        'K-77958-4A-',
        'Components Faucet',
        {
            ...kohlerFinishes,
            TT: 'Vibrant Titanium'
        }
    ],

    [
        'Kohler',
        'K-72762-9M-',
        'Artifacts Faucet',
        kohlerFinishes
    ],


    // DELTA

    [
        'Delta',
        '9113-',
        'Essa Pull-Down Faucet',
        {
            DST: 'Chrome',
            'BL-DST': 'Matte Black',
            'AR-DST': 'Arctic Stainless',
            'CZ-DST': 'Champagne Bronze',
            'RB-DST': 'Venetian Bronze'
        }
    ]

];


// =====================================================
// ADDITIONAL FINISH COLOURS
// =====================================================

Object.assign(finishColours, {

    'satin brass': '#C5A36B',
    'vibrant polished nickel': '#C6BFB2',
    'vibrant french gold': '#D8B66C',
    'vibrant brushed nickel': '#AAA69E',
    'vibrant brushed bronze': '#947451',
    'vibrant brushed moderne brass': '#C4A16B',
    'vibrant titanium': '#68686B',
    'arctic stainless': '#ADB4B7',
    'venetian bronze': '#503B30'

});


// =====================================================
// AUTOMATIC PRODUCT RECOGNITION
// =====================================================

function withCatalogue(p) {

    let model = p.model
        .trim()
        .toUpperCase()
        .replace(/^K(?=\d)/, 'K-');

    const brand = p.brand.trim().toLowerCase();


    
    if (

        brand === 'kohler' &&

        /^[0-9]/.test(model)

    ) {

        model = 'K-' + model;

    }

    // SEARCH PRODUCT FAMILIES

    for (const [maker, base, optionsName, finishes] of families) {

        if (brand && brand !== maker.toLowerCase()) {
            continue;
        }

        if (!model.startsWith(base)) {
            continue;
        }

        const suffix = model.slice(base.length);

        if (!Object.hasOwn(finishes, suffix)) {
            continue;
        }


        // PRESERVE ORIGINAL M3 INFORMATION

        const variants = p.variants.map(
            v => ({ ...v })
        );

        const first = variants[0];

        const clean = s => s
            .trim()
            .toLowerCase()
            .replace(/^vibrant /, '');


        // VALIDATE EXISTING FINISH

        if (
            first.finish &&
            clean(first.finish) !== clean(finishes[suffix])
        ) {
            return p;
        }

        first.finish ||= finishes[suffix];


        // ADD AVAILABLE FINISHES

        for (const [code, finish] of Object.entries(finishes)) {

            let v = variants.find(
                x => clean(x.finish) === clean(finish)
            );

            if (!v) {

                v = {
                    finish,
                    sku: '',
                    price: '',
                    eta: '',
                    image: ''
                };

                variants.push(v);

            }

            v.model = base + code;

            if (

                maker === 'Kohler' &&

                kohlerCA[base]?.[1][code]

            ) {

                const [slug, photos] =
                    kohlerCA[base];


                // KOHLER CANADA WEBSITE

                v.productUrl =

                    'https://www.kohler.ca/en/products/' +

                    'bathroom-faucets/shop-bathroom-sink-faucets/' +

                    slug +

                    '?skuId=' +

                    v.model.slice(2);


                // OFFICIAL PRODUCT PHOTO

                v.catalogueImage =

                    'https://kohler.scene7.com/is/image/PAWEB/aag' +

                    photos[code] +

                    '_rgb';

                v.image ||= v.catalogueImage;

            }

        }


        // RETURN ENRICHED PRODUCT

        return {
            ...p,
            brand: maker,
            name: optionsName,
            variants
        };

    }


    // KEEP EXISTING BLANCO RECOGNITION

    return withBlanco(p);

}

// =====================================================
// PRICE UPDATE MANAGER
// =====================================================

async function reviewPrices(file) {

    if (!file) return;

    const section = sec(filter);


    // VALIDATE SELECTED SECTION

    if (!section) {

        return alert(
            'Select a section first.'
        );

    }

    try {

        // READ M3 EXCEL FILE

        const rows = await readM3(file);

        const prices = new Map(
            rows.map(r => [r.sku, r.price])
        );

        const changes = [];


        // COMPARE EXISTING PRODUCTS

        for (const p of db.items) {

            if (p.section !== section.id) {
                continue;
            }

            const { sku, price } = p.variants[0];

            const next = prices.get(sku);


            // IGNORE UNMATCHED PRODUCTS

            if (
                next == null ||
                !String(price ?? '').trim()
            ) {
                continue;
            }

            const before = Number(price);
            const after = Number(next);


            // IGNORE UNCHANGED PRICES

            if (
                !Number.isFinite(before) ||
                before === after
            ) {
                continue;
            }


            // CALCULATE PRICE VARIATION

            const percent = before === 0

                ? 'N/A'

                : (
                    (after - before) * 100 / before
                ).toFixed(1) + '%';


            // REGISTER PRICE CHANGE

            changes.push({
                p,
                sku,
                price,
                next,
                percent
            });

        }


        // NO PRICE CHANGES

        if (!changes.length) {

            return alert(
                'No price changes found for matching SKUs.'
            );

        }


        // PRICE REVIEW WINDOW

        popup(

            'Review price changes',

            `
            <b>
                ${esc(section.name)}
                · ${changes.length} changes
            </b>

            ${changes.map(({
                p,
                sku,
                price,
                next,
                percent
            }) => `

                <p>
                    <b>${esc(p.model)}</b>
                    · SKU ${esc(sku)}

                    <br>

                    ${money(price)}
                    → ${money(next)}

                    · ${priceDelta(price, next)}
                    · Qty: ${copies(p)}
                </p>

            `).join('')}

            <button class="dark">
                Apply price changes
            </button>

            `,


            // CONFIRM PRICE UPDATES

            () => {

                for (const { p, next } of changes) {

                    updateM3Price(p, next);

                }

                choose(section.id);

                save();

            }

        );

    } catch (error) {

        alert(error.message);

    }

}


// =====================================================
// PRINT UPDATED LABELS
// =====================================================

function printUpdated() {

    if (
        !shown.some(
            p => p.previousPrice != null
        )
    ) {
        return;
    }

    selectChanges();

    printSet();

}

// =====================================================
// AUTOMATIC MANUFACTURER CATALOGUE
// =====================================================

async function loadManufacturerCatalogue() {

    try {

        // LOAD BLANCO CANADA CATALOGUE

        const response = await fetch(
            './blanco.json',
            {
                cache: 'no-store',
                signal: AbortSignal.timeout(8000)
            }
        );

        if (!response.ok) {

            throw new Error(
                'BLANCO catalogue unavailable.'
            );

        }

        const products = await response.json();


        // VALIDATE CATALOGUE

        if (!Array.isArray(products)) {

            throw new Error(
                'Invalid BLANCO catalogue.'
            );

        }


        // ADD AUTOMATIC PRODUCT FAMILIES

        blanco.unshift(...products);

        console.log(
            'BLANCO catalogue loaded:',
            products.length,
            'product families'
        );

    } catch (error) {

        console.warn(
            'Using existing manufacturer catalogue.',
            error
        );

    } finally {

        start();

    }

}


// =====================================================
// INITIALIZE APPLICATION
// =====================================================

loadManufacturerCatalogue();

// ==========================================
// BULK CUSTOMER PAGE EXPORT
// ==========================================

const batch = document.createElement('button');

batch.className = 'dark';

batch.textContent = 'Export selected pages';

by('print').parentElement.after(batch);


// EXPORT SELECTED PRODUCTS

batch.onclick = async () => {

    const rows = db.items.filter(
        p => checked.has(p.id)
    );


    // REQUIRE PRODUCT SELECTION

    if (!rows.length) {

        return alert(
            'Select at least one label.'
        );

    }


    // CHECK BROWSER COMPATIBILITY

    if (!window.showDirectoryPicker) {

        return alert(
            'Use Chrome or Edge on desktop.'
        );

    }


    // CHECK PRODUCT INFORMATION

    const missing = rows.filter(
        p => !productLink(p)
    );

    if (missing.length) {

        return alert(

            'Check these models first: ' +

            missing.map(
                p => p.model
            ).join(', ')

        );

    }


    // CHECK HIDDEN SELECTIONS

    const hidden = rows.filter(

        p => !shown.some(
            s => s.id === p.id
        )

    );


    // CONFIRM EXPORT

    if (!confirm(

        'Export ' +

        rows.length +

        ' pages with public prices?\n' +

        'Selected outside the current view: ' +

        hidden.length +

        '\nChoose an empty folder.'

    )) return;


    batch.disabled = true;

    let saved = 0;


    try {

        // SELECT DESTINATION FOLDER

        const dir =
            await window.showDirectoryPicker({

                mode: 'readwrite'

            });


        // PREVENT ACCIDENTAL OVERWRITES

        for await (const entry of dir.values()) {

            return alert(
                'Please choose an empty folder.'
            );

        }


        // GENERATE INDIVIDUAL CUSTOMER PAGES

        for (const p of rows) {

            const html = productPage(p);

            const file = await dir.getFileHandle(

                fileName(p),

                {
                    create: true
                }

            );

            const stream =
                await file.createWritable();

            await stream.write(html);

            await stream.close();

            saved++;

        }


        // EXPORT COMPLETED

        alert(

            saved +

            ' pages exported. Upload them to GitHub to publish.'

        );

    } catch (error) {

        alert(

            saved +

            ' pages saved. ' +

            error.message

        );

    } finally {

        batch.disabled = false;

    }

};

// ==========================================
// QUICK LABEL CORRECTION
// ==========================================

function fixLabel(id) {

    const p = item(id);

    if (!p) return;

    const v = p.variants[0];


    // IDENTIFY MISSING INFORMATION

    const model = !p.model.trim();

    const sku = !String(v.sku ?? '').trim();

    const price =

        !String(v.price ?? '').trim() ||

        !Number.isFinite(Number(v.price)) ||

        Number(v.price) < 0;


    // CLOSE REVIEW WINDOW

    modal.close();


    // OPEN QUICK EDIT WINDOW

    popup(

        'Complete label',

        `

        <b>${esc(p.name)}</b>

        <p>

            ${esc(sec(p.section)?.name)}

            · ${esc(p.model)}

        </p>


        ${model
            ? field(
                'model',
                'Display model',
                '',
                true,
                35
            )
            : ''
        }


        ${sku
            ? field(
                'sku',
                'Finish SKU',
                '',
                true,
                42
            )
            : ''
        }


        ${price ? `

            <label>

                Price (CAD)

                <input
                    name="price"
                    type="number"
                    min="0"
                    max="9999999"
                    step="0.01"
                    required
                >

            </label>

        ` : ''}


        <div class="controls">

            <button
                type="button"
                onclick="returnToReview()"
            >

                Back

            </button>

            <button class="dark end">

                Save changes

            </button>

        </div>

        `,


        // SAVE CORRECTED INFORMATION

        f => {

            if (model) {

                const value =
                    f.get('model').trim();


                // PREVENT DUPLICATE MODELS

                if (

                    db.items.some(x =>

                        x.id !== id &&

                        x.section === p.section &&

                        x.brand.toLowerCase() ===
                        p.brand.toLowerCase() &&

                        x.model.toLowerCase() ===
                        value.toLowerCase()

                    )

                ) {

                    alert(
                        'This model already exists in this section.'
                    );

                    return false;

                }

                p.model = value;

            }


            // UPDATE SKU

            if (sku) {

                v.sku = f.get('sku').trim();

            }


            // UPDATE PRICE

            if (price) {

                v.price = f.get('price');

            }


            // SAVE AND REFRESH DASHBOARD

            save();

            setTimeout(returnToReview, 0);

        }

    );


    // AUTOMATICALLY FOCUS FIRST FIELD

    modal.querySelector('input').focus();

}


// ==========================================
// RETURN TO PENDING PRODUCTS
// ==========================================

function returnToReview() {

    modal.close();

    by('labelStats')
        .querySelector('button')
        .click();

}

// ==========================================
// KOHLER CANADA CATALOGUE REPORT
// ==========================================

function kohlerReport() {

    closeSettings();

    const ready = new Set();

    const missing = new Set();

    const review = [];


    // CHECK ALL SHOWROOM PRODUCTS

    for (const p of db.items) {

        if (

            p.brand.trim().toUpperCase() !== 'KOHLER'

        ) continue;


        // NORMALIZE M3 MODEL NUMBERS

        const model = p.model
            .trim()
            .toUpperCase()
            .replace(/^K-?((?:T)?\d)/, '$1');


        // VALIDATE MODEL FORMAT

        if (

            !/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(model)

        ) {

            review.push([

                p,

                'Check model number'

            ]);

            continue;

        }


        // CHECK EXISTING CATALOGUE

        const v = withCatalogue(p).variants[0];

        if (

            v.productUrl?.startsWith(

                'https://www.kohler.ca/en/products/'

            )

        ) {

            ready.add(model);

            continue;

        }


        // CHECK POSSIBLE FINISH CONFLICT

        const test = withCatalogue({

            ...p,

            variants: [
                {
                    finish: ''
                }
            ]

        });


        if (test.variants[0].productUrl) {

            review.push([

                p,

                'Check finish'

            ]);

        } else {

            missing.add(model);

        }

    }


    // ==========================================
    // REPORT WINDOW
    // ==========================================

    popup(

        'KOHLER Canada',

        `

        <p>

            Warehouse ${esc(warehouse.id)}

            · All sections

        </p>


        <b>

            Matched models: ${ready.size}

        </b>


        <p>

            Missing from local catalogue:

            ${missing.size}

        </p>


        ${missing.size ? `

            <textarea

                id="kohlerList"

                readonly

                rows="7"

                style="width:100%;padding:12px"

            >${esc(
                [...missing].sort().join('\n')
            )}</textarea>


            <button

                type="button"

                class="dark"

                id="copyKohler"

            >

                Copy missing models

            </button>

        ` : ''}


        <details ${review.length ? 'open' : ''}>

            <summary>

                Labels to review (${review.length})

            </summary>


            ${review.map(([p, reason]) => `

                <div class="row">

                    <p>

                        <b>

                            ${esc(p.model || p.name)}

                        </b>

                        · ${esc(sec(p.section)?.name)}

                        <br>

                        ${reason}

                    </p>


                    <button

                        type="button"

                        value="${esc(p.id)}"

                        onclick="modal.close(); edit(this.value)"

                    >

                        Edit

                    </button>

                </div>

            `).join('')}

        </details>

        `

    );


    // ==========================================
    // COPY MISSING MANUFACTURER MODELS
    // ==========================================

    if (missing.size) {

        by('copyKohler').onclick = async () => {

            const list = by('kohlerList');

            try {

                await navigator.clipboard.writeText(
                    list.value
                );

                by('copyKohler').textContent =
                    'Copied';

            } catch {

                list.select();

                alert(
                    'Press Ctrl+C or Command+C to copy.'
                );

            }

        };

    }

}


// ==========================================
// ADD REPORT TO SETTINGS
// ==========================================

const kohlerButton =
    document.createElement('button');

kohlerButton.textContent =
    'KOHLER Canada report';

kohlerButton.onclick = kohlerReport;

info.after(kohlerButton);

// ==========================================
// PRODUCT DATABASE SETTINGS
// ==========================================

function databaseMenu(text, action) {

    const b = document.createElement('button');

    b.textContent = text;

    b.onclick = () => {

        closeSettings();

        action();

    };

    kohlerButton.before(b);

}


// ==========================================
// MULTIPLE M3 EXCEL IMPORT
// ==========================================

databaseMenu('Import product database', () => {

    const input = document.createElement('input');

    input.type = 'file';

    input.accept = '.xlsx';

    input.multiple = true;


    input.onchange = async () => {

        const files = [];

        const errors = [];


        // READ ALL SELECTED FILES

        for (const file of input.files) {

            try {

                const rows = await readM3(file);


                // IDENTIFY FILE NAME

                const title = file.name.replace(
                    /\.xlsx$/i,
                    ''
                );


                // AUTOMATIC BRAND DETECTION

                const brand = title.match(

                    /^(Riobel[ -]?Pro|Kohler|Blanco|Delta|Brizo|Riobel|Toto|Moen|Hansgrohe|Fiora|Maax|Acritec)\b/i

                )?.[0] || '';


                // PREPARE PRODUCT INFORMATION

                files.push({

                    file: file.name,

                    brand,

                    rows: rows.map(r => ({

                        ...r,

                        model: r.name.split(/\s+/)[0]

                    }))

                });


            } catch (e) {

                errors.push(

                    file.name +

                    ' — ' +

                    e.message

                );

            }

        }


        // REPORT IMPORT ERRORS

        if (errors.length) {

            alert(errors.join('\n'));

        }


        // OPEN PRODUCT REVIEW

        if (files.length) {

            manufacturerManager(files);

        }

    };


    input.click();

});


// ==========================================
// MANUFACTURER MANAGER SETTINGS
// ==========================================

databaseMenu(

    'Manufacturer Manager',

    () => manufacturerManager()

);

function manufacturerManager(incoming = []) {

    // MANUFACTURER MODEL REFERENCES

    const refs = [

        ['989900', 'CRVLL', 'Caroma', '989900'],

        ['21-019', 'AVALANCHE', 'Gerber', 'G0021019'],

        ['HV5000E', 'BIDET', 'Bemis', 'HV5000E 000'],

        ['21-187CT', 'BURR RIDGE', 'Gerber', 'G0021187CT'],

        ['21-021', 'LEMORA', 'Gerber', 'G0021021']

    ];


    // IDENTIFY ORIGINAL M3 MODEL

    const key = f => f.file.toLowerCase();

    const original = r =>
        r.name.trim().split(/\s+/)[0];

    const saved = db.productFiles || [];

    const map = new Map(
        saved.map(f => [key(f), f])
    );

    const replaced = [];


    // PRESERVE PREVIOUS CORRECTIONS

    for (const f of incoming) {

        const old = map.get(key(f));

        if (old) {

            replaced.push(f.file);

        }

        const prior = new Map(
            old?.rows.map(r => [r.sku, r])
        );

        map.set(key(f), {

            ...f,

            rows: f.rows.map(r => {

                const p = prior.get(r.sku);

                if (
                    !p ||
                    original(p) !== original(r)
                ) {

                    return r;

                }

                return {

                    ...p,
                    ...r,

                    brand: p.brand ?? old.brand,

                    model: p.model,

                    reviewed:
                        p.reviewed &&
                        p.name === r.name

                };

            })

        });

    }


    // IDENTIFY INDIVIDUAL PRODUCTS

    const files = [...map.values()].map(f => ({

        ...f,

        section: f.file.replace(/\.xlsx$/i, ''),

        rows: f.rows.map(r => {

            const m3Model = original(r);

            const hit = refs.find(

                ([id, word]) =>

                    id === m3Model.toUpperCase() &&

                    r.name.toUpperCase().includes(word)

            );

            const custom =
                r.model &&
                r.model !== m3Model;

            const edited =
                r.manufacturerModel !== undefined;

            return {

                ...r,

                m3Model,

                brand: edited
                    ? r.brand
                    : hit?.[2] ||
                      r.brand ||
                      f.brand ||
                      '',

                manufacturerModel:
                    r.manufacturerModel ??
                    (custom
                        ? r.model
                        : hit?.[3] || ''),

                reviewed: edited
                    ? r.reviewed
                    : !!hit && !custom

            };

        })

    }));


    // EMPTY DATABASE

    if (!files.length) {

        return alert(
            'Use Import product database first.'
        );

    }


    // MANUFACTURER MANAGER WINDOW

    popup(

        'Manufacturer Manager',

        `

        <p>
            Warehouse ${esc(warehouse.id)}
            · Display labels stay unchanged.
        </p>

        ${replaced.length

            ? '<p>Replacing ' +
              esc(replaced.join(', ')) +
              '</p>'

            : ''

        }

        ${files.map((f, i) => `

            <details ${files.length === 1 ? 'open' : ''}>

                <summary>

                    ${esc(f.section)}
                    · ${f.rows.length} SKUs

                </summary>

                ${f.rows.map((r, j) => {

                    const k = i + '_' + j;

                    return `

                        <div class="variant" data-product>

                            <b>
                                M3 model ${esc(r.m3Model)}
                            </b>

                            <p>

                                SKU ${esc(r.sku)}
                                · ${money(r.price)}

                                <br>

                                ${esc(r.name)}

                            </p>

                            <div class="grid">

                                ${field(
                                    'brand' + k,
                                    'Brand',
                                    r.brand
                                )}

                                ${field(
                                    'ref' + k,
                                    'Manufacturer model',
                                    r.manufacturerModel
                                )}

                            </div>

                            <label class="check">

                                <input
                                    type="checkbox"
                                    name="ok${k}"
                                    ${r.reviewed ? 'checked' : ''}
                                >

                                <span></span>

                            </label>

                        </div>

                    `;

                }).join('')}

            </details>

        `).join('')}

        <div class="controls">

            <button class="dark">

                Save database

            </button>

        </div>

        `,


        // SAVE PRODUCT INFORMATION

        form => {

            if (

                replaced.length &&

                !confirm(
                    'Replace these sections? Rows missing from the new files will be removed from the product database.'
                )

            ) {

                return false;

            }

            const productFiles = files.map(

                (f, i) => ({

                    ...f,

                    brand: '',

                    rows: f.rows.map((r, j) => {

                        const k = i + '_' + j;

                        const brand = form.get(
                            'brand' + k
                        ).trim();

                        const manufacturerModel = form.get(
                            'ref' + k
                        ).trim();

                        const reviewed = !!(

                            brand &&
                            manufacturerModel &&
                            form.has('ok' + k)

                        );

                        return {

                            ...r,

                            brand,

                            manufacturerModel,

                            reviewed,

                            model:
                                manufacturerModel ||
                                r.m3Model,

                            needsReview: !reviewed

                        };

                    })

                })

            );


            // SAVE WITHOUT MODIFYING DISPLAY LABELS

            try {

                workspace.save({

                    ...db,

                    productFiles

                });

                db.productFiles = productFiles;

            } catch {

                alert(
                    'Could not save. Check browser storage.'
                );

                return false;

            }

        }

    );


    // AUTOMATIC REVIEW STATUS

    modal.querySelectorAll(
        '[data-product]'
    ).forEach(row => {

        const [brand, ref, ok] =
            row.querySelectorAll('input');

        function update() {

            ok.disabled =

                !brand.value.trim() ||
                !ref.value.trim();

            if (ok.disabled) {

                ok.checked = false;

            }

            row.querySelector('span').textContent =

                ok.checked

                    ? 'Matched'

                    : 'Needs review · Check to confirm';

        }

        row.oninput = e => {

            if (e.target !== ok) {

                ok.checked = false;

            }

            update();

        };

        update();

    });

}
