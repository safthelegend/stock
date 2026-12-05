/* ============================================================================
   Stock The Block — the Work With Us form
   ----------------------------------------------------------------------------
   Moved unchanged from assets/mainpage.js when the form moved to its own page
   (work-with-us.html): same fields, same two destinations, same spam traps.
   Only the thanks animation changed: the box by the form now opens its lid.

   Writes each submission into Firestore's contactSubmissions collection
   (see assets/firebase-init.js). The success card only appears once the
   write is confirmed; previously this fired on every submit regardless
   of whether anything was actually sent anywhere.

   Load after assets/site.js and assets/box.js, with firebase-init.js as a
   module on the same page.
   ========================================================================= */
(function () {
    "use strict";
    var $ = function (s) { return document.querySelector(s); };
    var form = $("#joinForm");
    if (!form) return;
    var joinBtn = form.querySelector("[data-ffb]");
    var joinErr = $("#joinFormError");
    /* firebase-init.js is a <script type="module">, which loads
       asynchronously — a fast click could beat it. Resolves as soon as it's
       ready, or after 4s so a slow/broken load fails visibly instead of
       hanging the button forever. */
    function waitForFirebase() {
        return new Promise(function (resolve) {
            if (window.STB_FIREBASE) return resolve(window.STB_FIREBASE);
            var t = setTimeout(function () { resolve(window.STB_FIREBASE || null); }, 4000);
            addEventListener("stb-firebase-ready", function once() {
                clearTimeout(t);
                removeEventListener("stb-firebase-ready", once);
                resolve(window.STB_FIREBASE);
            });
        });
    }
    /* Spam traps. Bots fill every field, including one people can't see, and
   submit within a second of the page loading. Either way they get the same
   "thanks" card a person gets, so they learn nothing, and nothing is saved. */
    var loadedAt = Date.now();
    function showDone() {
        $("#formWrap").innerHTML = '<div class="done-card"><h3 style="font-size:19px;font-weight:600;margin:0;color:var(--brand);">Logged. We’ll be in touch.</h3><p style="font-size:14px;color:var(--text);margin:8px 0 0;line-height:1.6;">Thanks, expect a reply within a few school days.</p></div>';
        if (window.STB && STB.boxBurst) STB.boxBurst($("#joinBox"), 2600);
    }
    /* Each message goes two ways at once: into Firestore (contactSubmissions),
       and by email to the team inbox through FormSubmit (formsubmit.co), a free
       form-to-email service. The thanks card shows if either one lands, so a
       message isn't lost when one of them is down. FormSubmit asks the inbox
       to confirm the very first message it gets ("Activate Form"); from then
       on every message arrives as an email, with Reply going to the sender. */
    var MAIL_TO = "stockingtheblock@gmail.com";
    function emailIt(p) {
        return fetch("https://formsubmit.co/ajax/" + MAIL_TO, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
                _subject: "Website message from " + p.name + " (" + p.role + ")",
                _template: "table",
                Name: p.name, email: p.email, Role: p.role,
                "School or organization": p.org || "—", Message: p.message || "—"
            })
        }).then(function (r) { return r.json(); }).then(function (j) {
            if (String(j.success) !== "true") throw new Error(j.message || "Email not sent");
        });
    }
    form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (joinErr) joinErr.hidden = true;
        if (form.website.value || Date.now() - loadedAt < 3000) { showDone(); return; }
        var payload = {
            name: form.name.value.trim(), email: form.email.value.trim(), role: form.role.value,
            org: form.org.value.trim(), message: form.message.value.trim()
        };
        joinBtn.disabled = true;
        joinBtn.textContent = "Sending…";
        var saved = waitForFirebase().then(function (fb) {
            if (!fb) throw new Error("firebase-unavailable");
            return fb.addDoc(fb.collection(fb.db, "contactSubmissions"), Object.assign({ createdAt: fb.serverTimestamp() }, payload));
        });
        var mailed = emailIt(payload);
        Promise.allSettled([saved, mailed]).then(function (res) {
            if (res[1].status === "rejected") console.warn("Contact form email not sent:", res[1].reason);
            if (res[0].status === "fulfilled" || res[1].status === "fulfilled") { showDone(); return; }
            joinBtn.disabled = false;
            joinBtn.textContent = "Get in touch";
            if (joinErr) joinErr.hidden = false;
        });
    });
})();
