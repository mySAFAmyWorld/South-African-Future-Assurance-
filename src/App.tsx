import { useState } from 'react';

const navigation = [
  ['About SAFA', 'about'],
  ['Membership', 'membership'],
  ['Opportunities', 'opportunities'],
  ['Education Leap', 'education'],
  ['Your Mentor', 'mentor'],
  ['Development League', 'league'],
  ['Arts & Culture', 'culture'],
  ['Events', 'events'],
];

const programmes = [
  { number: '01', title: 'Unemployment Database', text: 'A place for job seekers to build a profile, submit a CV and access future opportunity matching.', tag: 'Youth opportunities' },
  { number: '02', title: 'Education Leap', text: 'Learning support, subject guidance and a stronger path forward for Grade 9 and Grade 10 learners.', tag: 'Education' },
  { number: '03', title: 'Your Mentor', text: 'Connect young people with guidance, encouragement and practical experience from mentors.', tag: 'Mentorship' },
  { number: '04', title: 'SAFA Development League', text: 'A platform for U13 and U15 football development, teamwork and talent growth.', tag: 'Sport' },
  { number: '05', title: 'Arts, Culture & Events', text: 'Celebrate creativity, culture and community through events and youth-led expression.', tag: 'Culture' },
  { number: '06', title: 'Community & Volunteering', text: 'Take part in local initiatives and help build stronger, more connected communities.', tag: 'Community' },
];

function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="announcement">SOUTH AFRICAN FUTURE ASSURANCE <span>•</span> MY SAFA MY WORLD</div>
      <header className="site-header">
        <a className="brand" href="#home" onClick={closeMenu} aria-label="SAFA home">
          <span className="brand-mark">SAFA</span>
          <span className="brand-copy"><strong>SOUTH AFRICAN</strong><small>FUTURE ASSURANCE</small></span>
        </a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen}>
          <span></span><span></span><span></span>
        </button>
        <nav className={menuOpen ? 'main-nav open' : 'main-nav'}>
          {navigation.map(([label, id]) => <a key={id} href={`#${id}`} onClick={closeMenu}>{label}</a>)}
          <a className="nav-join" href="#membership" onClick={closeMenu}>Join SAFA <span>↗</span></a>
        </nav>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-glow"></div>
          <div className="hero-content">
            <p className="eyebrow"><span></span> A movement for possibility</p>
            <h1>MY SAFA.<br /><em>MY WORLD.</em></h1>
            <p className="hero-lead">We don't predict the future.<br /><strong>We create the future.</strong></p>
            <p className="hero-support">Let's walk tall. We can't be ignored forever.</p>
            <div className="hero-actions">
              <a className="button button-light" href="#membership">Become a member <span>→</span></a>
              <a className="text-link" href="#about">Discover our mission <span>↓</span></a>
            </div>
          </div>
          <div className="hero-side-note">YOUR VOICE · YOUR FUTURE · YOUR POWER</div>
          <div className="hero-bottom"><span>01 / BUILDING TOMORROW</span><span>UNITED IN PURPOSE</span></div>
        </section>

        <section className="intro section-wrap" id="about">
          <div className="section-kicker">WHO WE ARE <span>01</span></div>
          <div className="intro-grid">
            <h2>We are who<br /><em>we think we are.</em></h2>
            <div className="intro-copy">
              <p className="large-copy">South African Future Assurance (SAFA) is committed to helping young people and communities turn potential into progress.</p>
              <p>We work to widen access to opportunity through education, mentorship, sport, culture, skills development and community participation. Our vision is a future shaped by people who have the confidence and support to create it.</p>
              <a className="under-link" href="#opportunities">Explore what we do <span>→</span></a>
            </div>
          </div>
        </section>

        <section className="mission-band">
          <div className="mission-inner"><span className="quote-mark">“</span><p>Let's walk tall.<br /><strong>We can't be ignored forever.</strong></p><span className="mission-label">A MESSAGE TO THE NEXT GENERATION</span></div>
        </section>

        <section className="programmes section-wrap" id="opportunities">
          <div className="section-kicker">OUR WORK <span>02</span></div>
          <div className="section-heading"><div><p className="eyebrow blue">TURNING PURPOSE INTO ACTION</p><h2>Where potential<br /><em>meets opportunity.</em></h2></div><p>Explore the programmes and platforms through which SAFA supports young people and strengthens communities.</p></div>
          <div className="programme-grid">
            {programmes.map((item) => <article className="programme-card" key={item.number}><div className="card-top"><span>{item.number}</span><span className="card-arrow">↗</span></div><p className="card-tag">{item.tag}</p><h3>{item.title}</h3><p className="card-text">{item.text}</p><a href="#membership" aria-label={`Learn about ${item.title}`}>Learn more <span>→</span></a></article>)}
          </div>
        </section>

        <section className="education-panel" id="education">
          <div className="education-copy"><p className="eyebrow">THE NEXT GENERATION</p><h2>Education is a<br /><em>launchpad.</em></h2><p>Education Leap is designed to support Grade 9 and Grade 10 learners with learning guidance, subject direction and the confidence to plan their futures.</p><a className="button button-light" href="#contact">Explore Education Leap <span>→</span></a></div>
          <div className="education-stats"><div><strong>09</strong><span>GRADE 9</span></div><div><strong>10</strong><span>GRADE 10</span></div><p>Learn with purpose.<br />Choose your path.</p></div>
        </section>

        <section className="simple-sections section-wrap" id="membership">
          <div className="section-kicker">GET INVOLVED <span>03</span></div>
          <div className="involvement-grid"><div><p className="eyebrow blue">YOUR PLACE IN SAFA</p><h2>Be part of<br /><em>the future.</em></h2><p>Membership is an opportunity to connect, participate and contribute to a growing community of people who believe in creating positive change.</p><a className="button button-primary" href="#contact">Membership enquiries <span>→</span></a></div><div className="involvement-list"><a id="mentor" href="#contact"><span>01</span><strong>Your Mentor</strong><span>↗</span></a><a id="league" href="#contact"><span>02</span><strong>U13 & U15 Development League</strong><span>↗</span></a><a id="culture" href="#contact"><span>03</span><strong>Arts, Culture & Events</strong><span>↗</span></a><a id="events" href="#contact"><span>04</span><strong>Events Calendar</strong><span>↗</span></a><a href="#contact"><span>05</span><strong>SAFA Publications</strong><span>↗</span></a><a href="#contact"><span>06</span><strong>Partnerships & Sponsorships</strong><span>↗</span></a></div></div>
        </section>

        <section className="contact-band" id="contact"><div><p className="eyebrow">LET'S BUILD WHAT'S NEXT</p><h2>Your future has<br /><em>a place here.</em></h2></div><a className="button button-light" href="mailto:info@safa.org.za">Contact SAFA <span>↗</span></a></section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#home"><span className="brand-mark">SAFA</span><span className="brand-copy"><strong>SOUTH AFRICAN</strong><small>FUTURE ASSURANCE</small></span></a>
        <p>We don't predict the future. We create the future.</p>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} South African Future Assurance</span><span>MY SAFA MY WORLD</span><a href="#home">Back to top ↑</a></div>
      </footer>
    </>
  );
}

export default App;