(() => {
    if (typeof pkg25s4Schema === 'undefined') return;

    const picker = document.getElementById('schema-table');
    const query = document.getElementById('schema-query');
    const exact = document.getElementById('lookup-exact');
    const results = document.getElementById('lookup-results');
    const status = document.getElementById('lookup-status');
    const tables = new Map(pkg25s4Schema.map(table => [table.name, table]));
    const fields = pkg25s4Schema.flatMap(table =>
        table.fields.map(field => ({ table, field, key: field.name.toLowerCase() }))
    );

    function element(tag, text = '') {
        const node = document.createElement(tag);
        node.textContent = text;
        return node;
    }

    for (const series of ['A', 'B', 'C']) {
        const group = element('optgroup');
        group.label = 'Table ' + series + ' Series';
        for (const table of tables.values()) {
            if (table.name.startsWith(series)) group.append(new Option(table.name, table.name));
        }
        picker.append(group);
    }

    function fieldName(name, term) {
        const code = element('code');
        if (!term) {
            code.textContent = name;
        } else {
            const start = name.toLowerCase().indexOf(term);
            const end = start + term.length;
            code.append(name.slice(0, start), element('mark', name.slice(start, end)), name.slice(end));
        }
        return code;
    }

    function typeInfo(field) {
        const info = element('div');
        info.append(element('code', field.type));
        const flags = [field.nullable ? 'NULL' : 'NOT NULL'];
        if (field.primaryKey) flags.push('Primary key');
        if (field.autoIncrement) flags.push('Auto-increment');
        info.append(element('small', flags.join(' · ')));
        return info;
    }

    function showRows(matches, term) {
        const wrap = element('div');
        wrap.className = 'lookup-scroll';
        wrap.tabIndex = 0;
        wrap.setAttribute('role', 'region');
        wrap.setAttribute('aria-labelledby', 'lookup-status');
        const grid = element('table');
        grid.setAttribute('aria-labelledby', 'lookup-status');
        const labels = term
            ? ['Table', 'Field', 'MySQL type', 'Description']
            : ['Field', 'MySQL type', 'Description'];
        const header = grid.createTHead().insertRow();
        for (const label of labels) {
            const th = element('th', label);
            th.scope = 'col';
            header.append(th);
        }
        const body = grid.createTBody();
        for (const { table, field } of matches) {
            const row = body.insertRow();
            const cells = [fieldName(field.name, term), typeInfo(field), field.description];
            if (term) {
                const link = element('button', table.name);
                link.type = 'button';
                link.className = 'lookup-table-link';
                link.addEventListener('click', () => {
                    const previous = query.value;
                    const scrollTop = wrap.scrollTop;
                    showTable(table.name);
                    const back = element('button', '← Back to results');
                    back.type = 'button';
                    back.className = 'lookup-table-link';
                    back.addEventListener('click', () => {
                        query.value = previous;
                        search();
                        results.querySelector('.lookup-scroll').scrollTop = scrollTop;
                        query.focus({ preventScroll: true });
                    });
                    results.prepend(back);
                    back.focus({ preventScroll: true });
                });
                const tableInfo = element('div');
                const details = element('details');
                details.append(element('summary', 'About this table'), table.description);
                tableInfo.append(link, details);
                cells.unshift(tableInfo);
            }
            cells.forEach((content, i) => {
                const cell = row.insertCell();
                cell.dataset.label = labels[i];
                cell.append(content);
            });
        }
        wrap.append(grid);
        results.append(wrap);
    }

    function clearResults() {
        status.textContent = '';
        results.replaceChildren();
    }

    function showTable(name) {
        clearResults();
        picker.value = name;
        query.value = '';
        const table = tables.get(name);
        if (!table) return;
        status.textContent = table.name + ' — ' + table.fields.length + ' fields';
        results.append(element('p', table.description));
        if (table.indexes.length) {
            results.append(element('p', 'Secondary indexes: ' + table.indexes.join(', ')));
        }
        showRows(table.fields.map(field => ({ field })), '');
    }

    function search() {
        clearResults();
        picker.value = '';
        const term = query.value.trim().toLowerCase();
        if (!term) return;
        const matches = fields.filter(item => exact.checked ? item.key === term : item.key.includes(term));
        if (!matches.length) {
            status.textContent = exact.checked
                ? 'No exact match. Uncheck “Exact match only” to include partial names.'
                : 'No matching fields. Try a shorter field name or check the spelling.';
            return;
        }
        // Keep schema order within each group, with exact matches first.
        matches.sort((a, b) => Number(b.key === term) - Number(a.key === term));
        const count = new Set(matches.map(item => item.table)).size;
        status.textContent = matches.length + (matches.length === 1 ? ' field in ' : ' fields in ')
            + count + (count === 1 ? ' table' : ' tables');
        const hint = exact.checked ? '' : 'Exact matches appear first. ';
        results.append(element('p', hint + 'Select a table name to view its full structure.'));
        showRows(matches, term);
    }

    picker.addEventListener('change', () => showTable(picker.value));
    query.addEventListener('input', search);
    exact.addEventListener('change', () => {
        if (query.value.trim()) search();
    });
    document.querySelectorAll('.lookup-examples button').forEach(button => {
        button.addEventListener('click', () => {
            query.value = button.textContent;
            search();
        });
    });
    document.getElementById('lookup-reset').addEventListener('click', () => {
        exact.checked = false;
        showTable('');
        picker.focus({ preventScroll: true });
    });
    document.getElementById('schema-size').textContent =
        'PKG25S4 · ' + tables.size + ' tables · ' + fields.length + ' fields';
    document.getElementById('lookup-controls').hidden = false;
    clearResults();
})();
