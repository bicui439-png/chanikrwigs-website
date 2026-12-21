"""Builds the static pages of the Chani Kramer Wigs site from shared parts.
Run:  python3 build.py   -> writes docs/*.html
"""
from pathlib import Path

OUT = Path(__file__).parent / "docs"

ICON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 2.6a9.4 9.4 0 0 0-8.1 14.2L2.6 21.4l4.7-1.2A9.4 9.4 0 1 0 12 2.6z"/><path fill="currentColor" d="M8.6 7.4c.2-.4.5-.4.8-.4h.6c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.5.7c-.1.2-.2.4 0 .6.5.9 1.2 1.7 2.1 2.3.3.2.6.3.8.1l.7-.8c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.3.4.5 0 .6-.3 1.4-.9 1.8-.6.4-1.6.6-3.3-.1-2-.9-3.6-2.6-4.4-4.3-.6-1.4-.4-2.6.2-3.2z"/></svg>'
ICON_IG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.6" cy="6.4" r="1.2" fill="currentColor"/></svg>'
ICON_FB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.6 22v-8.4h2.9l.5-3.4h-3.4V8.1c0-1 .4-1.7 1.8-1.7H17V3.3c-.3 0-1.4-.1-2.6-.1-2.6 0-4.3 1.6-4.3 4.4v2.6H7.2v3.4h2.9V22h3.5z"/></svg>'

PHONE = "718-676-6003"
WA_LINK = "https://wa.me/17186766003"
IG_LINK = "https://www.instagram.com/chanikr/"
FB_LINK = "https://www.facebook.com/Chani-kramer-wigs-salon-134208143738070/"


# The "boutique" look (Poppins + Playfair, bordeaux/brown/beige/gold), on every page since Abe's Dec 17 OK.
BOUTIQUE_CSS = (Path(__file__).parent / "src" / "boutique.css").read_text(encoding="utf-8")

def head(title, desc):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="icon" href="img/favicon.png">
<link rel="preload" href="fonts/adore-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/overthinking.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css?v=20261221a">
<script>
// Sentry: reports page errors (e.g. a booking form that breaks on a customer's phone) to the
// "chanikrwigs" project. Errors only: no performance tracing, no session recordings, no personal data.
window.sentryOnLoad=function(){{Sentry.init({{
  environment:location.hostname==="chanikrwigs.com"?"production":"preview",
  sendDefaultPii:false,tracesSampleRate:0,replaysSessionSampleRate:0,replaysOnErrorSampleRate:0,
  allowUrls:[/chanikrwigs\\.com/,/chanikrwigs\\.pages\\.dev/],
  ignoreErrors:["ResizeObserver loop","Non-Error promise rejection captured"]
}})}};
</script>
<script src="https://js.sentry-cdn.com/c858e752d1bfcbb1b54778217680bdb6.min.js" crossorigin="anonymous"></script>
<style>{BOUTIQUE_CSS}</style>
</head>
<body class="boutique">
"""


def header(active):
    def a(href, label, key):
        cls = ' class="active"' if key == active else ""
        return f'<a href="{href}"{cls}>{label}</a>'
    return f"""<header class="site-header"><div class="wrap">
  <a class="logo" href="index.html" aria-label="Chani Kramer Wigs Salon - home"><img src="img/logo.png" alt="Chani Kramer Wigs Salon" width="348" height="130"></a>
  <button class="menu-toggle" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav class="nav" id="nav">
    {a("index.html", "Home", "home")}
    {a("about.html", "About", "about")}
    {a("collections.html", "Collections", "collections")}
    {a("kallah.html", "Kallah", "kallah")}
    {a("faq.html", "FAQ", "faq")}
    {a("shop/", "Shop", "shop")}
    <a href="{IG_LINK}" target="_blank" rel="noopener">Gallery</a>
    <a href="#visit" data-open-visit>Visit</a>
    <a class="btn" href="book.html">Book now</a>
  </nav>
</div></header>
"""


CONTACT_FORM = """<form class="form" data-form="contact" novalidate>
  <h3>Have a question? We're here to help</h3>
  <div class="row"><input name="name" placeholder="Name" autocomplete="name" required></div>
  <div class="row"><input name="email" type="email" placeholder="Email" autocomplete="email"></div>
  <div class="row"><input name="phone" type="tel" placeholder="Phone" autocomplete="tel" required></div>
  <div class="row"><textarea name="message" placeholder="Message" required></textarea></div>
  <div class="actions"><button class="btn" type="submit">Send</button></div>
  <p class="note" role="status"></p>
</form>"""


SUBSCRIBE = """<section class="subscribe" id="subscribe"><div class="wrap">
  <div class="sub-head">
    <h2>Get $50 off your next wig</h2>
    <p>Join our list for $50 off your next wig, plus early access to every sale, new collections and private offers, straight to your phone.</p>
  </div>
  <form data-form="subscribe" novalidate>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="sub-grid">
      <input name="first" placeholder="First name" autocomplete="given-name" required>
      <input name="last" placeholder="Last name" autocomplete="family-name" required>
      <input name="phone" type="tel" placeholder="Mobile phone" autocomplete="tel" required>
      <input name="email" type="email" placeholder="Email (optional)" autocomplete="email">
      <div class="bday"><span>Birthday <small>(optional)</small></span>
        <select name="bmonth" aria-label="Birthday month"><option value="">Month</option>MONTHS</select>
        <select name="bday" aria-label="Birthday day"><option value="">Day</option>DAYS</select>
      </div>
      <button class="btn" type="submit">Get my $50 off</button>
    </div>
    <p class="fine">$50 off: new subscribers only, one per customer, not combined with other offers. By subscribing you agree to receive promotional texts from Chani Kr Wigs Salon. Msg frequency varies. Msg &amp; data rates may apply. Reply STOP to unsubscribe. <a href="terms.html">Terms</a> &middot; <a href="privacy.html">Privacy</a></p>
    <p class="err" data-sub-msg></p>
  </form>
</div></section>
""".replace("MONTHS", "".join(f'<option value="{i}">{m}</option>' for i, m in enumerate(
    ["January", "February", "March", "April", "May", "June", "July", "August",
     "September", "October", "November", "December"], 1))
).replace("DAYS", "".join(f'<option value="{d}">{d}</option>' for d in range(1, 32)))


def footer():
    return SUBSCRIBE + f"""<footer class="footer"><div class="grid">
  <a class="flogo" href="index.html"><img src="img/logo-white.png" alt="Chani Kramer Wigs Salon" width="366" height="251"></a>
  <div class="contact-col">
    <div class="icons">
      <a href="{WA_LINK}" target="_blank" rel="noopener" aria-label="WhatsApp">{ICON_WA}</a>
      <a href="{IG_LINK}" target="_blank" rel="noopener" aria-label="Instagram">{ICON_IG}</a>
      <a href="{FB_LINK}" target="_blank" rel="noopener" aria-label="Facebook">{ICON_FB}</a>
    </div>
    <div class="addr">
      <a href="tel:+17186766003">{PHONE}</a><br>
      1474 60th Street<br>
      Brooklyn, New York<br>
      11219
    </div>
    <div class="hours" data-hours hidden></div>
  </div>
</div></footer>
<div class="copy"><div class="wrap">
  <span>Copyright <span data-year>2026</span> &copy; All rights reserved.</span>
  <span><a href="faq.html">FAQ</a><a href="privacy.html">Privacy Policy</a><a href="terms.html">Terms &amp; Conditions</a></span>
</div></div>

<a class="wa-float" href="{WA_LINK}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">{ICON_WA}</a>

<div class="modal" id="visit" role="dialog" aria-modal="true" aria-label="Visit the salon">
  <div class="box marble">
    <button class="close" aria-label="Close">&times;</button>
    <div class="body">
      <img class="mlogo" src="img/logo-white.png" alt="Chani Kramer Wigs Salon">
      <div class="cols">
        <div>
          <div class="framed"><img src="img/contact.webp" alt="The salon lounge" loading="lazy"></div>
          <div class="book-cta center"><a class="btn" href="book.html">Book an appointment</a></div>
          <div class="hours" data-hours hidden></div>
          <div class="map"><iframe title="Map to Chani Kramer Wigs Salon" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=Chani%20Kramer%20Wigs%20Salon%2C%201474%2060th%20St%2C%20Brooklyn%2C%20NY%2011219&amp;z=15&amp;output=embed"></iframe><a class="link-dir" href="https://www.google.com/maps/dir/?api=1&amp;destination=Chani%20Kramer%20Wigs%20Salon%2C%201474%2060th%20St%2C%20Brooklyn%2C%20NY%2011219" target="_blank" rel="noopener">Get directions &rarr;</a></div>
        </div>
        {CONTACT_FORM}
      </div>
    </div>
    <div class="bar">
      <span><a href="{WA_LINK}" target="_blank" rel="noopener" aria-label="WhatsApp">{ICON_WA}</a><a href="{IG_LINK}" target="_blank" rel="noopener" aria-label="Instagram">{ICON_IG}</a><a href="{FB_LINK}" target="_blank" rel="noopener" aria-label="Facebook">{ICON_FB}</a></span>
      <a href="tel:+17186766003">{PHONE}</a>
      <span>1474 60th street</span>
      <span>BK, NY, 11219</span>
    </div>
  </div>
