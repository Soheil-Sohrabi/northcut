import { useEffect, useMemo, useState } from 'react'

const SERVICES = [
  { id: 'cut', ic: 'scissors', name: 'Classic haircut', min: 40, price: 32, note: 'Scissor or clipper, wash and style' },
  { id: 'fade', ic: 'clipper', name: 'Skin fade', min: 45, price: 36, note: 'Foil-shaver finish, line-up included' },
  { id: 'beard', ic: 'beard', name: 'Beard sculpt', min: 30, price: 24, note: 'Shape, hot towel, beard oil' },
  { id: 'shave', ic: 'razor', name: 'Hot-towel shave', min: 35, price: 30, note: 'Straight razor, two towels, balm' },
  { id: 'scalp', ic: 'bottle', name: 'Scalp treatment', min: 20, price: 15, note: 'Exfoliate and moisturise' },
  { id: 'kids', ic: 'comb', name: 'Kids cut (under 12)', min: 30, price: 20, note: 'Patient hands, no rush' },
]
const SLOTS = ['08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00']
const KEY = 'northcut-bookings'
const gbp = n => '£' + n.toFixed(0)

function days() {
  const out = []
  const d = new Date(); d.setHours(0, 0, 0, 0)
  for (let i = 1; out.length < 10; i++) {
    const x = new Date(d); x.setDate(d.getDate() + i)
    if (x.getDay() !== 0) out.push(x) // closed Sundays
  }
  return out
}
// shortcut: fake "taken" slots from a hash of the date, swap for a real calendar API when live
const taken = (date, t) => ((date.getDate() * 7 + SLOTS.indexOf(t) * 3) % 5) === 0

function Logo() {
  return (
    <span className="logo" aria-label="Northcut">
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#1c1a17"/><path d="M9 23V9l14 14V9" fill="none" stroke="#d8c3a5" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      NORTHCUT
    </span>
  )
}

