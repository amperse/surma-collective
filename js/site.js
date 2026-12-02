/* ==========================================================================
   SURMA COLLECTIVE — the four things on the site that need a script
   1. The header gets a little shorter once the page is scrolled
   2. On tablets and phones, the three lines open and close the menu
   3. A work opens large over the page when it is clicked
   4. The contact form sends its message and says "Sent!" or "Error"
   ========================================================================== */

/* CONTACT FORM SETTINGS -----------------------------------------------------
   Messages are delivered by Web3Forms (web3forms.com), which emails them to the
   address the access key was created for. Paste the key between the quotes.
   While the quotes are empty the form cannot send, and pressing Send shows "Error". */
var FORM_ACCESS_KEY = '';
var FORM_SUBJECT = 'New message from the Surma Collective website';
/* ------------------------------------------------------------------------- */

(function () {
  'use strict';

  /* 1. HEADER ------------------------------------------------------------ */

  var root = document.documentElement;
  function onScroll() {
    root.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();


  /* 2. MENU BUTTON (tablets and phones) ----------------------------------- */

  var siteHeader = document.querySelector('.site-header');
  var menuButton = document.querySelector('.menu-button');
  var menu = document.getElementById('site-nav');
  if (siteHeader && menuButton && menu) {
    var menuIsOpen = function () { return root.classList.contains('menu-open'); };
    var setMenu = function (open) {
      root.classList.toggle('menu-open', open);
      menuButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    menuButton.addEventListener('click', function () { setMenu(!menuIsOpen()); });

    // pressing anywhere else on the page closes it again
    var closeIfOutside = function (event) {
      if (menuIsOpen() && !siteHeader.contains(event.target)) { setMenu(false); }
    };
    document.addEventListener('pointerdown', closeIfOutside);
    document.addEventListener('click', closeIfOutside);

    // so does choosing a page, the Escape key, turning a tablet on its side, or coming back with the Back button
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) { setMenu(false); }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuIsOpen()) {
        setMenu(false);
        menuButton.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (menuIsOpen() && window.getComputedStyle(menuButton).display === 'none') { setMenu(false); }
    });
    window.addEventListener('pageshow', function () { setMenu(false); });
  }


  /* 3. ENLARGED WORK ------------------------------------------------------ */

  var workLinks = document.querySelectorAll('.work__link');
  if (workLinks.length) {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
      '<button type="button" class="lightbox__close" aria-label="Close">×</button>' +
      '<img class="lightbox__image" alt="">' +
      '<p class="lightbox__caption"><span class="work__artist"></span><br><span class="work__title"></span></p>';
    document.body.appendChild(box);

    var bigImage = box.querySelector('.lightbox__image');
    var closeButton = box.querySelector('.lightbox__close');
    var openedFrom = null;

    var openWork = function (link) {
      var thumb = link.querySelector('img');
      var caption = link.parentNode.querySelector('.work__caption');
      openedFrom = link;
      bigImage.src = link.getAttribute('href');
      bigImage.alt = thumb ? thumb.alt : '';
      box.querySelector('.work__artist').textContent = caption.querySelector('.work__artist').textContent;
      box.querySelector('.work__title').textContent = caption.querySelector('.work__title').textContent;
      box.setAttribute('aria-label', bigImage.alt);
      box.hidden = false;
      root.classList.add('has-lightbox');
      closeButton.focus();
    };

    var closeWork = function () {
      if (box.hidden) { return; }
      box.hidden = true;
      bigImage.removeAttribute('src');
      root.classList.remove('has-lightbox');
      if (openedFrom) { openedFrom.focus(); }
    };

    Array.prototype.forEach.call(workLinks, function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        openWork(link);
      });
    });
    box.addEventListener('click', closeWork);            // a click anywhere closes it
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { closeWork(); }
      if (event.key === 'Tab' && !box.hidden) {          // keep the keyboard inside while it is open
        event.preventDefault();
        closeButton.focus();
      }
    });
  }


  /* 4. CONTACT FORM ------------------------------------------------------- */

  var form = document.querySelector('.contact__form');
  if (form) {
    var button = form.querySelector('.contact__send');
    var status = form.querySelector('.contact__status');
    var labels = { ready: 'Send', sent: 'Sent!', error: 'Error' };
    var messages = {
      ready: '',
      sent: 'Your message has been sent.',
      error: 'Sorry, your message could not be sent. Please try again, or email sv@surmacollective.com.'
    };
    var sending = false;

    var show = function (state) {
      button.textContent = labels[state];
      status.textContent = messages[state];
      form.setAttribute('data-state', state);
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();          // the browser has already checked the three boxes are filled in
      if (sending) { return; }
      if (!FORM_ACCESS_KEY) { show('error'); return; }
      if (form.elements.botcheck.checked) {   // a hidden box only spam robots tick: say "Sent!" and send nothing
        form.reset();
        show('sent');
        return;
      }

      var data = {
        access_key: FORM_ACCESS_KEY,
        subject: FORM_SUBJECT,
        from_name: 'Surma Collective website',
        name: form.elements.name.value,
        email: form.elements.email.value,
        message: form.elements.message.value
      };

      sending = true;
      button.disabled = true;
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (reply) {
            var refused = reply.success === false || reply.success === 'false' || reply.ok === false;
            if (!response.ok || refused) { throw new Error('not sent'); }
          });
        })
        .then(function () {
          form.reset();
          show('sent');
        })
        .catch(function () {
          show('error');               // what the visitor typed stays in the boxes
        })
        .then(function () {
          sending = false;
          button.disabled = false;
        });
    });

    // as soon as the visitor types again, the button goes back to "Send"
    form.addEventListener('input', function () {
      if (form.getAttribute('data-state') !== 'ready') { show('ready'); }
    });
  }
})();