</div>
<button class="chat-float" data-chat-open aria-label="Chat with us">{ICON_CHAT}<span>Chat with us</span></button>
<div class="chat-box" data-chat hidden role="dialog" aria-label="Chat with Chani Kramer Wigs Salon">
  <div class="chat-head"><b>Chani Kramer Wigs</b><small>Usually answers in seconds</small><button data-chat-close aria-label="Close chat">&times;</button></div>
  <div class="chat-log" data-chat-log><div class="msg bot">Hi! Ask me anything: booking, wig care, repairs, our collections.</div></div>
  <form class="chat-who" data-chat-who><p>So we can answer you by text too, please tell us (we'll text you a code to confirm your number):</p><input name="first" placeholder="First name" autocomplete="given-name" required maxlength="40"><input name="phone" type="tel" placeholder="Mobile phone" autocomplete="tel" required maxlength="20"><input name="email" type="email" placeholder="Email (optional)" autocomplete="email" maxlength="120"><button>Start chat</button><p class="fine">We'll also text our answers to your phone (and email them if you add your email). Msg &amp; data rates may apply. <a href="terms-conditions/">Terms</a> &middot; <a href="privacy-policy-2/">Privacy</a></p></form>
  <form class="chat-who chat-code" data-chat-code hidden><p data-code-msg>We texted you a 6-digit code. Please enter it:</p><input name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code" required maxlength="8" pattern="[0-9]{4,8}"><button>Verify</button><p class="fine"><a href="#" data-code-resend>Send a new code</a> &middot; <a href="#" data-code-change>Change number</a></p></form>
  <form class="chat-form" data-chat-form hidden><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><input name="message" maxlength="800" placeholder="Type your message&hellip;" autocomplete="off" required><button aria-label="Send">&rarr;</button></form>
</div>
<script src="js/site.js?v=20261221a"></script>
<script src="js/live.js?v=20261221a"></script>
"""


ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>'


def marquee(text):
    item = f"<span>{text}</span>" * 6
    return f'<div class="marquee" aria-hidden="true"><div class="track">{item}{item}</div></div>\n'


TESTIMONIALS = [
    ("Chanie and Co. were so helpful and honest and weren't trying to just make money off of me but really making sure I got the best fit, and most comfortable with for me! Highly recommend!", "Naomi Samberg"),
    ("I have no words! My daughter is a kallah and wig shopping is always hard. Chani and all her wonderful staff made this such a great experience. My daughter was so thrilled. And the new salon feels like a spa!", "Renee Pruzansky"),
    ("Chani is a real artist. I love my Rina. Thanks so much for making me feel beautiful with my new wig!!", "Anaëlle Adler"),
    ("I highly recommend Chani Kr Wigs for anyone looking for a top-notch experience. The combination of skilled stylists, a welcoming atmosphere, and quality products makes Chani Kr a cut above the rest.", "Brucha Fischman"),
    ("Not only was Chani and her staff calm and patient, everyone was friendly. And made sure I left extremely happy!! I cannot say enough nice things. Everyone needs a Chani Kramer wig!!!", "Avital Ruzohorsky"),
]


HOME_TITLE = "Chani Kramer Wigs Salon | Brooklyn"
HOME_DESC = "A boutique wig salon in Brooklyn. New wigs, repairs, wash & set and styling. Book your appointment online."


def page_from(name, title, desc, active):
    """Page kept as an HTML template in src/: shared head, header and footer are filled in at build time."""
    t = (Path(__file__).parent / "src" / f"{name}.html").read_text(encoding="utf-8")
    h = head(title, desc)
    return (t.replace("{{HEAD}}", h[:h.index("</head>")])
             .replace("{{HEADER}}", header(active))
             .replace("{{FOOTER}}", footer())
             .replace("<body>", '<body class="boutique">', 1))


def home():
    return page_from("home", HOME_TITLE, HOME_DESC, "home")


def about():
    return (head("About | Chani Kramer Wigs Salon", "Meet Chani - a boutique wig salon for the everyday woman in Brooklyn.")
        + header("about")
        + f"""<main>
<section class="page-hero photo-bg" style="background-image:url('img/about-hero.webp')">
  <h1 class="section-title">About us</h1>
</section>

<section class="hi marble">
  <div class="grid">
    <img src="img/chani.webp" alt="Chani Kramer" width="379" height="438">
    <div>
      <div class="script">hi there,</div>
      <p>I&rsquo;m Chani, a wife and mother, and the owner of Chani Kr Wigs.<br>A boutique wig salon for the everyday woman.</p>
      <p>Whilst selling and styling wigs for 10+ years,<br>my mission is to help every woman find a quality wig that suits her style, her look, and her budget.</p>
      <p>To help every woman feel beautiful.</p>
    </div>
  </div>
</section>

<section class="dream pink">
  <img src="img/quote.svg" alt="" style="width:50px;margin:0 auto -30px">
  <div class="script">this is my dream</div>
  <p>I dream of making your dreams come true.<br>What&rsquo;s your dream?</p>
  <a class="btn" href="book.html">Make your dream come true</a>
</section>

{marquee("We&rsquo;ve got to have a dream if we are going to make a dream come true.")}

<section class="salon" style="background:linear-gradient(#fff 0,#fff 140px,var(--blush-soft) 140px)">
  <h2 class="section-title">About our salon</h2>
  <div class="grid">
    <div>
      <p>A wig salon is a place where dreams come true.</p>
      <p>A kallah dreams of her future, a young woman dreams of her fresh new look, a mature woman dreams of her youthfulness.</p>
      <p>We dream of the delight in your eyes when a repair is done to perfection.</p>
      <p>We dream of the confidence in your eyes when you fall in love with your fresh new look.</p>
    </div>
    <img src="img/salon-lounge.webp" alt="Inside the salon" loading="lazy">
  </div>
</section>

<section class="whats marble">
  <div class="script">what&rsquo;s your dream?</div>
  <a class="btn" href="book.html">Make your dream come true</a>
</section>
</main>
"""
        + footer() + "</body>\n</html>\n")


def book():
    return (head("Book an appointment | Chani Kramer Wigs Salon", "Book a wig consultation, wash & set, reset or repair at Chani Kramer Wigs Salon in Brooklyn.")
        + header("book")
        + """<main class="marble book-wrap">
<p class="preview-note" data-preview-note>Preview: the times below are examples. Once the salon system is connected, they will be the real open times, and bookings will go straight into the system.</p>
<div class="book" id="booking">
  <div class="head">
    <div class="script">book your visit</div>
  </div>
  <div class="steps" aria-hidden="true"><span data-step-label="1">1. Service</span><span data-step-label="2">2. Date &amp; time</span><span data-step-label="3">3. Your details</span></div>

  <div class="panel on" data-panel="1">
    <div class="choices">
      <button class="choice" data-service="consultation"><div class="n">01</div><div class="t">New wig consultation</div><div class="d">Buy a new wig, buy a new look. Try on styles with our consultant and find the one for you.</div></button>
      <button class="choice" data-service="wash-set"><div class="n">02</div><div class="t">Wash &amp; Set</div><div class="d">Style a wig, style a vision. A full wash and set for your wig.</div></button>
      <button class="choice" data-service="repair"><div class="n">03</div><div class="t">Repair</div><div class="d">Repair a wig, repair a dream. Tell us what you need and we&rsquo;ll take care of it.</div></button>
    </div>
    <div class="callout" data-dropoff hidden>Please drop off your wig <b>3 business days before</b> your appointment. You can use the mail slot in our door at any time, day or night. Attach your name, phone number and instructions.</div>
    <div class="nav-row"><span></span><button class="btn" data-next="2" disabled>Continue</button></div>
  </div>

  <div class="panel" data-panel="2">
    <div class="month-nav"><button data-month="-1" aria-label="Previous month">&#8249;</button><b data-month-label></b><button data-month="1" aria-label="Next month">&#8250;</button></div>
    <div class="days" data-days></div>
    <div class="times" data-times></div>
    <div class="nav-row"><button class="link-back" data-back="1">&larr; Back</button><button class="btn" data-next="3" disabled>Continue</button></div>
  </div>

  <div class="panel" data-panel="3">
    <div class="summary" data-summary></div>
    <form class="form" data-form="booking" novalidate>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="two">
        <div class="row"><input name="first" placeholder="First name" autocomplete="given-name" required></div>
        <div class="row"><input name="last" placeholder="Last name" autocomplete="family-name" required></div>
        <div class="row"><input name="phone" type="tel" placeholder="Mobile phone" autocomplete="tel" required></div>
        <div class="row"><input name="email" type="email" placeholder="Email" autocomplete="email" required></div>
      </div>
      <div class="row"><select name="heard_from" required>
        <option value="">How did you hear about us?</option>
        <option>Instagram</option><option>A friend or family member</option><option>Google search</option>
        <option>WhatsApp status</option><option>Walked by the salon</option><option>I'm a returning customer</option><option>Other</option>
      </select></div>
      <div class="row"><textarea name="notes" placeholder="Anything we should know? (wig brand, what needs repair, etc.)"></textarea></div>
      <label class="consent promo"><input type="checkbox" name="promos" value="yes"> <span><b>Yes, send me our best sales &amp; exclusive offers!</b> Be the first to hear about new collections and special promotions.</span></label>
      <p class="fine">We'll text you about your appointment (confirmation and reminders). Msg &amp; data rates may apply. <a href="terms.html">Terms</a> &middot; <a href="privacy.html">Privacy</a></p>
      <p class="err" data-err></p>
      <div class="nav-row"><button type="button" class="link-back" data-back="2">&larr; Back</button><button class="btn" type="submit">Book appointment</button></div>
    </form>
  </div>

  <div class="panel" data-panel="4">
    <div class="done-box">
      <div class="script">thank you!</div>
      <p data-done-text></p>
      <p>Questions? Call or WhatsApp us at 718-676-6003.</p>
      <p style="margin-top:28px"><a class="btn" href="index.html">Back to home</a></p>
    </div>
  </div>
</div>
</main>
"""
        + footer() + '<script src="js/book.js?v=20261221a"></script>\n</body>\n</html>\n')



def collections():
    return page_from("collections", "Wig collections | Chani Kramer Wigs Salon",
                     "Rina, Naya, Nechami, Rochi Lipsker, Sary, BK and Zahava wigs at Chani Kramer Wigs Salon in Brooklyn.", "collections")


def kallah():
    steps = [
        ("01", "Come for a consultation", "Bring your mother, your sister or your best friend. We'll sit with you, hear what you're dreaming of, and help you try on styles."),
        ("02", "Choose your wig", "Pick your wig, put down a deposit, and it's set aside for you."),
        ("03", "Cut &amp; style", "Your wig is cut and styled to suit you. You pay the balance at the cut."),
        ("04", "Ready for the wedding", "Book a wash &amp; set before the big day, so it's perfect when you walk down the aisle."),
    ]
    steps_html = "".join(f'<div class="kstep"><div class="num">{n}</div><h3>{t}</h3><p>{d}</p></div>' for n, t, d in steps)
    return (head("Kallah wigs | Chani Kramer Wigs Salon", "Kallah wig shopping at Chani Kramer Wigs Salon in Brooklyn. Book your kallah consultation.")
        + header("kallah")
        + f"""<main>
<section class="kallah-hero marble">
  <div class="grid">
    <div>
      <div class="script">mazel tov, kallah!</div>
      <h1>Your first wig should feel like a dream.</h1>
      <p>A kallah dreams of her future. We dream of the confidence in your eyes when you fall in love with your fresh new look. Take your time, bring the people you love, and let us make wig shopping the easiest part of your engagement.</p>
      <a class="btn big" href="book.html#consultation">Book a kallah consultation</a>
    </div>
    <img src="img/kallah-1.webp" alt="A customer in her new wig" loading="lazy">
  </div>
</section>
<section class="ksteps pink">
  <h2 class="section-title">How it works</h2>
  <div class="grid">{steps_html}</div>
</section>
<section class="kquote marble m1">
  <img class="quote" src="img/quote.svg" alt="">
  <p>I have no words! My daughter is a kallah and wig shopping is always hard. Chani and all her wonderful staff made this such a great experience. My daughter was so thrilled. And the new salon feels like a spa!</p>
  <div class="name">Renee Pruzansky</div>
  <a class="btn" href="book.html#consultation">Book your consultation</a>
</section>
</main>
""" + footer() + "</body>\n</html>\n")


FAQS = [
    ("How do I book an appointment?", 'Book online on our <a href="book.html">booking page</a>, or call or WhatsApp us at 718-676-6003. Our assistant answers 24 hours a day, so you never wait on hold.'),
    ("What are your opening hours?", 'Our hours change with the season and the holidays. The <a href="book.html">booking page</a> always shows the days and times we\'re open.'),
    ("How does Wash &amp; Set drop-off work?", "Please drop off your wig 3 business days before your appointment. You can drop it off any time, day or night, through the mail slot in our door. Just attach your name, phone number and instructions."),
    ("Which wigs do you carry?", 'We carry <a href="collections.html#rina">Rina</a>, <a href="collections.html#naya">Naya</a>, <a href="collections.html#nechami">Nechami</a>, <a href="collections.html#rochi">Rochi Lipsker</a>, <a href="collections.html#sary">Sary</a>, <a href="collections.html#bk">BK</a> and <a href="collections.html#zahava">Zahava</a>. Come try them on at a consultation.'),
    ("What if the color I want isn't in the salon?", "We carry a big variety of stock, and we can usually get a color for you even if it isn't in the salon. Just ask."),
    ("How does paying for a new wig work?", "You put down a deposit to hold your wig. The balance is paid when your wig is cut."),
    ("Do you repair wigs?", 'Yes. <a href="book.html#repair">Book a repair</a> and tell us what needs fixing, and we\'ll take care of it.'),
    ("I'm a kallah. Where do I start?", 'Start with a consultation. See our <a href="kallah.html">kallah page</a> for how it works.'),
    ("Where are you?", "1474 60th Street, Brooklyn, NY 11219."),
]


def faq():
    items = "".join(f'<details class="qa"><summary>{q}</summary><div>{a}</div></details>' for q, a in FAQS)
    return (head("FAQ | Chani Kramer Wigs Salon", "Answers to common questions: booking, hours, wig drop-off, collections and payment.")
        + header("faq")
        + f"""<main class="marble faq-wrap">
<div class="faq-box">
  <h1 class="section-title">Questions &amp; answers</h1>
  {items}
  <p class="more">Still have a question? Call or WhatsApp us at 718-676-6003, or <a href="#visit" data-open-visit>send us a message</a>.</p>
</div>
</main>
""" + footer() + "</body>\n</html>\n")


PRIVACY = """<h1 class="section-title">Privacy Policy</h1>
<p class="sub">Privacy Policy | Chani Kr Wigs Salon (KR wigs LLC)</p>
<p><i>Last updated: July 18, 2026</i></p>
<p>Chani Kr Wigs Salon respects your privacy. This policy explains how we collect and use your personal information.</p>
<p><b>Information we collect.</b> When you book an appointment or contact us, we may collect your name, phone number, and appointment details.</p>
<p><b>How we use your information.</b> We use your information solely to schedule and manage your appointments and to send you appointment confirmations, reminders, and customer service notifications by SMS, if you have agreed to receive them.</p>
<p><b>Promotional messages.</b> From time to time, we may also send you promotional or marketing SMS messages (special offers, seasonal sales, event invitations) if you are an existing customer and have not opted out. You may opt out of promotional messages at any time by replying STOP. This will not affect appointment confirmation or reminder messages, which require a separate opt-in. We do not sell or share your mobile number with third parties for marketing purposes.</p>
<p><b>SMS consent and mobile information.</b> Mobile information will not be sold or shared with third parties for promotional or marketing purposes. SMS opt-in consent and phone numbers collected for SMS purposes are not shared with any third parties or affiliates for marketing purposes.</p>
<p><b>Opting out.</b> You may stop receiving SMS messages at any time by replying STOP to any message. Reply HELP for assistance, or contact us at 718-676-6003.</p>
<p><b>Data retention.</b> We keep your information only as long as needed to provide our services and comply with legal obligations.</p>
<p><b>Contact us.</b> Questions about this policy? Contact Chani Kr Wigs Salon at chani@chanikrwigs.com or 718-676-6003, 1474 60th St, Brooklyn, NY.</p>"""

TERMS = """<h1 class="section-title">Terms &amp; Conditions</h1>
<p class="sub">Terms &amp; Conditions | Chani Kr Wigs Salon</p>
<p>By providing your phone number and agreeing to receive text messages from Chani Kr Wigs Salon (KR wigs LLC), you consent to receive SMS informational messages, including appointment confirmations, appointment reminders, and customer service notifications.</p>
<p>Message frequency varies depending on your appointments and interactions with us.</p>
<p>Message and data rates may apply. Charges depend on your mobile carrier plan.</p>
<p><b>Opting out:</b> Reply STOP at any time to unsubscribe. You will receive a final confirmation message, and no further messages will be sent.</p>
<p><b>Help:</b> Reply HELP for assistance, call us at 718-676-6003, or email chani@chanikrwigs.com.</p>
<p><b>Privacy:</b> We do not sell or share your mobile information with third parties for promotional or marketing purposes. See our <a href="privacy.html">Privacy Policy</a> for details.</p>
<p>Carriers are not liable for delayed or undelivered messages.</p>"""


def legal(title, body):
    return (head(f"{title} | Chani Kramer Wigs Salon", title) + header("")
            + f'<main class="legal marble"><div class="legal-box">{body}</div></main>\n' + footer() + "</body>\n</html>\n")


# ---- "Comment WIG" pages (the Instagram auto-DM sends people here). Page styles are inline (WC_CSS) ----
WC_CSS = "<style>" + (Path(__file__).parent / "src" / "wigcare.css").read_text(encoding="utf-8") + "</style>\n</head>"
WIGCARE_PRODUCTS = [
    ("Milano Lace Band", "$25", "Keeps your wig secure and comfortable all day. No clips, no pressure.",
     "Slip it on just behind your hairline before you put on your wig. It grips the wig gently so it stays in place from morning to night."),
    ("Wig Brush", "$15", "Our Chani Kramer vent brush, the one we use in the salon. Detangles gently without frizz or pulling.",
     "Hold the hair in your hand and brush from the ends first, then work your way up. Never brush hard from the top down."),
    ("Macadamia Hair Mist", "$35", "A light leave-in conditioning spray (Macadamia Weightless Repair) that keeps the hair soft, shiny and easy to brush between washes.",
     "Spray lightly on the lengths and ends (never on the lace or the part), then brush through gently."),
    ("Wax Stick", "$10", "Our own Chani Kramer wax stick. Smooths flyaways at the part and hairline for a sleek, fresh-from-the-salon finish.",
     "Glide it lightly along the part or over any flyaways, then smooth with your finger. A little goes a long way."),
]


WC_ORDER = {'Milano Lace Band': 'Milano Lace Band ($25), color: nude / brown', 'Wig Brush': 'Wig Brush ($15)', 'Macadamia Hair Mist': 'Macadamia Hair Mist ($35)', 'Wax Stick': 'Wax Stick ($10)'}


def wigcare():
    cards = "".join(f"""
    <article class="wc-card">
      <div class="wc-num">{i+1}</div>
      <h3>{n}</h3>
      <div class="wc-price">{pr}</div>
      <p>{what}</p>
      <p class="wc-how"><b>How to use:</b> {how}</p>
      <a class="btn sh-order" href="{wa_order(WC_ORDER[n])}" target="_blank" rel="noopener">{ICON_WA} Order on WhatsApp</a>
    </article>""" for i, (n, pr, what, how) in enumerate(WIGCARE_PRODUCTS))
    return (head("Wig care: our top 4 products | Chani Kramer Wigs Salon",
                 "The 4 products we use to keep a wig looking great all day: Milano lace band, wig brush, Macadamia hair mist and wax stick. Available at the salon in Brooklyn.").replace("</head>", WC_CSS, 1)
        + header("")
        + f"""<main>
<section class="page-hero photo-bg" style="background-image:url('img/hero-station.webp')">
  <div><div class="script wc-script">keep it looking great</div><h1 class="section-title">Our top 4 wig care products</h1></div>
</section>

<section class="wc marble">
  <p class="wc-intro">These are the 4 things we reach for every day to keep a wig looking fresh from morning to night. Order any of them on WhatsApp, or pick them up at the salon.</p>
  <div class="wc-grid">{cards}
  </div>

  <div class="wc-routine">
    <h2 class="section-title">Your everyday routine</h2>
    <ol>
      <li><b>Morning:</b> put on the Milano lace band, then your wig. Brush gently from the ends up.</li>
      <li><b>During the day:</b> smooth any flyaways at the part with the wax stick.</li>
      <li><b>Between washes:</b> a light spray of Macadamia mist on the lengths keeps the hair soft and shiny.</li>
      <li><b>At night:</b> take the wig off, brush it gently and keep it on a wig head. No sleeping, swimming or blow drying in your wig.</li>
    </ol>
  </div>

  <div class="wc-cta">
    <p>Order on WhatsApp or pick them up at the salon. <a href="shop/">See all our wig care products</a>.<br>1474 60th Street, Brooklyn NY 11219 &middot; <a href="tel:+17186766003">{PHONE}</a></p>
    <a class="btn big" href="#visit" data-open-visit>Visit the salon</a>
    <a class="btn big light" href="book.html">Book an appointment</a>
  </div>
</section>
</main>
""" + footer() + "</body>\n</html>\n")


def top4():
    rows = "".join(f'<li><span class="n">{i+1}</span><span class="t">{n}</span><span class="p">{pr}</span>'
                   f'<a class="t4-order" href="{wa_order(WC_ORDER[n])}" target="_blank" rel="noopener">{ICON_WA} Order</a></li>'
                   for i, (n, pr, _, _) in enumerate(WIGCARE_PRODUCTS))
    return (head("Top 4 wig care products | Chani Kramer Wigs Salon",
                 "Milano lace band, wig brush, Macadamia hair mist and wax stick. Available at Chani Kramer Wigs Salon, Brooklyn.").replace("</head>", WC_CSS, 1)
        + f"""<main class="t4 marble">
  <a class="t4-logo" href="index.html"><img src="img/logo.png" alt="Chani Kramer Wigs Salon" width="232" height="87"></a>
  <h1>Our top 4 wig care products</h1>
  <p class="t4-sub">The ones from the video, to keep your wig looking great all day.</p>
  <ol class="t4-list">{rows}</ol>
  <p class="t4-note">Tap <b>Order</b> to order on WhatsApp. Pick up at the salon or we'll ship it to you.</p>
  <a class="btn big" href="shop/">Shop all wig care products</a>
  <a class="btn big light" href="wigcare/">How to use each one</a>
  <a class="btn big light" href="https://www.google.com/maps/dir/?api=1&amp;destination=Chani%20Kramer%20Wigs%20Salon%2C%201474%2060th%20St%2C%20Brooklyn%2C%20NY%2011219" target="_blank" rel="noopener">Get directions</a>
  <a class="btn big light" href="tel:+17186766003">Call {PHONE}</a>
  <a class="btn big light" href="book.html">Book an appointment</a>
  <p class="t4-addr">1474 60th Street, Brooklyn NY 11219</p>
</main>
</body>
</html>
""")



# ---- Instagram "Comment SPECIAL" page (Dec 2026): the December Rina Special picture + WhatsApp / booking buttons.
# The Instagram auto-reply can only send one text message, so it links here; the og:image shows the picture in the DM preview.
from urllib.parse import quote as _q
SPECIAL_WA = "https://wa.me/17186766003?text=" + _q("Hi! I have a question about the December Special")
def special():
    og = ('<meta property="og:title" content="December Special on the Rina collection | Chani Kramer Wigs">\n'
          '<meta property="og:description" content="$300 off Rina Lace Top, Skin Top and Feather, $200 off custom Rina, $700 off Rina Elite. Through December 31.">\n'
          '<meta property="og:image" content="https://chanikrwigs.com/img/december-special-og.jpg">\n'
          '<meta property="og:image:width" content="1080">\n<meta property="og:image:height" content="1080">\n'
          '<meta property="og:url" content="https://chanikrwigs.com/special/">\n<meta property="og:type" content="website">\n')
    return (head("December Special on the Rina collection | Chani Kramer Wigs Salon",
                 "$300 off Rina Lace Top, Skin Top and Feather, $200 off custom Rina wigs, $700 off Rina Elite ($900 off each when you buy 2). Through December 31 at our Brooklyn salon.")
            .replace("</head>", og + WC_CSS, 1)
        + f"""<main class="t4 sp marble">
  <img class="sp-img" src="img/december-special.jpg" width="1080" height="1730" alt="December Special on the Rina collection: $300 off Rina Lace Top, Skin Top and Feather wigs, and $200 off Rina Custom wigs. $700 off Rina Elite, or $900 off each when you and a friend come in together and both purchase a Rina Elite. Valid on in-stock wigs and special orders. Place your order with a deposit by December 31, and you can pick it up after. Falls are not included, and this special cannot be combined with the Kallah Sale. Available through December 31 at our Brooklyn salon, 1474 60th Street, during regular business hours.">
  <p class="t4-addr sp-note">Buying 2 Rina Elites yourself? You also get $900 off each.</p>
  <a class="btn big" href="{SPECIAL_WA}" target="_blank" rel="noopener">{ICON_WA} WhatsApp us</a>
  <a class="btn big light" href="book.html">Book a time</a>
  <a class="btn big light" href="tel:+17186766003">Call {PHONE}</a>
  <a class="btn big light" href="https://www.google.com/maps/dir/?api=1&amp;destination=Chani%20Kramer%20Wigs%20Salon%2C%201474%2060th%20St%2C%20Brooklyn%2C%20NY%2011219" target="_blank" rel="noopener">Get directions</a>
  <p class="t4-addr">1474 60th Street, Brooklyn NY 11219</p>
</main>
</body>
</html>
""")

# ---- Naya giveaway page (Jan 3-17, 2027). The Instagram "Comment NAYA" auto-DM (Zernio) links here.
# noindex: the page is only for people coming from the DM, not for Google. Styles in src/giveaway.css (Abe, Dec 21: redesign).
GIVEAWAY_CSS = "<style>" + (Path(__file__).parent / "src" / "giveaway.css").read_text(encoding="utf-8") + "</style>\n</head>"
GIVEAWAY_IG = "https://www.instagram.com/chanikr_wigs/"   # switch to the giveaway post's link on Jan 3
GIVEAWAY_MAP = "https://www.google.com/maps/dir/?api=1&amp;destination=Chani%20Kramer%20Wigs%20Salon%2C%201474%2060th%20St%2C%20Brooklyn%2C%20NY%2011219"
def giveaway():
    og = ('<meta property="og:title" content="Win a Naya wig | Chani Kramer Wigs">\n'
          '<meta property="og:description" content="Our Naya giveaway on Instagram: the prizes, how to enter and the rules.">\n'
          '<meta property="og:image" content="https://chanikrwigs.com/video/naya/naya-2.jpg">\n'
          '<meta property="og:url" content="https://chanikrwigs.com/giveaway/">\n<meta property="og:type" content="website">\n')
    items = ["Wig bag", "Wig head", "Wig brush", "Lift comb", "Wax stick", "Wig makeup", "Makeup brush", "Milano lace band"]
    return (head("Win a Naya wig | Chani Kramer Wigs Salon",
                 "Our Naya giveaway on Instagram: win a Naya wig, cut and styled for you. The prizes, how to enter and the rules.")
            .replace("</head>", og + GIVEAWAY_CSS, 1)
            .replace("</head>", NOINDEX, 1)
        + f"""<main class="gv">
  <header class="gv-hero">
    <video class="gv-hero-video" src="video/salon-signup.mp4" poster="video/salon-signup-poster.jpg" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>
    <a href="index.html"><img class="gv-logo" src="img/logo-white.png" width="366" height="251" alt="Chani Kramer Wigs Salon"></a>
    <div class="gv-hero-text">
      <p class="gv-kicker">The Naya giveaway</p>
      <h1>Win a Naya wig</h1>
      <p class="gv-hero-sub">Two winners. Entries close January 17.</p>
      <span class="gv-rule" aria-hidden="true"></span>
      <a class="gv-btn gv-btn-light" href="{GIVEAWAY_IG}" target="_blank" rel="noopener">Enter on Instagram</a>
    </div>
  </header>

  <section class="gv-prize gv-first" aria-labelledby="gv-p1">
    <div class="gv-prize-media">
      <video src="video/naya/naya-2.mp4" poster="video/naya/naya-2.jpg" width="360" height="480" autoplay muted loop playsinline preload="metadata" aria-label="A customer in her Naya wig"></video>
    </div>
    <div class="gv-prize-text">
      <p class="gv-which">First prize</p>
      <h2 class="gv-title" id="gv-p1">A Naya wig, cut and styled for you</h2>
      <p class="gv-prize-detail">17 inches, straight or wavy, your choice. Naya is our own line, with a very natural lace top.</p>
    </div>
  </section>

  <section class="gv-prize gv-second" aria-labelledby="gv-p2">
    <div class="gv-prize-media">
      <img src="img/shop-kallah.webp" alt="Wig bag, wig head, brush and wig care products" loading="lazy">
    </div>
    <div class="gv-prize-text">
      <p class="gv-which">Second prize</p>
      <h2 class="gv-title" id="gv-p2">Everything your wig needs at home</h2>
      <ul class="gv-items">{"".join(f"<li>{i}</li>" for i in items)}</ul>
    </div>
  </section>

  <section class="gv-enter" aria-labelledby="gv-how">
    <h2 id="gv-how">How to enter</h2>
    <ol class="gv-steps">
      <li><span>Follow <b>@chanikr_wigs</b> on Instagram.</span></li>
      <li><span>Like the giveaway post.</span></li>
      <li><span>Comment <b>NAYA</b> and tag 2 friends in the same comment.</span><span class="gv-step-note">Every comment with 2 tags is another entry.</span></li>
    </ol>
    <p class="gv-bonus"><b>Bonus entry:</b> share the giveaway post to your story and tag @chanikr_wigs.</p>
    <p class="gv-dates"><strong>Entries close January 17</strong>Sunday at 11:59 PM ET. We announce the winners in our Instagram stories on Monday, January 18.</p>
    <a class="gv-btn gv-btn-bordo" href="{GIVEAWAY_IG}" target="_blank" rel="noopener">Enter on Instagram</a>
  </section>

  <section class="gv-visit" aria-labelledby="gv-visit">
    <img src="img/hero-lounge.webp" width="1920" height="1279" alt="The lounge at Chani Kramer Wigs Salon">
    <div class="gv-visit-text">
      <h2 id="gv-visit">Come see Naya in person</h2>
      <p>Naya is built like a Rina and designed by us, sold only at our salon. A very natural lace top at a friendlier price. Try one on and see for yourself.</p>
      <a class="gv-btn gv-btn-bordo" href="book.html#consultation">Book a Naya try-on</a>
      <a class="gv-btn gv-btn-line" href="tel:+17186766003">Call {PHONE}</a>
    </div>
  </section>

  <section class="gv-rules" aria-label="Giveaway rules">
    <details>
      <summary>Giveaway rules</summary>
      <ul>
        <li>Open to US residents 18 and older. No purchase necessary.</li>
        <li>Only comments with 2 tags count. Two winners are chosen at random from the eligible comments.</li>
        <li>Winners are contacted only from @chanikr_wigs and must reply within 48 hours, or a new winner is drawn. We will never ask you for payment.</li>
        <li>Out of town? Come in for the fitting and cut, or we'll ship the wig to you uncut.</li>
        <li>This giveaway is not sponsored, endorsed or run by Instagram.</li>
      </ul>
    </details>
  </section>

  <footer class="gv-foot">
    <img src="img/logo-white.png" width="366" height="251" alt="Chani Kramer Wigs Salon" loading="lazy">
    <p>1474 60th Street, Brooklyn NY 11219</p>
    <p><a href="tel:+17186766003">{PHONE}</a> &nbsp; <a href="{GIVEAWAY_MAP}" target="_blank" rel="noopener">Get directions</a></p>
  </footer>

  <div class="gv-sticky" aria-hidden="true"><a class="gv-btn gv-btn-bordo" href="{GIVEAWAY_IG}" target="_blank" rel="noopener" tabindex="-1">Enter on Instagram</a></div>
</main>
<script>
(function(){{
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce)document.querySelectorAll(".gv video").forEach(function(v){{v.removeAttribute("autoplay");v.pause();}});
  var hero=document.querySelector(".gv-hero"),bar=document.querySelector(".gv-sticky"),foot=document.querySelector(".gv-foot");
  if(!("IntersectionObserver" in window)||!hero||!bar)return;
  var heroOut=false,footIn=false;
  function upd(){{bar.classList.toggle("show",heroOut&&!footIn);}}
  new IntersectionObserver(function(e){{heroOut=!e[0].isIntersecting;upd();}},{{threshold:0.05}}).observe(hero);
  new IntersectionObserver(function(e){{footIn=e[0].isIntersecting;upd();}}).observe(foot);
}})();
</script>
</body>
</html>
""")

# ---- Wig care shop: each product has an "Order on WhatsApp" button (message goes to the salon's WhatsApp inbox) ----
from urllib.parse import quote as _q
def wa_order(text):
    return "https://wa.me/17186766003?text=" + _q(f"Hi! I'd like to order from your website: {text}")

SHOP_PRODUCTS = [  # (image, name, price, what it's good for, how to use it, what the WhatsApp message says)
    ("lace-band", "Milano Lace Band", "$25",
     "Holds a lace wig securely all day with no clips or glue, protects your edges and prevents headaches. Nude for light skin, brown for medium to dark.",
     "Put it on just behind your hairline, then put on your wig. The soft band grips the wig so it stays in place.",
     "Milano Lace Band ($25), color: nude / brown"),
    ("brush", "Wig Brush", "$15",
     "Our Chani Kramer vent brush, the one we use in the salon. Detangles every day without frizz or pulling.",
     "Hold the hair in your hand and brush the ends first, then work your way up. Never brush hard from the top down.",
     "Wig Brush ($15)"),
    ("wax-stick", "Wax Stick", "$10",
     "Our own Chani Kramer wax stick (75 g). Tames flyaways at the part and hairline for a sleek, fresh-from-the-salon look.",
     "Glide it lightly along the part or over flyaways, then smooth with your finger. A little goes a long way.",
     "Wax Stick ($10)"),
    ("kallah", "Kallah Package", "$100",
     "Everything a kallah needs to care for her new wigs from day one: a Wig Bag (any size and color she likes), a 17-inch wig head, our brush and wax stick, a Milano lace band, wig makeup and a makeup brush.",
     "We'll show you how to use each piece when you pick it up.",
     "Kallah Package ($100)"),
    ("head-17", "Wig Head 17 inch", "$20",
     "A long-neck foam head for longer wigs. Keeps the wig in shape overnight and between wears.",
     "Put the wig on the head with the lace hanging a little off the front, so the lace isn't pressed or stretched.",
     "17-inch Wig Head ($20)"),
    ("head-14", "Wig Head 14 inch", "$20",
     "A foam head on a round base, for shorter wigs and falls. Keeps them in shape between wears.",
     "Put the wig on the head with the lace hanging a little off the front, so the lace isn't pressed or stretched.",
     "14-inch Wig Head ($20)"),
    ("stand", "Adjustable Wig Stand", "$60",
     "A height-adjustable stand with a soft dome, for styling and storing your wig at home.",
     "Set it to a comfortable height, place the wig on the dome, and brush or style it there instead of on your head.",
     "Adjustable Wig Stand ($60)"),
    ("bag-black", "The Wig Bag", "$40 &middot; $45",
     "A structured travel case that keeps your wig from getting crushed. Opens up like a wig box and folds flat when you're done. Small $40, large $45. Black or gray.",
     "Use it whenever your wig leaves home: trips, simchas, or bringing it to the salon for a wash and set.",
     "The Wig Bag, size: small $40 / large $45, color: black / gray"),
    ("makeup", "Wig Makeup", "$16",
     "L&rsquo;Or&eacute;al True Match powder. Makes the part and lace look like your own scalp by matching your skin tone.",
     "With the makeup brush, dab a little powder along the part and the lace, then blend.",
     "Wig Makeup ($16)"),
    ("makeup-brush", "Makeup Brush", "$5",
     "A small, soft brush for putting wig makeup exactly where you want it.",
     "Pick up a little powder and dab it along the part and the lace.",
     "Makeup Brush ($5)"),
    ("chalk", "Chalk Set", "$25",
     "Chalk cartridge set with holder, sharpener and colored refills.",
     "",
     "Chalk Set ($25)"),
    ("comb", "Lift Comb", "$10",
     "A comb with a metal pick and a soft grip. Gives lift at the roots and helps shape the style.",
     "Slide the pick in at the roots and lift gently; use the comb side to smooth the top.",
     "Lift Comb ($10)"),
    ("crimper", "Crimper", "$40",
     "Bed Head Wave Artist deep waver. Gives a human-hair wig soft, beachy waves.",
     "Use it on a dry wig on its wig head, not on your head. Hold each section for a few seconds on a low to medium setting.",
     "Crimper ($40)"),
    ("flat-iron", "Flat Iron", "$99",
     "BaBylissPRO Porcelain 1-inch flat iron. Smooths a human-hair wig quickly with even heat up to 450&deg;F.",
     "Use it on a dry wig on its wig head, not on your head. Start on a low setting and pass each section once or twice.",
     "Flat Iron ($99)"),
    ("mist", "Macadamia Hair Mist", "$35",
     "Macadamia Weightless Repair leave-in mist (8 oz). Keeps the hair soft and shiny between washes without weighing it down.",
     "Spray lightly on the lengths and ends (never on the lace or the part), then brush through gently.",
     "Macadamia Hair Mist ($35)"),
]


def shop():
    cards = "".join(f"""
    <article class="sh-card" id="{img}">
      <img src="img/shop-{img}.webp?v={IMG_V}" alt="{name}" width="720" height="900" loading="lazy">
      <div class="sh-body">
        <h3>{name}</h3>
        <div class="wc-price">{price}</div>
        <details class="sh-more" open><summary>Details</summary>
        <p>{desc}</p>
        {f'<p class="sh-how"><b>How to use:</b> {how}</p>' if how else ''}
        </details>
        <a class="btn sh-order" href="{wa_order(msg)}" target="_blank" rel="noopener">{ICON_WA} Order on WhatsApp</a>
      </div>
    </article>""" for img, name, price, desc, how, msg in SHOP_PRODUCTS
        if (Path(__file__).parent / "docs" / "img" / f"shop-{img}.webp").exists())   # a product shows once its photo is in docs/img
    return (head("Wig care shop | Chani Kramer Wigs Salon",
                 "Wig care products we use in the salon: Milano lace band, Chani Kramer wig brush and wax stick, Macadamia hair mist, wig heads, wig stand, the Wig Bag, the Kallah Package, wig makeup and more. Order on WhatsApp.").replace("</head>", WC_CSS, 1)
        + header("shop")
        + f"""<main>
