// The studio confirms availability. A preferred time is never a calendar reservation.
const callbackRoute = '/?enquiry=call#contact';
const zone = 'Africa/Johannesburg';
const dateLabel = new Intl.DateTimeFormat('en-ZA', {
    timeZone: zone, weekday: 'short', day: 'numeric', month: 'long', year: 'numeric'
});
const sastToday = () => new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);

let callDialog;
export function openCall() {
    if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) {
        window.location.assign(callbackRoute);
        return;
    }
    callDialog ??= createCallDialog();
    if (callDialog.open) return;
    callDialog.querySelector('[name="date"]').min = sastToday();
    callDialog.showModal();
    callDialog.scrollTop = 0;
}

function createCallDialog() {
    const dialog = document.createElement('dialog');
    dialog.id = 'studio-call';
    dialog.setAttribute('aria-labelledby', 'studio-call-title');
    dialog.innerHTML = `
        <div class="call-top">
            <div><img src="/studio/images/head.webp" alt="" width="44" height="44">Lockdown <em>Studios</em></div>
            <button class="call-close" type="button" aria-label="Close call request">
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
        </div>
        <div class="call-body">
            <h2 id="studio-call-title">Request a <em>15-minute call.</em></h2>
            <form class="call-form" aria-labelledby="studio-call-title" aria-describedby="call-explainer">
                <p id="call-explainer">Choose a time for the studio to call you. The team will confirm availability.</p>
                <fieldset>
                    <legend>South African time <span>SAST · UTC+02:00</span></legend>
                    <div class="call-pair">
                        <label>Preferred date<input name="date" type="date" required></label>
                        <label>Start time<input name="time" type="time" required></label>
                    </div>
                    <p class="call-preview" role="status" aria-live="polite" hidden></p>
                </fieldset>
                <div class="call-pair">
                    <label>Your name<input name="name" type="text" autocomplete="name" maxlength="120" required></label>
                    <label>Phone number<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="40" required></label>
                </div>
                <label>Topic (optional)
                    <select name="service">
                        <option value="Other">Choose a topic</option>
                        <option value="Game development">Game development</option>
                        <option value="3D or animation">3D or animation</option>
                        <option value="Website">Website</option>
                        <option value="App or digital tool">App or digital tool</option>
                        <option value="Automation or AI solution">Automation or AI</option>
                        <option value="Luna">Luna</option>
                    </select>
                </label>
                <p class="call-privacy">Your details go to the studio, outside the chat. <a href="/privacy.html">Privacy information</a></p>
                <p class="call-error" role="alert" hidden></p>
                <button class="call-action" type="submit">Request this time
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
                </button>
                <a class="call-fallback" href="/?enquiry=call#contact">Prefer a flexible time? Use the callback form</a>
            </form>
            <div class="call-result" role="status" tabindex="-1" hidden>
                <h3></h3>
                <p class="call-when"></p>
                <p class="call-outcome"></p>
                <a href="mailto:info@lockdownstudios.com" hidden>info@lockdownstudios.com</a>
                <button type="button" class="call-action">Close</button>
            </div>
        </div>`;
    document.body.append(dialog);

    const form = dialog.querySelector('form');
    const field = name => form.elements.namedItem(name);
    const date = field('date'), time = field('time'), name = field('name'), phone = field('phone');
    const preview = dialog.querySelector('.call-preview');
    const alert = dialog.querySelector('.call-error');
    const submit = dialog.querySelector('[type="submit"]');
    const result = dialog.querySelector('.call-result');
    const fallback = dialog.querySelector('.call-fallback');
    let pending = false;

    function checkTime() {
        date.min = sastToday();
        time.setCustomValidity('');
        date.setCustomValidity('');
        preview.hidden = true;
        if (!date.value || !time.value) return '';
        // Interpret the chosen wall-clock time in SAST even on a device in another zone.
        const start = Date.parse(date.value + 'T' + time.value + ':00+02:00');
        if (!Number.isFinite(start) || date.value < date.min) {
            date.setCustomValidity('Choose today or a later date in South Africa.');
        } else if (start <= Date.now()) {
            time.setCustomValidity('Choose a future time in South Africa.');
        } else {
            const when = dateLabel.format(start) + ' at ' + time.value + ' SAST';
            preview.textContent = when;
            preview.hidden = false;
            return when;
        }
        return '';
    }

    for (const input of [date, time]) {
        input.addEventListener('input', checkTime);
        input.addEventListener('change', checkTime);
    }
    for (const input of [name, phone]) input.addEventListener('input', () => input.setCustomValidity(''));
    form.addEventListener('input', () => { alert.hidden = true; });
    dialog.querySelector('.call-close').addEventListener('click', () => dialog.close());
    result.querySelector('button').addEventListener('click', () => dialog.close());
    fallback.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        if (pending || !result.hidden) return;
        form.reset();
        for (const input of [date, time, name, phone]) input.setCustomValidity('');
        preview.hidden = alert.hidden = true;
    });

    function finish(heading, when, message, needsEmail) {
        form.reset();
        form.hidden = true;
        result.querySelector('h3').textContent = heading;
        result.querySelector('.call-when').textContent = when;
        result.querySelector('.call-outcome').textContent = message;
        result.querySelector('a').hidden = !needsEmail;
        result.hidden = false;
        if (dialog.open) result.focus();
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (pending || form.hidden || event.submitter !== submit) return;
        const when = checkTime();
        name.setCustomValidity(name.value.trim() ? '' : 'Enter your name.');
        phone.setCustomValidity(/\d/.test(phone.value) ? '' : 'Enter a phone number.');
        if (!form.reportValidity() || !when) return;
        const payload = {
            enquiryType: 'call',
            name: name.value.trim(),
            phone: phone.value.trim(),
            service: field('service').value,
            contactPreference: 'Phone call',
            bestTime: when + ' (UTC+02:00)',
            source: 'website_codex_call'
        };
        pending = true;
        alert.hidden = fallback.hidden = true;
        form.setAttribute('aria-busy', 'true');
        for (const control of form.elements) control.disabled = true;
        submit.textContent = 'Sending request…';
        try {
            const response = await fetch('/api/save-lead', {
                method: 'POST', credentials: 'same-origin', redirect: 'error',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (response.ok && data.success === true) {
                if (data.notificationSent === true) {
                    finish('Request received', when, 'Your preferred call time is pending confirmation from the team.', false);
                } else {
                    const reference = data.reference ? ' Quote reference ' + data.reference + '.' : '';
                    finish('Request saved', when, 'The studio email notification failed. Please email us to confirm your time.' + reference + ' No need to submit again.', true);
                }
            } else if (response.status === 429 || response.status === 503 || response.status < 500) {
                alert.textContent = response.status === 429
                    ? 'Too many requests. Please wait a few minutes and try again.'
                    : 'Your request couldn’t be sent. Try again later or email info@lockdownstudios.com.';
                alert.hidden = false;
            } else {
                throw new Error('Unknown delivery status');
            }
        } catch {
            // No automatic retry. The server may already have stored the enquiry.
            finish('Delivery unconfirmed', when, 'We couldn’t verify whether the studio received your request. Please email us to check before trying again.', true);
        } finally {
            pending = false;
            form.removeAttribute('aria-busy');
            if (!form.hidden) {
                for (const control of form.elements) control.disabled = false;
                submit.textContent = 'Request this time';
                fallback.hidden = false;
                if (dialog.open) submit.focus();
            }
        }
    });
    return dialog;
}