function Booking({ preset, onDone }) {
  const [step, setStep] = useState(0)
  const [sel, setSel] = useState(preset ? [preset] : ['cut'])
  const [date, setDate] = useState(null)
  const [time, setTime] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', street: '', area: 'Earlsdon', notes: '', people: 1 })
  const [err, setErr] = useState('')
  const ds = useMemo(days, [])
  useEffect(() => { if (preset) { setSel(s => s.includes(preset) ? s : [...s, preset]); setStep(0) } }, [preset])

  const items = SERVICES.filter(s => sel.includes(s.id))
  const mins = items.reduce((a, s) => a + s.min, 0) * form.people
  const sub = items.reduce((a, s) => a + s.price, 0) * form.people
  const travel = form.area === 'Further out' ? 8 : 0
  const total = sub + travel

  const next = () => {
    setErr('')
    if (step === 0 && !sel.length) return setErr('Pick at least one service.')
    if (step === 1 && (!date || !time)) return setErr('Pick a day and a time.')
    if (step === 2) {
      if (form.name.trim().length < 2) return setErr('Add your name.')
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return setErr('That email does not look right.')
      if (form.street.trim().length < 3) return setErr('Add the street we should come to.')
    }
    if (step === 3) {
      const b = { id: Date.now(), items: items.map(i => i.name), date: date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), time, total, name: form.name, area: form.area }
      const all = JSON.parse(localStorage.getItem(KEY) || '[]'); all.push(b)
      localStorage.setItem(KEY, JSON.stringify(all))
      onDone(b); setStep(0); setDate(null); setTime(null)
      return
    }
    setStep(step + 1)
  }
  const set = k => e => setForm({ ...form, [k]: k === 'people' ? +e.target.value : e.target.value })
  const steps = ['Service', 'Day & time', 'Address', 'Confirm']

  return (
    <div className="book">
      <ol className="steps">
        {steps.map((s, i) => <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''}><b>{i + 1}</b>{s}</li>)}
      </ol>
      <div className="pane">
        {step === 0 && (
          <div className="svc-pick">
            {SERVICES.map(s => (
              <label key={s.id} className={sel.includes(s.id) ? 'chk on' : 'chk'}>
                <input type="checkbox" checked={sel.includes(s.id)} onChange={() => setSel(sel.includes(s.id) ? sel.filter(x => x !== s.id) : [...sel, s.id])} />
                <span><strong>{s.name}</strong><small>{s.min} min</small></span>
                <em>{gbp(s.price)}</em>
              </label>
            ))}
            <label className="people">People at the address
              <select value={form.people} onChange={set('people')}>{[1, 2, 3, 4].map(n => <option key={n}>{n}</option>)}</select>
            </label>
          </div>
        )}
        {step === 1 && (
          <div>
            <div className="days">
              {ds.map(d => (
                <button type="button" key={+d} className={date && +date === +d ? 'day on' : 'day'} onClick={() => { setDate(d); setTime(null) }}>
                  <small>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</small>
                  <b>{d.getDate()}</b>
                  <small>{d.toLocaleDateString('en-GB', { month: 'short' })}</small>
                </button>
              ))}
            </div>
            <div className="times">
              {SLOTS.map(t => {
                const off = !date || taken(date, t)
                return <button type="button" key={t} disabled={off} className={time === t ? 'on' : ''} onClick={() => setTime(t)}>{t}</button>
              })}
            </div>
            <p className="hint">{date ? 'Greyed-out times are already booked.' : 'Pick a day first. Closed Sundays.'}</p>
          </div>
        )}
        {step === 2 && (
          <div className="fields">
            <label>Name<input value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label>Email<input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
            <label>Street<input value={form.street} onChange={set('street')} autoComplete="address-line1" placeholder="e.g. Albany Road" /></label>
            <label>Area<select value={form.area} onChange={set('area')}>
              {['Earlsdon', 'City Centre', 'Kenilworth', 'Leamington', 'Further out'].map(a => <option key={a}>{a}</option>)}
            </select></label>
            <label className="wide">Anything we should know?<textarea rows="3" value={form.notes} onChange={set('notes')} placeholder="Parking, door code, the dog's name" /></label>
          </div>
        )}
        {step === 3 && (
          <div className="sum">
            <ul>
              {items.map(i => <li key={i.id}><span>{i.name}{form.people > 1 && ` × ${form.people}`}</span><span>{gbp(i.price * form.people)}</span></li>)}
              {travel > 0 && <li><span>Travel outside the 6-mile zone</span><span>{gbp(travel)}</span></li>}
              <li className="tot"><span>Total, paid after the cut</span><span>{gbp(total)}</span></li>
            </ul>
            <p>{date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at {time}, {form.street}, {form.area}. About {mins} minutes.</p>
          </div>
        )}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
      <div className="bar">
        <span>{items.length} service{items.length !== 1 && 's'} · {mins} min · <b>{gbp(total)}</b></span>
        <div>
          {step > 0 && <button type="button" className="btn ghost" onClick={() => { setErr(''); setStep(step - 1) }}>Back</button>}
          <button type="button" className="btn" onClick={next}>{step === 3 ? 'Confirm booking' : 'Continue'}</button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [preset, setPreset] = useState(null)
  const [done, setDone] = useState(null)
  const [menu, setMenu] = useState(false)
  const [mine, setMine] = useState(() => JSON.parse(localStorage.getItem(KEY) || '[]'))
  const book = id => { setPreset(id); setDone(null); document.getElementById('book').scrollIntoView({ behavior: 'smooth' }) }
  const cancel = id => { const n = mine.filter(b => b.id !== id); setMine(n); localStorage.setItem(KEY, JSON.stringify(n)) }

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="nav">
        <Logo />
        <nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}>
          <a href="#about">About</a><a href="#services">Services</a><a href="#why">Why us</a><a href="#book" className="btn sm">Book a visit</a>
        </nav>
        <button className="burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><i /><i /></button>
      </header>

      <main id="main">
        <section className="hero">
          <img src="/img/f-shop.webp" alt="" width="1536" height="1024" fetchPriority="high" />
          <div className="hero-in">
            <h1>The barber who comes<br />to your front door</h1>
            <p>Haircuts, fades and hot-towel shaves at home across Coventry and Warwickshire, 8am to 9pm, six days a week.</p>
            <div className="row"><a href="#book" className="btn">Book a home visit</a><a href="#services" className="btn ghost light">See prices</a></div>
          </div>
        </section>

        <div className="strip">
          <div><i className="ic" style={{ '--i': 'url(/ico/pin.png)' }} /><span><b>Base</b>Earlsdon, Coventry</span></div>
          <div><i className="ic" style={{ '--i': 'url(/ico/phone.png)' }} /><span><b>Coverage</b>6 miles free, further £8</span></div>
          <div><i className="ic" style={{ '--i': 'url(/ico/clock.png)' }} /><span><b>Hours</b>Mon–Sat, 8:00–21:00</span></div>
        </div>

        <section id="about" className="about wrap">
          <div className="about-pic"><img src="/img/f-clipper.webp" alt="Barber fading the side of a client's hair with clippers" loading="lazy" width="1536" height="1024" /></div>
          <div>
            <h2>Your own barber, <br />in your own chair</h2>
            <p>We bring the clippers, the cape, the hot towels and a dust sheet for the floor. You keep your morning. Three barbers, each with ten years or more behind a shop chair, now working from a van instead.</p>
            <div className="stats">
              <div><b>4,100+</b><span>home visits</span></div>
              <div><b>4.9</b><span>average rating</span></div>
              <div><b>12 yrs</b><span>average experience</span></div>
            </div>
          </div>
        </section>

        <section id="services" className="services">
          <div className="wrap">
            <h2>Services and prices</h2>
            <div className="svc">
              {SERVICES.map(s => (
                <button key={s.id} className="svc-row" onClick={() => book(s.id)}>
                  <i className="ic svc-ic" style={{ '--i': `url(/ico/${s.ic}.png)` }} /><span className="n">{s.name}<small>{s.note}</small></span>
                  <span className="dots" />
                  <span className="m">{s.min} min</span>
                  <span className="p">{gbp(s.price)}</span>
                  <span className="add" aria-hidden="true">+</span>
                </button>
              ))}
            </div>
            <div className="gal">
              <img src="/img/f-fade.webp" alt="Barber fading a client's hair under warm lights" loading="lazy" />
              <img src="/img/f-style.webp" alt="Barber shaping a client's hair with a comb" loading="lazy" />
              <img src="/img/f-wide.webp" alt="Client in the barber's chair" loading="lazy" />
            </div>
          </div>
        </section>

        <section className="cta">
          <img src="/img/f-beard.webp" alt="" loading="lazy" />
          <div className="wrap">
            <h2>A proper barbershop shave,<br />without leaving the house</h2>
            <a href="#book" className="btn">Pick a time</a>
          </div>
        </section>

        <section id="why" className="why wrap">
          <h2>Why people book us twice</h2>
          <div className="why-grid">
            <article><i className="ic" style={{ '--i': 'url(/ico/face.png)' }} /><h3>Master barbers only</h3><p>No trainees. Every visit is with one of our three barbers, and you can ask for the same one each time.</p></article>
            <article><i className="ic" style={{ '--i': 'url(/ico/shield.png)' }} /><h3>Clean in, clean out</h3><p>Tools sterilised between every client, a fresh cape each time, and the floor swept before we go.</p></article>
            <article><i className="ic" style={{ '--i': 'url(/ico/cert.png)' }} /><h3>Pay after the cut</h3><p>Card or cash once you've seen the mirror. Cancel free up to 4 hours before.</p></article>
            <article className="pic"><img src="/img/f-client.webp" alt="Smiling client with a fresh cut" loading="lazy" /></article>
          </div>
        </section>

        <section id="book" className="booking">
          <div className="wrap">
            <h2>Book a home visit</h2>
            <div className="bk-grid"><div>
            {done ? (
              <div className="ok" role="status">
                <h3>Booked, {done.name.split(' ')[0]}.</h3>
                <p>{done.items.join(', ')} on {done.date} at {done.time}, {done.area}. {gbp(done.total)} after the cut. We text when the van is ten minutes away.</p>
                <button className="btn" onClick={() => { setDone(null); setPreset(null) }}>Book another</button>
              </div>
            ) : (
              <Booking preset={preset} onDone={b => { setDone(b); setMine(JSON.parse(localStorage.getItem(KEY))) }} />
            )}
            {mine.length > 0 && (
              <div className="mine">
                <h3>Your bookings on this device</h3>
                {mine.map(b => (
                  <div key={b.id}><span>{b.date}, {b.time} · {b.items.join(', ')} · {gbp(b.total)}</span><button onClick={() => cancel(b.id)}>Cancel</button></div>
                ))}
              </div>
            )}
            </div></div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <Logo />
          <p>At-home barbers, Earlsdon, Coventry · hello@northcut.example</p>
          <p className="cred">
            Design: <a href="https://www.figma.com/community/file/1317472359565678898/barbershop" target="_blank" rel="noopener">Barbershop by santonsujarwo</a> (Figma Community, CC BY 4.0), including its photos and icons. Built by <a href="https://soheilsohrabi.com">Soheil Sohrabi</a>.
          </p>
        </div>
      </footer>
    </>
  )
}