<section class="page-hero photo-bg" style="background-image:url('img/hero-station.webp')">
  <div><div class="script wc-script">loved in our salon</div><h1 class="section-title">Wig care shop</h1></div>
</section>

<section class="wc marble">
  <p class="wc-intro">The products we use and trust every day. Tap <b>Order on WhatsApp</b> and we'll confirm your order. Pick it up at the salon, or we'll ship it to you.</p>
  <div class="sh-grid">{cards}
  </div>
  <script>if (matchMedia("(max-width:560px)").matches) document.querySelectorAll(".sh-more").forEach(d => d.open = false);</script>
  <p class="sh-note">Prices before sales tax. Not sure what you need? <a href="wigcare/">See how we use each one</a> or just ask us on WhatsApp.</p>

  <div class="wc-cta">
    <p>1474 60th Street, Brooklyn NY 11219 &middot; <a href="tel:+17186766003">{PHONE}</a></p>
    <a class="btn big" href="#visit" data-open-visit>Visit the salon</a>
    <a class="btn big light" href="book.html">Book an appointment</a>
  </div>
</section>
</main>
""" + footer() + "</body>\n</html>\n")



# ---- Website order system (TEST, hidden): cart + card checkout. Prices live here ONLY: build.py writes them to
# functions/_catalog.js, which the server uses to price every order (the browser's prices are never trusted).
# source "amazon" = Tzipora orders it from Amazon straight to the customer (free shipping; the Amazon links are NOT
# in this public repo, they live in the Cloudflare secret AMAZON_LINKS). source "salon" = sent from the salon.
import json as _json
SHOP_SETTINGS = {"nyTax": 0.08875, "salonShipFee": 10.00, "cardFee": 0.03}   # cardFee: separate card-processing line at checkout (Abe, Dec 11)   # salonShipFee: one postage charge per order with salon items (placeholder until real postage rates are set up)
CATALOG = [  # id (= image name), name, price, source, options [(option name, [(choice, price or None)])]
    ("lace-band", "Milano Lace Band", 25, "amazon", [("Color", [("Nude", None), ("Brown", None)])]),
    ("brush", "Wig Brush", 15, "salon", []),
    ("wax-stick", "Wax Stick", 10, "salon", []),
    ("kallah", "Kallah Package", 100, "salon", []),
    ("head-17", "Wig Head - 17 inch", 20, "salon", []),
    ("head-14", "Wig Head - 14 inch", 20, "salon", []),
    ("stand", "Adjustable Wig Stand", 60, "salon", []),
    ("bag-black", "The Wig Bag", 40, "salon", [("Size", [("Small", 40), ("Large", 45)]), ("Color", [("Black", None), ("Gray", None)])]),
    ("makeup", "Wig Makeup", 16, "amazon", []),
    ("makeup-brush", "Makeup Brush", 5, "salon", []),
    ("chalk", "Chalk Set", 25, "amazon", []),
    ("comb", "Lift Comb", 10, "salon", []),
    ("crimper", "Crimper", 40, "amazon", []),
    ("flat-iron", "Flat Iron", 99, "amazon", []),
    ("mist", "Macadamia Hair Mist", 35, "amazon", []),
    ("test-dollar", "TEST item - do not ship", 1, "salon", []),   # only sold when the server has ALLOW_TEST_ITEM=1 (test version)
]
def catalog_json():
    return {i: {"name": n, "price": pr, "source": src,
                "options": [{"name": on, "choices": [{"label": cl, "price": cp} for cl, cp in ch]} for on, ch in opts]}
            for i, n, pr, src, opts in CATALOG}

def write_catalog():
    f = Path(__file__).parent / "functions" / "_catalog.js"
    f.parent.mkdir(exist_ok=True)
    f.write_text("// GENERATED by build.py - do not edit. Prices + settings the server uses to price website orders.\n"
                 f"export const CATALOG = {_json.dumps(catalog_json(), indent=1)};\nexport const SETTINGS = {_json.dumps(SHOP_SETTINGS)};\n",
                 encoding="utf-8")
    # public copy for the cart page (names + prices only; no "amazon/salon" source)
    pub = {k: {kk: vv for kk, vv in v.items() if kk != "source"} for k, v in catalog_json().items()}
    (OUT / "js" / "shop-catalog.json").write_text(_json.dumps(pub), encoding="utf-8")

NOINDEX = '<meta name="robots" content="noindex, nofollow">\n</head>'
SHOP_JS = '<script src="js/shop.js?v=20261221a"></script>\n'

# LAUNCH SWITCH for the card shop. False = /shop/ stays "Order on WhatsApp" only and the cart shop lives on the
# hidden test pages (/shop-test/). True = /shop/ gets the cart + /shop/checkout/ (Abe's OK needed, plus the
# Production settings in Cloudflare: SOLA_KEY, ORDERS KV, AMAZON_LINKS, ORDERS_PIN, Turnstile; no TEST_MODE / ALLOW_TEST_ITEM).
SHOP_LIVE = True

IMG_V = "20261217i"   # bump when shop photos change (img/ is cached for 7 days)
# Photo gallery per product (Abe, Dec 17): the first photo is the main one; the rest show as small thumbnails under it.
# Keys "A|B" = the chosen options, in the order of SHOP_GALLERY_OPTS (picking a size/colour shows that bag).
# Extra angles: maker photos (thewigbags.com for the Wig Bag and stand, the Amazon listings for the rest), cut out and placed
# on the same satin + marble set as the main photos (Abe, Dec 17), in docs/img/shop/.
def _g(name, n, main=None):
    return ([main] if main else []) + [f"img/shop/{name}-{i}.webp" for i in range(1, n + 1)]
def _v(gal):  # add the photo version, so browsers fetch new photos (img/ is cached for 7 days)
    return {k: {kk: [f"{u}?v={IMG_V}" for u in vv] for kk, vv in v.items()} for k, v in gal.items()}
SHOP_GALLERY = {
    "bag-black": {"Small|Black": _g("bag-black-small", 6, "img/shop/bag-black-small.webp"),
                  "Small|Gray": _g("bag-gray-small", 5, "img/shop/bag-gray-small.webp"),
                  "Large|Black": _g("bag-black-large", 6, "img/shop/bag-black-large.webp"),
                  "Large|Gray": _g("bag-gray-large", 6, "img/shop/bag-gray-large.webp")},
    "lace-band": {"Nude": ["img/shop-lace-band-nude.webp", "img/shop/lace-nude-1.webp", "img/shop/lace-both-1.webp"],
                  "Brown": ["img/shop-lace-band-brown.webp", "img/shop/lace-brown-1.webp", "img/shop/lace-both-1.webp"]},
    "crimper": {"": _g("crimper", 1, "img/shop-crimper.webp")},
    "brush": {"": ["img/shop-brush.webp", "img/shop/brush-video.mp4"]},
    "flat-iron": {"": ["img/shop-flat-iron.webp"]},
    "makeup": {"": _g("makeup", 1, "img/shop-makeup.webp")},
    "chalk": {"": _g("chalk", 2, "img/shop-chalk.webp")},
    "mist": {"": _g("mist", 1, "img/shop-mist.webp")},
    "stand": {"": _g("stand", 4, "img/shop-stand.webp")},
}
SHOP_GALLERY = _v(SHOP_GALLERY)
SHOP_GALLERY_OPTS = {"bag-black": ["Size", "Color"], "lace-band": ["Color"]}

def boutique(html):
    """Shop/checkout/pay pages: the cleaner 'boutique' look (Poppins + Playfair, bordeaux/brown/beige/gold)."""
    return html   # head() already adds the boutique look to every page

def shop_test(live=False):
    """Shop page with option pickers + Add to cart. live=False: hidden TEST copy (/shop-test/, noindex)."""
    base = "shop/" if live else "shop-test/"
    cat = catalog_json()
    html = shop()
    for img, name, price, desc, how, msg in SHOP_PRODUCTS:
        c = cat.get(img)
        if not c:
            continue
        sel = "".join(f'<label class="sc-opt">{o["name"]}<select data-opt="{o["name"]}">'
                      + "".join(f'<option>{ch["label"]}</option>' for ch in o["choices"]) + "</select></label>" for o in c["options"])
        btn = f'<div class="sc-add" data-id="{img}">{sel}<button class="btn sh-order" type="button" data-add>Add to cart</button></div>'
        wa = f'<a class="btn sh-order" href="{wa_order(msg)}" target="_blank" rel="noopener">{ICON_WA} Order on WhatsApp</a>'
        # Abe (Dec 16): don't show a separate card price on each item; the 3% line appears at checkout only
        if wa in html:
            html = html.replace(wa, btn + f'<a class="sc-wa" href="{wa_order(msg)}" target="_blank" rel="noopener">or order on WhatsApp</a>', 1)
    html = html.replace("Tap <b>Order on WhatsApp</b> and we'll confirm your order. Pick it up at the salon, or we'll ship it to you.",
                        "Add what you need to your cart and pay by card. Pick it up at the salon, or we'll ship it to you. A 3% card processing fee is added at checkout.")
    cart = f'<a class="sc-cart" href="{base}checkout/" data-cart-link>Cart <b data-cart-count>0</b></a>'
    html = html.replace("</body>", f'<script>window.SHOP_BASE="{base}";window.SHOP_GALLERY={_json.dumps(SHOP_GALLERY)};window.SHOP_GALLERY_OPTS={_json.dumps(SHOP_GALLERY_OPTS)};</script>\n' + SHOP_JS + "</body>", 1)
    html = boutique(html)
    if live:
        return html.replace("<main>", "<main>\n" + cart, 1)
    html = html.replace("</head>", NOINDEX, 1)
    html = html.replace("<main>", '<main>\n<div class="sc-test">TEST PAGE: not public yet &middot; <span class="sc-add" data-id="test-dollar" style="display:inline"><button type="button" data-add style="font:inherit;text-decoration:underline;background:none;border:0;cursor:pointer">add a $1 test item</button></span></div>\n' + cart, 1)
    return html

def checkout(live=False):
    base = "shop/" if live else "shop-test/"
    banner = "" if live else '<div class="sc-test">TEST PAGE: not public yet</div>\n'
    return boutique(head("Checkout | Chani Kramer Wigs Salon", "Checkout").replace("</head>", WC_CSS, 1).replace("</head>", NOINDEX, 1)
        + header("shop")
        + """<main class="sc-page marble">
