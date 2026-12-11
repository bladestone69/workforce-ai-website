// Set to false to disable the 2026 year-end website offer on every page immediately.
const YEAR_END_ENABLED = true;

const johannesburgDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Johannesburg',
    year: 'numeric', month: '2-digit', day: '2-digit'
}).formatToParts(new Date());
const datePart = name => johannesburgDate.find(part => part.type === name)?.value || '';
const today = `${datePart('year')}-${datePart('month')}-${datePart('day')}`;

if (YEAR_END_ENABLED && today >= '2026-12-01' && today <= '2026-12-31') {
    document.documentElement.classList.add('year-end-active');
}