""" + banner + """<h1 class="section-title">Checkout</h1>
<div class="sc-wrap" data-checkout>
  <section class="sc-box">
    <h2>Your cart</h2>
    <div data-lines><p>Your cart is empty. <a href="""" + base + """">Back to the shop</a></p></div>
  </section>
  <form class="sc-box sc-form" data-pay novalidate>
    <h2>Pickup or shipping</h2>
    <label class="sc-radio"><input type="radio" name="fulfilment" value="pickup" checked> Pick up at the salon (1474 60th St, Brooklyn), free</label>
    <label class="sc-radio"><input type="radio" name="fulfilment" value="ship"> Ship it to me (US only)</label>
    <div class="sc-grid" data-ship hidden>
      <input name="street" placeholder="Street address" autocomplete="address-line1" maxlength="80">
      <input name="street2" placeholder="Apt / unit (optional)" autocomplete="address-line2" maxlength="40">
      <input name="city" placeholder="City" autocomplete="address-level2" maxlength="40">
      <input name="state" placeholder="State (e.g. NY)" autocomplete="address-level1" maxlength="2">
      <input name="zip" placeholder="ZIP code" autocomplete="postal-code" inputmode="numeric" maxlength="10">
    </div>
    <h2>Your details</h2>
    <div class="sc-grid">
      <input name="first" placeholder="First name" autocomplete="given-name" required maxlength="40">
      <input name="last" placeholder="Last name" autocomplete="family-name" required maxlength="40">
      <input name="phone" type="tel" placeholder="Mobile phone" autocomplete="tel" required maxlength="20">
      <input name="email" type="email" placeholder="Email (for your receipt)" autocomplete="email" required maxlength="120">
    </div>
    <textarea name="note" rows="2" maxlength="300" placeholder="Anything we should know? (optional)"></textarea>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <h2>Payment</h2>
    <div data-card></div>
    <div class="sc-totals" data-totals></div>
    <div class="sc-human" data-turnstile></div>
    <p class="sc-msg" data-msg role="alert"></p>
    <button class="btn big sc-paybtn" data-paybtn disabled>Pay</button>
    <p class="fine">Your card is entered in secure fields from our card processor (Sola). We never see or store your card number.
    Prices include NY sales tax when you pick up or ship to New York. <a href="terms-conditions/">Terms</a> &middot; <a href="privacy-policy-2/">Privacy</a></p>
  </form>
  <section class="sc-box sc-done" data-done hidden></section>
</div>
</main>
""" + footer().replace("<script src=\"js/live.js", f'<script>window.SHOP_BASE="{base}";window.SHOP_GALLERY={_json.dumps(SHOP_GALLERY)};window.SHOP_GALLERY_OPTS={_json.dumps(SHOP_GALLERY_OPTS)};</script>\n' + SHOP_JS + "<script src=\"js/live.js", 1) + "</body>\n</html>\n")

def pay_page():
    """'Pay online' page: a customer pays a fixed amount from a signed link the salon texted her. Not in the menu or sitemap."""
    return boutique(head("Pay online | Chani Kramer Wigs Salon", "Pay online").replace("</head>", WC_CSS, 1).replace("</head>", NOINDEX, 1)
        + header("")
        + """<main class="sc-page marble"><h1 class="section-title">Pay online</h1>
<section class="sc-box pay-box" data-paypage><p>Loading&hellip;</p></section></main>
""" + footer().replace("<script src=\"js/live.js", '<script src="js/pay.js?v=20261221a"></script>\n<script src="js/live.js', 1) + "</body>\n</html>\n")


def web_orders():
    """Tzipora's page: website orders (address, amount paid, what to order on Amazon), pay links and card payments. Needs the orders PIN."""
    return (head("Website orders", "Website orders").replace("</head>", WC_CSS, 1).replace("</head>", NOINDEX, 1)
        + """<main class="sc-page"><h1 class="section-title">Website orders</h1>
<form class="sc-box sc-pin" data-pin><input name="pin" type="password" placeholder="Orders PIN" autocomplete="current-password" required><button class="btn">Open</button><p class="sc-msg" data-msg></p></form>
<div data-staff hidden>
<p class="wo-health" data-health></p>
<nav class="wo-tabs"><button type="button" data-tab="orders" class="on">Shop orders</button><button type="button" data-tab="link">Make a pay link</button><button type="button" data-tab="payments">Card payments</button></nav>
<div data-panel="orders"><div data-orders></div></div>
<div data-panel="link" hidden><form class="sc-box wo-link" data-linkform>
 <p>Text this link to a customer so she can pay by card online (a deposit, a balance, anything). She sees the amount + the card fee and can't change it. Links work for 30 days and can be paid once.</p>
 <label>Customer name<input name="name" required maxlength="60"></label>
 <label>Phone<input name="phone" inputmode="tel" maxlength="20"></label>
 <label>Amount ($)<input name="amount" inputmode="decimal" required placeholder="250.00"></label>
 <label>For<input name="for" required maxlength="80" placeholder="Deposit on custom wig"></label>
 <label>Invoice # in the system (optional)<input name="invoice" maxlength="30" placeholder="INV-2026-123"></label>
 <button class="btn">Make the link</button><p class="sc-msg" data-msg></p><div data-linkout></div></form></div>
<div data-panel="payments" hidden><div data-payments></div></div>
</div></main>
<script>window.SITE={live:false};</script>
""" + SHOP_JS + "</body>\n</html>\n")


if __name__ == "__main__":
    (OUT / "collections.html").write_text(collections(), encoding="utf-8")
    (OUT / "kallah.html").write_text(kallah(), encoding="utf-8")
    (OUT / "faq.html").write_text(faq(), encoding="utf-8")
    (OUT / "privacy.html").write_text(legal("Privacy Policy", PRIVACY), encoding="utf-8")
    (OUT / "terms.html").write_text(legal("Terms & Conditions", TERMS), encoding="utf-8")
    (OUT / "index.html").write_text(home(), encoding="utf-8")
    (OUT / "about.html").write_text(about(), encoding="utf-8")
    (OUT / "book.html").write_text(book(), encoding="utf-8")

    # ---- GitHub Pages extras (no _redirects support there) ----
    (OUT / "CNAME").write_text("chanikrwigs.com\n")
    (OUT / ".nojekyll").write_text("")
    def at(path, html):  # page served from a sub-folder: make relative links resolve from the site root
        d = OUT / path; d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(html.replace("<head>", '<head>\n<base href="/">', 1), encoding="utf-8")
    # old WordPress legal URLs (10DLC registration points to them): same content, same address
    at("privacy-policy-2", legal("Privacy Policy", PRIVACY))
    at("terms-conditions", legal("Terms & Conditions", TERMS))
    # Instagram "Comment WIG" pages: /wigcare (full guide) and /top4 (quick list); /top3 kept as an alias
    at("wigcare", wigcare())
    at("top4", top4())
    at("top3", top4())
    if SHOP_LIVE:
        at("shop", shop_test(live=True))          # cart shop (launch switch above)
        at("shop/checkout", checkout(live=True))
    else:
        at("shop", shop())
    at("special", special())
    at("giveaway", giveaway())   # Instagram "Comment NAYA" giveaway page (noindex)
    at("pay", pay_page())      # "Pay online" links (signed; staff make them on /web-orders/)   # Instagram "Comment SPECIAL" (December Rina Special)
    # website orders (TEST, hidden: noindex, not in the sitemap, not linked from the menu)
    write_catalog()
    at("shop-test", shop_test())
    at("shop-test/checkout", checkout())
    at("web-orders", web_orders())
    (OUT / "404.html").write_text('<!doctype html><meta charset="utf-8"><title>Chani Kramer Wigs</title><meta http-equiv="refresh" content="0; url=/"><a href="/">Go to the home page</a>', encoding="utf-8")
    # ---- Google: sitemap + robots ----
    base = "https://chanikrwigs.com"
    urls = ["/", "/about", "/collections", "/kallah", "/book", "/faq", "/privacy-policy-2/", "/terms-conditions/", "/wigcare/", "/shop/"]
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{base}{u}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /__forms.html\nDisallow: /shop-test/\nDisallow: /web-orders/\nDisallow: /pay/\nDisallow: /giveaway/\n\nSitemap: {base}/sitemap.xml\n", encoding="utf-8")
    print("built", [p.name for p in OUT.glob("*.html")])
